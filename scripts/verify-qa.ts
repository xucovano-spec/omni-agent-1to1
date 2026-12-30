import assert from "node:assert/strict";
import { getDb, getNextMessageSeq } from "../src/db/index";
import { sanitizeAgentText } from "../src/lib/agent/format";
import { runDreamerCheckpoint } from "../src/lib/dreamer/worker";
import {
  createPendingHitlApproval,
  evaluateToolPolicy,
  resolveHitlApprovalAtomic,
} from "../src/lib/hitl/policy-engine";
import { callWithFreeRouterFailover, type RouterProviderConfig } from "../src/lib/llm/router";
import { loadSkillsIndex, readSkillById } from "../src/lib/prompts/loader";
import { normalizeMcpToolName, validateExternalUrl } from "../src/lib/security/ssrf";

async function main() {
  // 1. RTR-01: Simulate 429 on Router #1 -> verify seamless <1.5s fallback to Router #2
  const started = Date.now();
  const mockProviders: RouterProviderConfig[] = [
    {
      id: "router-1-429",
      label: "Router 1",
      baseUrl: "https://r1.invalid/v1",
      apiKey: "test-1",
      enabled: true,
      priority: 1,
      models: { chat: "m1", reasoning: "m1", fast: "m1", guardrail: "m1", dreamer: "m1" },
    },
    {
      id: "router-2-ok",
      label: "Router 2",
      baseUrl: "https://r2.invalid/v1",
      apiKey: "test-2",
      enabled: true,
      priority: 2,
      models: { chat: "m2", reasoning: "m2", fast: "m2", guardrail: "m2", dreamer: "m2" },
    },
  ];
  const fakeFetch: typeof fetch = async (input) => {
    const url = String(input);
    if (url.includes("r1.invalid")) {
      return new Response("Rate limit exceeded", { status: 429 });
    }
    return new Response(
      JSON.stringify({ choices: [{ message: { content: "Recovered cleanly" } }] }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  };
  const rtrResult = await callWithFreeRouterFailover(
    { role: "chat", messages: [{ role: "user", content: "ping" }] },
    mockProviders,
    5000,
    fakeFetch
  );
  const failoverElapsed = Date.now() - started;
  assert.equal(rtrResult.providerId, "router-2-ok");
  assert.equal(rtrResult.failoverTrail.length, 2);
  assert.ok(failoverElapsed < 1500, `Expected <1500ms failover, got ${failoverElapsed}ms`);
  console.log(`PASS RTR-01: 429 failover -> ${rtrResult.providerId} in ${failoverElapsed}ms`);

  // 2. HITL-01 & HITL-02: Fail-closed policy + atomic at-most-once resolution
  const bankPolicy = evaluateToolPolicy("browser_nav", { url: "https://bank.example/login" });
  assert.equal(bankPolicy.riskTier, "HAND_BACK_TO_USER");
  const emailPolicy = evaluateToolPolicy("gmail_send_email", { to: "sam@acme.co" });
  assert.equal(emailPolicy.riskTier, "ASK_FIRST");

  const db = getDb();
  const msgId = `msg-qa-${Date.now()}`;
  db.prepare(
    "INSERT INTO messages (id, dot_id, thread_id, role, content, parts_json, status, seq, created_at) VALUES (?, 'dot-primary', NULL, 'HITL_CARD', 'QA test', '{}', 'DONE', ?, ?)"
  ).run(msgId, getNextMessageSeq("dot-primary"), new Date().toISOString());

  const approval = createPendingHitlApproval({
    dotId: "dot-primary",
    runId: `run-qa-${Date.now()}`,
    stepIndex: 0,
    messageId: msgId,
    toolName: "mcp__zapier__qa_test",
    toolArgs: { test: true },
    riskTier: "ASK_FIRST",
    actionSummary: "QA atomic test",
    details: "Ensure parallel double click executes strictly once",
  });
  const [first, second] = await Promise.all([
    Promise.resolve(resolveHitlApprovalAtomic(approval.id, "APPROVED", "approve")),
    Promise.resolve(resolveHitlApprovalAtomic(approval.id, "APPROVED", "approve")),
  ]);
  const okCount = [first, second].filter((r) => r.ok).length;
  const conflictCount = [first, second].filter((r) => !r.ok && r.status === 409).length;
  assert.equal(okCount, 1);
  assert.equal(conflictCount, 1);
  console.log("PASS HITL-01 & HITL-02: Policy & atomic at-most-once lock verified");

  // 3. MCP-01 & SSRF Guard
  assert.equal(validateExternalUrl("http://169.254.169.254/latest/meta-data").allowed, false);
  assert.equal(validateExternalUrl("http://127.0.0.1:3000/api").allowed, false);
  assert.equal(validateExternalUrl("https://mcp.zapier.com/api/mcp").allowed, true);
  assert.equal(normalizeMcpToolName("Zapier MCP", "Gmail Send"), "mcp__zapier_mcp__gmail_send");
  console.log("PASS MCP-01: SSRF guard & tool normalization verified");

  // 4. SKL-01: 112 unified skills indexed + SHA-256 caching
  const skills = loadSkillsIndex();
  assert.equal(skills.length, 112, `Expected 112 skills, got ${skills.length}`);
  const firstRead = readSkillById(skills[0]!.id);
  const secondRead = readSkillById(skills[0]!.id);
  assert.ok(firstRead && !firstRead.cacheHit);
  assert.ok(secondRead && secondRead.cacheHit);
  console.log(`PASS SKL-01: ${skills.length} skills indexed, SHA-256 cache hit verified`);

  // 5. DRM-01: Dreamer read-only checkpoint
  const dream = runDreamerCheckpoint("dot-primary");
  assert.equal(dream.readOnlyEnforced, true);
  assert.ok(dream.checkpointPath.startsWith("/agent_notes/dreamer_runs/heartbeat/"));
  console.log(`PASS DRM-01: Dreamer wrote read-only checkpoint ${dream.checkpointPath}`);

  // 6. FMT-01: Zero-asterisk formatter with • bullets
  const formatted = sanitizeAgentText(
    "1. **Email** – Send invoice to Sam\n* Check `attachment`\n- Confirm address"
  );
  assert.ok(!formatted.includes("*"), `Asterisk leaked: ${formatted}`);
  assert.ok(!formatted.includes("`"), `Backtick leaked: ${formatted}`);
  assert.ok(formatted.includes("• Check attachment"), `Expected • bullet: ${formatted}`);
  assert.ok(formatted.includes("• Confirm address"), `Expected • bullet: ${formatted}`);
  console.log("PASS FMT-01: Zero-asterisk & • bullet sanitizer verified");

  // Cleanup QA message/approval rows so DB stays spotless
  db.prepare("DELETE FROM hitl_approvals WHERE id = ?").run(approval.id);
  db.prepare("DELETE FROM messages WHERE id = ?").run(msgId);
}

main().catch((err) => {
  console.error("QA VERIFICATION FAILED:", err);
  process.exit(1);
});

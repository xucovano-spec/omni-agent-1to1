import { getDb, listGuardrails } from "@/db";
import { sha256Hex } from "@/lib/crypto";
import type { GuardrailInstruction, HitlOption, RiskTier } from "@/types/domain";

export interface PolicyEvaluation {
  riskTier: RiskTier;
  matchedRuleId: string | null;
  reason: string;
}

export function canonicalizeArgs(args: unknown): string {
  if (args === null || typeof args !== "object") return JSON.stringify(args);
  if (Array.isArray(args)) return `[${args.map(canonicalizeArgs).join(",")}]`;
  const entries = Object.entries(args as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalizeArgs(v)}`).join(",")}}`;
}

export function computeIdempotencyKey(
  runId: string,
  stepIndex: number,
  toolName: string,
  args: unknown
): string {
  return sha256Hex(`${runId}:${stepIndex}:${toolName}:${canonicalizeArgs(args)}`);
}

const HAND_BACK_KEYWORDS = ["bank", "password", "2fa", "captcha", "ssn", "credit card", "stripe login"];
const ASK_FIRST_KEYWORDS = [
  "send email",
  "email ",
  "gmail",
  "delete",
  "remove",
  "purchase",
  "buy",
  "pay",
  "book",
  "flight",
  "upload",
  "post ",
  "tweet",
  "slack dm",
  "invoice",
];

/**
 * Fail-closed server-side HITL Policy Engine.
 * Evaluates compiled guardrail instructions deterministically; falls back to ASK_FIRST on ambiguity.
 */
export function evaluateToolPolicy(
  toolName: string,
  args: unknown,
  dotId = "dot-primary",
  rules: GuardrailInstruction[] = listGuardrails(dotId)
): PolicyEvaluation {
  try {
    const haystack = `${toolName} ${JSON.stringify(args)}`.toLowerCase();

    for (const kw of HAND_BACK_KEYWORDS) {
      if (haystack.includes(kw)) {
        return {
          riskTier: "HAND_BACK_TO_USER",
          matchedRuleId: "builtin-hand-back",
          reason: `Detected sensitive keyword "${kw}" requiring direct user browser control.`,
        };
      }
    }

    const enabledRules = rules.filter((r) => r.enabled).sort((a, b) => a.priority - b.priority);
    const db = getDb();
    for (const rule of enabledRules) {
      const row = db
        .prepare("SELECT compiled_policy_json FROM guardrail_instructions WHERE id = ?")
        .get(rule.id) as { compiled_policy_json: string } | undefined;
      if (!row) continue;
      const compiled = JSON.parse(row.compiled_policy_json) as { match?: string[]; action?: RiskTier };
      const keywords = compiled.match ?? [];
      if (keywords.some((kw) => haystack.includes(kw.toLowerCase()))) {
        return {
          riskTier: compiled.action ?? "ASK_FIRST",
          matchedRuleId: rule.id,
          reason: rule.naturalLanguageRule,
        };
      }
    }

    for (const kw of ASK_FIRST_KEYWORDS) {
      if (haystack.includes(kw)) {
        return {
          riskTier: "ASK_FIRST",
          matchedRuleId: "builtin-ask-first",
          reason: `Mutating external action detected ("${kw.trim()}").`,
        };
      }
    }

    return {
      riskTier: "AUTO_ALLOW",
      matchedRuleId: null,
      reason: "Read-only or safe internal operation.",
    };
  } catch {
    // Fail CLOSED strictly to ASK_FIRST on any classifier error
    return {
      riskTier: "ASK_FIRST",
      matchedRuleId: "fail-closed-fallback",
      reason: "Policy evaluator encountered an error; failing closed to ASK_FIRST.",
    };
  }
}

export function createPendingHitlApproval(input: {
  dotId: string;
  runId: string;
  stepIndex: number;
  messageId: string;
  toolName: string;
  toolArgs: Record<string, unknown>;
  riskTier: RiskTier;
  actionSummary: string;
  details: string;
  guardrailId?: string | null;
  options?: HitlOption[];
  ttlSeconds?: number;
}): { id: string; idempotencyKey: string; expiresAt: string; alreadyExisted: boolean } {
  const db = getDb();
  const idempotencyKey = computeIdempotencyKey(
    input.runId,
    input.stepIndex,
    input.toolName,
    input.toolArgs
  );
  const existing = db
    .prepare("SELECT id, expires_at FROM hitl_approvals WHERE idempotency_key = ?")
    .get(idempotencyKey) as { id: string; expires_at: string } | undefined;

  if (existing) {
    return { id: existing.id, idempotencyKey, expiresAt: existing.expires_at, alreadyExisted: true };
  }

  const id = `hitl-${idempotencyKey.slice(0, 12)}`;
  const now = new Date();
  const expiresAt = new Date(now.getTime() + (input.ttlSeconds ?? 900) * 1000).toISOString();
  const options: HitlOption[] = input.options ?? [
    { id: "deny", label: "No", style: "secondary", decision: "DENIED" },
    { id: "approve", label: "Approve", style: "primary", decision: "APPROVED" },
  ];

  db.prepare(
    `INSERT INTO hitl_approvals (id, dot_id, run_id, message_id, guardrail_id, tool_name, tool_args_json, risk_tier, action_summary, details, options_json, decision, idempotency_key, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?, ?)`
  ).run(
    id,
    input.dotId,
    input.runId,
    input.messageId,
    input.guardrailId ?? null,
    input.toolName,
    JSON.stringify(input.toolArgs),
    input.riskTier,
    input.actionSummary,
    input.details,
    JSON.stringify(options),
    idempotencyKey,
    expiresAt,
    now.toISOString()
  );

  return { id, idempotencyKey, expiresAt, alreadyExisted: false };
}

/**
 * Atomic at-most-once approval resolution.
 * Guarantees parallel double-clicks succeed strictly once.
 */
export function resolveHitlApprovalAtomic(
  approvalId: string,
  decision: "APPROVED" | "MODIFIED" | "DENIED",
  selectedOptionId: string
):
  | { ok: true; approvalId: string; decision: "APPROVED" | "MODIFIED" | "DENIED"; decidedAt: string; toolName: string }
  | { ok: false; status: 404 | 409; error: string } {
  const db = getDb();
  const now = new Date().toISOString();

  const row = db
    .prepare("SELECT id, decision, expires_at, tool_name FROM hitl_approvals WHERE id = ?")
    .get(approvalId) as
    | { id: string; decision: string; expires_at: string; tool_name: string }
    | undefined;

  if (!row) {
    return { ok: false, status: 404, error: "Approval record not found." };
  }

  if (row.expires_at <= now && row.decision === "PENDING") {
    db.prepare("UPDATE hitl_approvals SET decision = 'EXPIRED', decided_at = ? WHERE id = ? AND decision = 'PENDING'").run(
      now,
      approvalId
    );
    return { ok: false, status: 409, error: "Approval request has expired." };
  }

  const result = db
    .prepare(
      `UPDATE hitl_approvals
       SET decision = ?, selected_option_id = ?, decided_at = ?
       WHERE id = ? AND decision = 'PENDING' AND expires_at > ?`
    )
    .run(decision, selectedOptionId, now, approvalId, now);

  if (Number(result.changes) !== 1) {
    return { ok: false, status: 409, error: `Approval already resolved as ${row.decision}.` };
  }

  return { ok: true, approvalId, decision, decidedAt: now, toolName: row.tool_name };
}

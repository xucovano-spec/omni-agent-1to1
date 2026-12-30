import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, getNextMessageSeq, getPrimaryDot, listActivities, listMessagesWithHitl } from "@/db";
import { runAutonomousAgentLoop } from "@/lib/agent/engine";
import { createPendingHitlApproval, evaluateToolPolicy } from "@/lib/hitl/policy-engine";
import { sseHub } from "@/lib/sse/hub";
import type { ChatMessage } from "@/types/domain";

const ChatSchema = z.object({
  dotId: z.string().default("dot-primary"),
  content: z.string().min(1).max(8000),
  preferredProviderId: z.string().optional(),
  preferredModel: z.string().optional(),
});

export async function POST(request: Request) {
  const parsed = ChatSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { dotId, content, preferredProviderId, preferredModel } = parsed.data;
  const db = getDb();
  const dot = getPrimaryDot();
  const now = new Date().toISOString();

  const userMsgId = `msg-u-${Date.now()}`;
  const userSeq = getNextMessageSeq(dotId);
  db.prepare(
    `INSERT INTO messages (id, dot_id, thread_id, role, content, parts_json, status, seq, created_at)
     VALUES (?, ?, NULL, 'USER', ?, '{}', 'DONE', ?, ?)`
  ).run(userMsgId, dotId, content, userSeq, now);

  const userMessage: ChatMessage = {
    id: userMsgId,
    dotId,
    threadId: null,
    role: "USER",
    content,
    seq: userSeq,
    createdAt: now,
  };

  sseHub.emit(dotId, "message.start", { message: userMessage });
  sseHub.emit(dotId, "status.shimmer", { label: "Evaluating guardrails..." });

  const policy = evaluateToolPolicy("chat_intent", { content }, dotId);

  if (policy.riskTier === "ASK_FIRST" || policy.riskTier === "HAND_BACK_TO_USER") {
    const assistantMsgId = `msg-h-${Date.now()}`;
    const assistantSeq = getNextMessageSeq(dotId);
    const runId = `run-${Date.now()}`;
    const isHandBack = policy.riskTier === "HAND_BACK_TO_USER";

    const approval = createPendingHitlApproval({
      dotId,
      runId,
      stepIndex: 0,
      messageId: assistantMsgId,
      toolName: isHandBack ? "browser__hand_back_to_user" : "mcp__zapier__guarded_action",
      toolArgs: { userRequest: content },
      riskTier: policy.riskTier,
      actionSummary: isHandBack
        ? "Sensitive login/payment step — hand back browser control?"
        : `Approve this action? "${content.slice(0, 72)}"`,
      details: policy.reason,
      guardrailId: policy.matchedRuleId,
      options: isHandBack
        ? [
            { id: "cancel", label: "Cancel", style: "secondary", decision: "DENIED" },
            { id: "take_control", label: "Take Control", style: "primary", decision: "APPROVED" },
          ]
        : [
            { id: "deny", label: "No", style: "secondary", decision: "DENIED" },
            { id: "approve", label: "Approve", style: "primary", decision: "APPROVED" },
          ],
    });

    const parts = {
      hitlApprovalId: approval.id,
      replyTo: {
        messageId: userMsgId,
        authorLabel: "You",
        excerpt: content.slice(0, 64),
      },
      replyCount: 1,
      agentSteps: [
        {
          id: `guard-${Date.now()}`,
          tool: "hitl_policy_engine",
          status: "paused_hitl",
          summary: `${policy.riskTier}: ${policy.reason}`,
        },
      ],
    };

    const replyText = isHandBack
      ? "For your security, I paused before touching login or payment fields. Click Take Control to continue in the browser."
      : "My guardrail policy requires your approval before executing this external action.";

    db.prepare(
      `INSERT INTO messages (id, dot_id, thread_id, role, content, parts_json, status, seq, created_at)
       VALUES (?, ?, NULL, 'HITL_CARD', ?, ?, 'DONE', ?, ?)`
    ).run(assistantMsgId, dotId, replyText, JSON.stringify(parts), assistantSeq, now);

    const hitlMessage = listMessagesWithHitl(dotId).find((m) => m.id === assistantMsgId)!;
    sseHub.emit(dotId, "hitl.card", { message: hitlMessage });
    sseHub.emit(dotId, "status.shimmer", { label: "Waiting for your approval" });

    return NextResponse.json({
      userMessage,
      assistantMessage: hitlMessage,
      policy,
    });
  }

  // Trigger Grok Bot In-Chat Form when user asks to fill a form / book
  if (/\b(form|booking|flight|restaurant|schedule)\b/i.test(content) && !/\b(remind|remember|dreamer)\b/i.test(content)) {
    const assistantMsgId = `msg-f-${Date.now()}`;
    const assistantSeq = getNextMessageSeq(dotId);
    const parts = {
      inChatForm: {
        id: `form-${Date.now()}`,
        title: "Quick Details (In-Chat Form)",
        description: "Fill these fields so I can prepare the guarded action card.",
        submitLabel: "Prepare Action",
        fields: [
          { id: "target", label: "Destination / Target", type: "text", placeholder: "e.g. Tbilisi → London", required: true },
          { id: "date", label: "Preferred Date", type: "date", required: true },
          { id: "budget", label: "Max Budget ($)", type: "number", placeholder: "450" },
        ],
      },
      agentSteps: [
        {
          id: `form-step-${Date.now()}`,
          tool: "in_chat_forms",
          status: "done",
          summary: "Rendered inline Grok Bot form",
        },
      ],
    };
    const replyText = "Got it — fill out this quick inline form and I'll queue a guarded approval card for you.";
    db.prepare(
      `INSERT INTO messages (id, dot_id, thread_id, role, content, parts_json, status, seq, created_at)
       VALUES (?, ?, NULL, 'ASSISTANT', ?, ?, 'DONE', ?, ?)`
    ).run(assistantMsgId, dotId, replyText, JSON.stringify(parts), assistantSeq, now);
    const formMessage = listMessagesWithHitl(dotId).find((m) => m.id === assistantMsgId)!;
    sseHub.emit(dotId, "message.done", { message: formMessage });
    sseHub.emit(dotId, "status.shimmer", { label: "Online · Ready" });
    return NextResponse.json({ userMessage, assistantMessage: formMessage, policy });
  }

  sseHub.emit(dotId, "status.shimmer", { label: "Running autonomous agent tools..." });
  const history = listMessagesWithHitl(dotId)
    .slice(-10)
    .map((m) => ({
      role: (m.role === "USER" ? "user" : "assistant") as "user" | "assistant",
      content: m.content,
    }));

  const agentOutcome = await runAutonomousAgentLoop({
    dotId,
    dotName: dot.name,
    userContent: content,
    history,
    preferredProviderId,
    preferredModel,
  });

  const assistantMsgId = `msg-a-${Date.now()}`;
  const assistantSeq = getNextMessageSeq(dotId);
  const parts = {
    agentSteps: agentOutcome.agentSteps,
    providerUsed: agentOutcome.providerUsed,
    modelUsed: agentOutcome.modelUsed,
    latencyMs: agentOutcome.latencyMs,
  };
  const replyNow = new Date().toISOString();
  db.prepare(
    `INSERT INTO messages (id, dot_id, thread_id, role, content, parts_json, status, seq, created_at)
     VALUES (?, ?, NULL, 'ASSISTANT', ?, ?, 'DONE', ?, ?)`
  ).run(assistantMsgId, dotId, agentOutcome.text, JSON.stringify(parts), assistantSeq, replyNow);

  const assistantMessage: ChatMessage = {
    id: assistantMsgId,
    dotId,
    threadId: null,
    role: "ASSISTANT",
    content: agentOutcome.text,
    agentSteps: agentOutcome.agentSteps,
    providerUsed: agentOutcome.providerUsed,
    modelUsed: agentOutcome.modelUsed,
    latencyMs: agentOutcome.latencyMs,
    seq: assistantSeq,
    createdAt: replyNow,
  };

  if (agentOutcome.activitiesUpdated) {
    sseHub.emit(dotId, "activity.updated", {
      kind: "agent_activity",
      activities: listActivities(dotId),
    });
  }
  sseHub.emit(dotId, "message.done", { message: assistantMessage });
  sseHub.emit(dotId, "status.shimmer", { label: "Online · Ready" });

  return NextResponse.json({
    userMessage,
    assistantMessage,
    policy,
  });
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, getNextMessageSeq, getPrimaryDot, listMessagesWithHitl } from "@/db";
import { createPendingHitlApproval, evaluateToolPolicy } from "@/lib/hitl/policy-engine";
import { buildProvidersFromEnv, callWithFreeRouterFailover } from "@/lib/llm/router";
import { sseHub } from "@/lib/sse/hub";
import type { ChatMessage } from "@/types/domain";

const ChatSchema = z.object({
  dotId: z.string().default("dot-primary"),
  content: z.string().min(1).max(8000),
});

export async function POST(request: Request) {
  const parsed = ChatSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { dotId, content } = parsed.data;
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

  // Trigger Grok Bot In-Chat Form when user asks to configure/book/form
  if (/\b(form|booking|flight|restaurant|schedule)\b/i.test(content)) {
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

  sseHub.emit(dotId, "status.shimmer", { label: "Routing via free LLM failover..." });
  const configuredProviders = buildProvidersFromEnv();

  let assistantText = "";
  let providerUsed = "local-deterministic";
  let modelUsed = "omni-router-standby";
  let latencyMs = 4;

  if (configuredProviders.length > 0) {
    try {
      const history = listMessagesWithHitl(dotId)
        .slice(-10)
        .map((m) => ({
          role: (m.role === "USER" ? "user" : "assistant") as "user" | "assistant",
          content: m.content,
        }));
      const result = await callWithFreeRouterFailover({
        role: "chat",
        messages: [
          {
            role: "system",
            content: `You are ${dot.name}, a unified personal AI agent (ChatGPT Dots + Claude Duet + Grok Bot). Keep replies concise, helpful, and first-person.`,
          },
          ...history,
        ],
      });
      const json = (await result.response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      assistantText =
        json.choices?.[0]?.message?.content?.trim() ||
        "Completed your request through the active free router.";
      providerUsed = result.providerId;
      modelUsed = result.model;
      latencyMs = result.latencyMs;
    } catch (err) {
      assistantText = `All configured LLM routers returned errors (${(err as Error).message.slice(0, 140)}). Open **Free Routers Studio** in the left rail to add or ping a free key (OpenRouter, Gemini, Groq, or Ollama).`;
    }
  } else {
    assistantText = `No live API key is configured in \`.env\` yet. Add any single key in **Free Routers Studio** (OpenRouter \`:free\`, Gemini Free, Groq, Cerebras, Mistral, GitHub Models, Hugging Face, or local Ollama) to enable live streaming completions. Your message "${content.slice(0, 80)}" passed the server-side HITL Guardrail as \`${policy.riskTier}\`.`;
  }

  const assistantMsgId = `msg-a-${Date.now()}`;
  const assistantSeq = getNextMessageSeq(dotId);
  const parts = { providerUsed, modelUsed, latencyMs };
  db.prepare(
    `INSERT INTO messages (id, dot_id, thread_id, role, content, parts_json, status, seq, created_at)
     VALUES (?, ?, NULL, 'ASSISTANT', ?, ?, 'DONE', ?, ?)`
  ).run(assistantMsgId, dotId, assistantText, JSON.stringify(parts), assistantSeq, new Date().toISOString());

  const assistantMessage: ChatMessage = {
    id: assistantMsgId,
    dotId,
    threadId: null,
    role: "ASSISTANT",
    content: assistantText,
    providerUsed,
    modelUsed,
    latencyMs,
    seq: assistantSeq,
    createdAt: new Date().toISOString(),
  };

  sseHub.emit(dotId, "message.done", { message: assistantMessage });
  sseHub.emit(dotId, "status.shimmer", { label: "Online · Ready" });

  return NextResponse.json({
    userMessage,
    assistantMessage,
    policy,
  });
}

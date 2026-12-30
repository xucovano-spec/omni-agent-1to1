import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, getNextMessageSeq, listMessagesWithHitl, saveDotMemory } from "@/db";
import { sanitizeAgentText } from "@/lib/agent/format";
import { estimateMessageTokens } from "@/lib/llm/models";
import { buildProvidersFromEnv, callWithFreeRouterFailover } from "@/lib/llm/router";
import { sseHub } from "@/lib/sse/hub";
import type { ChatMessage } from "@/types/domain";

const CompactSchema = z.object({
  dotId: z.string().default("dot-primary"),
  keepRecent: z.number().int().min(1).max(6).default(2),
});

export async function POST(request: Request) {
  const parsed = CompactSchema.safeParse(await request.json().catch(() => ({})));
  const dotId = parsed.success ? parsed.data.dotId : "dot-primary";
  const keepRecent = parsed.success ? parsed.data.keepRecent : 2;

  const messages = listMessagesWithHitl(dotId);
  const tokensBefore = messages.reduce((sum, m) => sum + estimateMessageTokens(m.content), 0);

  if (messages.length <= keepRecent) {
    return NextResponse.json({
      compacted: false,
      message: "Context is already compact.",
      tokensBefore,
      tokensAfter: tokensBefore,
      removedCount: 0,
      messages,
    });
  }

  const older = messages.slice(0, messages.length - keepRecent);
  const recent = messages.slice(messages.length - keepRecent);

  // Never delete pending HITL approval cards
  const pendingToKeep = older.filter((m) => m.hitlCard?.decision === "PENDING");
  const compressible = older.filter((m) => m.hitlCard?.decision !== "PENDING");

  if (compressible.length === 0) {
    return NextResponse.json({
      compacted: false,
      message: "No compressible messages (pending HITL cards are protected).",
      tokensBefore,
      tokensAfter: tokensBefore,
      removedCount: 0,
      messages,
    });
  }

  let summaryText = "";
  const providers = buildProvidersFromEnv();

  if (providers.length > 0) {
    try {
      const transcript = compressible
        .map((m) => `${m.role}: ${m.content.slice(0, 320)}`)
        .join("\n")
        .slice(0, 6000);
      const res = await callWithFreeRouterFailover({
        role: "fast",
        messages: [
          {
            role: "system",
            content:
              "Compact the following conversation history into a concise 3-bullet summary using the • bullet character only. Never use asterisks (* or **) or markdown formatting.",
          },
          { role: "user", content: transcript },
        ],
        maxTokens: 220,
      });
      const json = (await res.response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      summaryText = json.choices?.[0]?.message?.content?.trim() || "";
    } catch {
      summaryText = "";
    }
  }

  if (!summaryText) {
    const highlights = compressible
      .slice(-4)
      .map((m) => `• ${m.role === "USER" ? "User" : "Agent"}: ${sanitizeAgentText(m.content).replace(/\s+/g, " ").slice(0, 90)}`)
      .join("\n");
    summaryText = `Compacted ${compressible.length} older messages into memory:\n${highlights}`;
  } else {
    summaryText = sanitizeAgentText(summaryText);
  }

  saveDotMemory(`Context snapshot (${compressible.length} msgs): ${summaryText}`, dotId, "COMPACT");

  const db = getDb();
  const deleteStmt = db.prepare("DELETE FROM messages WHERE id = ?");
  for (const m of compressible) {
    deleteStmt.run(m.id);
  }

  const summaryId = `msg-compact-${Date.now()}`;
  const minSeq = Math.max(0, (recent[0]?.seq ?? 1) - 1);
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO messages (id, dot_id, thread_id, role, content, parts_json, status, seq, created_at)
     VALUES (?, ?, NULL, 'SYSTEM', ?, ?, 'DONE', ?, ?)`
  ).run(
    summaryId,
    dotId,
    summaryText,
    JSON.stringify({
      compactedCount: compressible.length,
      agentSteps: [
        {
          id: `compact-${Date.now()}`,
          tool: "context_compact",
          status: "done",
          summary: `Compressed ${compressible.length} messages & archived to dot_memories`,
        },
      ],
    }),
    minSeq > 0 ? minSeq : getNextMessageSeq(dotId),
    now
  );

  // Re-fetch cleanly ordered list
  const updatedMessages: ChatMessage[] = [
    ...pendingToKeep,
    ...listMessagesWithHitl(dotId).filter((m) => !pendingToKeep.some((p) => p.id === m.id)),
  ].sort((a, b) => a.seq - b.seq);

  const tokensAfter = updatedMessages.reduce((sum, m) => sum + estimateMessageTokens(m.content), 0);

  sseHub.emit(dotId, "status.shimmer", {
    label: `Context compacted (${tokensBefore} → ${tokensAfter} tok)`,
  });

  return NextResponse.json({
    compacted: true,
    tokensBefore,
    tokensAfter,
    savedTokens: Math.max(0, tokensBefore - tokensAfter),
    removedCount: compressible.length,
    messages: updatedMessages,
  });
}

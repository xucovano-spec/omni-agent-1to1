import { createScheduledActivity, saveDotMemory, searchDotMemories } from "@/db";
import { runDreamerCheckpoint } from "@/lib/dreamer/worker";
import {
  buildProvidersFromEnv,
  callWithFreeRouterFailover,
  type ToolMessagePayload,
} from "@/lib/llm/router";
import { loadSkillsIndex, readSkillById } from "@/lib/prompts/loader";
import { sanitizeAgentText } from "@/lib/agent/format";
import { validateExternalUrl } from "@/lib/security/ssrf";
import type { AgentStepTrace } from "@/types/domain";

export const AGENT_TOOL_DEFINITIONS = [
  {
    type: "function",
    function: {
      name: "skills_search",
      description:
        "Search the 112 unified Omni-Agent skills index (OpenAI Dots, Claude Duet, Grok Bot) by keyword.",
      parameters: {
        type: "object",
        properties: { query: { type: "string", description: "Search term, e.g. email, flights, slides" } },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "skills_read",
      description: "Load the full instructions of a specific skill by id or name using progressive disclosure (SHA-256 cached).",
      parameters: {
        type: "object",
        properties: { skill_id: { type: "string", description: "Skill id or name, e.g. email or openai_dots:email" } },
        required: ["skill_id"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "memory_save",
      description: "Persist an important user preference or fact into dot_memories.",
      parameters: {
        type: "object",
        properties: { content: { type: "string" } },
        required: ["content"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "memory_search",
      description: "Search persistent dot_memories for previously stored user facts or preferences.",
      parameters: {
        type: "object",
        properties: { query: { type: "string" } },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "dreamer_checkpoint",
      description: "Run a strict read-only Dreamer heartbeat checkpoint now.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "activity_schedule",
      description: "Schedule a proactive follow-up, Morning Brief, or recurring background task.",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string" },
          prompt: { type: "string" },
          cron_expr: { type: "string", description: "Optional cron expression, e.g. '0 8 * * *'" },
        },
        required: ["title", "prompt"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "url_safety_check",
      description: "Validate an external URL against SSRF guards before browsing or connecting MCP.",
      parameters: {
        type: "object",
        properties: { url: { type: "string" } },
        required: ["url"],
      },
    },
  },
];

function executeBuiltinTool(
  toolName: string,
  args: Record<string, unknown>,
  dotId: string
): { result: string; summary: string } {
  switch (toolName) {
    case "skills_search": {
      const q = String(args.query ?? "").toLowerCase();
      const matches = loadSkillsIndex()
        .filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            (s.description?.toLowerCase().includes(q) ?? false)
        )
        .slice(0, 6);
      return {
        result: JSON.stringify(matches.map((m) => ({ id: m.id, name: m.name, provider: m.provider, desc: m.description }))),
        summary: `Found ${matches.length} skill(s) for "${q || "all"}"`,
      };
    }
    case "skills_read": {
      const id = String(args.skill_id ?? "");
      const found = readSkillById(id);
      if (!found) {
        return { result: JSON.stringify({ error: "Skill not found" }), summary: `Skill "${id}" not found` };
      }
      return {
        result: found.content.slice(0, 2600),
        summary: `Loaded ${found.entry.name} (${found.cacheHit ? "SHA-256 cache hit" : "fresh read"})`,
      };
    }
    case "memory_save": {
      const text = String(args.content ?? "").trim();
      const saved = saveDotMemory(text, dotId);
      return {
        result: JSON.stringify(saved),
        summary: `Saved memory: "${text.slice(0, 48)}"`,
      };
    }
    case "memory_search": {
      const q = String(args.query ?? "");
      const rows = searchDotMemories(q, dotId);
      return {
        result: JSON.stringify(rows),
        summary: `Retrieved ${rows.length} memory record(s)`,
      };
    }
    case "dreamer_checkpoint": {
      const res = runDreamerCheckpoint(dotId);
      return {
        result: JSON.stringify(res),
        summary: `Saved checkpoint ${res.checkpointPath}`,
      };
    }
    case "activity_schedule": {
      const act = createScheduledActivity({
        dotId,
        title: String(args.title ?? "Agent Follow-Up"),
        prompt: String(args.prompt ?? ""),
        cronExpr: typeof args.cron_expr === "string" ? args.cron_expr : "0 9 * * *",
      });
      return {
        result: JSON.stringify(act),
        summary: `Scheduled "${act.title}" (${act.cronExpr})`,
      };
    }
    case "url_safety_check": {
      const url = String(args.url ?? "");
      const check = validateExternalUrl(url);
      return {
        result: JSON.stringify(check),
        summary: check.allowed ? `URL allowed: ${url}` : `SSRF blocked: ${check.reason}`,
      };
    }
    default:
      return {
        result: JSON.stringify({ error: `Unknown tool: ${toolName}` }),
        summary: `Skipped unknown tool "${toolName}"`,
      };
  }
}

export interface AgentLoopOutcome {
  text: string;
  agentSteps: AgentStepTrace[];
  providerUsed: string;
  modelUsed: string;
  latencyMs: number;
  activitiesUpdated: boolean;
}

function runDeterministicFallbackAgent(
  userContent: string,
  dotName: string,
  dotId: string
): AgentLoopOutcome {
  const started = Date.now();
  const steps: AgentStepTrace[] = [];
  let activitiesUpdated = false;
  const lower = userContent.toLowerCase();
  const replyLines: string[] = [];

  if (/\b(remember|save memory|note that|დაიმახსოვრე)\b/i.test(userContent)) {
    const clean = userContent.replace(/^(remember|save memory|note that|დაიმახსოვრე)[:\s]*/i, "").trim() || userContent;
    const exec = executeBuiltinTool("memory_save", { content: clean }, dotId);
    steps.push({ id: `step-${Date.now()}-1`, tool: "memory_save", status: "done", summary: exec.summary, durationMs: 3 });
    replyLines.push(`Saved to your private memory:\n• ${clean}`);
  }

  if (/\b(memory|memories|what do you remember|გახსოვს)\b/i.test(userContent)) {
    const exec = executeBuiltinTool("memory_search", { query: "" }, dotId);
    const items = JSON.parse(exec.result) as Array<{ content: string }>;
    steps.push({ id: `step-${Date.now()}-2`, tool: "memory_search", status: "done", summary: exec.summary, durationMs: 2 });
    if (items.length > 0) {
      replyLines.push(`Here are your recent memories:\n${items.map((m) => `• ${m.content}`).join("\n")}`);
    } else {
      replyLines.push("No memories saved yet. Write \"remember: ...\" and I will save it for you.");
    }
  }

  if (/\b(dreamer|checkpoint|heartbeat)\b/i.test(lower)) {
    const exec = executeBuiltinTool("dreamer_checkpoint", {}, dotId);
    activitiesUpdated = true;
    steps.push({ id: `step-${Date.now()}-3`, tool: "dreamer_checkpoint", status: "done", summary: exec.summary, durationMs: 6 });
    replyLines.push(`Executed a strict read-only Dreamer checkpoint:\n• ${exec.summary}`);
  }

  if (/\b(skill|skills|catalog|სკილ)\b/i.test(lower)) {
    const token = lower.replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).find((w) => w.length >= 4 && !["skill", "skills", "find", "search", "show", "list", "about"].includes(w)) ?? "email";
    const exec = executeBuiltinTool("skills_search", { query: token }, dotId);
    const matches = JSON.parse(exec.result) as Array<{ id: string; name: string; provider: string }>;
    steps.push({ id: `step-${Date.now()}-4`, tool: "skills_search", status: "done", summary: exec.summary, durationMs: 4 });
    if (matches.length > 0) {
      replyLines.push(
        `Matched ${matches.length} skills in the 112-skill vault:\n` +
          matches.map((m) => `• ${m.name} (${m.provider})`).join("\n")
      );
    }
  }

  const urlMatch = userContent.match(/https?:\/\/[^\s]+/i);
  if (urlMatch) {
    const exec = executeBuiltinTool("url_safety_check", { url: urlMatch[0] }, dotId);
    steps.push({ id: `step-${Date.now()}-5`, tool: "url_safety_check", status: "done", summary: exec.summary, durationMs: 1 });
    replyLines.push(`URL safety check:\n• ${exec.summary}`);
  }

  if (replyLines.length === 0) {
    const s = executeBuiltinTool("memory_search", { query: "" }, dotId);
    steps.push({ id: `step-${Date.now()}-0`, tool: "memory_search", status: "done", summary: s.summary, durationMs: 2 });
    replyLines.push(
      `I am ${dotName}, running in local autonomous agent mode.\n• skills_search and skills_read (112 unified skills)\n• memory_save and memory_search (persistent dot_memories)\n• dreamer_checkpoint and activity_schedule\n• url_safety_check and fail-closed HITL approvals\n\nAdd any API key in Free Routers Studio (OpenRouter, Gemini, Groq, or Cerebras) to unlock full multi-step LLM reasoning.`
    );
  }

  return {
    text: sanitizeAgentText(replyLines.join("\n\n")),
    agentSteps: steps,
    providerUsed: "omni-local-agent",
    modelUsed: "deterministic-tools",
    latencyMs: Date.now() - started,
    activitiesUpdated,
  };
}

/**
 * Multi-step OpenAI-compatible Tool-Calling Agent Loop.
 * Executes up to 4 iterations with automatic free-router failover and real local tools.
 */
export async function runAutonomousAgentLoop(input: {
  dotId: string;
  dotName: string;
  userContent: string;
  history: Array<{ role: "user" | "assistant"; content: string }>;
  preferredProviderId?: string;
  preferredModel?: string;
}): Promise<AgentLoopOutcome> {
  const providers = buildProvidersFromEnv();
  if (providers.length === 0) {
    return runDeterministicFallbackAgent(input.userContent, input.dotName, input.dotId);
  }

  const systemPrompt = [
    `You are ${input.dotName}, an autonomous personal AI agent merging OpenAI Dots, Claude Duet, and Grok Bot.`,
    `You have real tools: skills_search, skills_read, memory_save, memory_search, dreamer_checkpoint, activity_schedule, and url_safety_check.`,
    `Use tools whenever helpful to ground answers in the 112 unified skills, persistent memory, or Dreamer checkpoints.`,
    `Never claim to have sent emails, paid money, or mutated external services without HITL approval.`,
    `Formatting rule (strict): NEVER use asterisks (* or **) for bold, italics, or lists, and NEVER use markdown backticks or # headings. Always use the round bullet symbol • for lists and clean plain text.`,
    `Respond concisely and clearly in the same language the user writes (Georgian if the user writes Georgian, English if English).`,
  ].join("\n");

  const messages: ToolMessagePayload[] = [
    { role: "system", content: systemPrompt },
    ...input.history.slice(-10),
  ];

  const agentSteps: AgentStepTrace[] = [];
  let lastProvider = "openrouter";
  let lastModel = input.preferredModel || "openrouter/free";
  let totalLatency = 0;
  let activitiesUpdated = false;

  for (let iteration = 0; iteration < 4; iteration++) {
    let result;
    try {
      result = await callWithFreeRouterFailover({
        role: "chat",
        messages,
        tools: AGENT_TOOL_DEFINITIONS,
        tool_choice: "auto",
        preferredProviderId: input.preferredProviderId,
        preferredModel: input.preferredModel,
      });
    } catch (err) {
      // If provider rejects tool calling, retry once without tools before surfacing fallback
      if (iteration === 0) {
        try {
          result = await callWithFreeRouterFailover({
            role: "chat",
            messages,
            preferredProviderId: input.preferredProviderId,
            preferredModel: input.preferredModel,
          });
        } catch (innerErr) {
          const fallback = runDeterministicFallbackAgent(input.userContent, input.dotName, input.dotId);
          return {
            ...fallback,
            text: sanitizeAgentText(
              `${fallback.text}\n\n• Router failover notice: ${(innerErr as Error).message.slice(0, 180)}`
            ),
          };
        }
      } else {
        return {
          text: sanitizeAgentText(
            `Completed ${agentSteps.length} agent step(s), then hit a router error: ${(err as Error).message.slice(0, 160)}.`
          ),
          agentSteps,
          providerUsed: lastProvider,
          modelUsed: lastModel,
          latencyMs: totalLatency,
          activitiesUpdated,
        };
      }
    }

    lastProvider = result.providerId;
    lastModel = result.model;
    totalLatency += result.latencyMs;

    const json = (await result.response.json()) as {
      choices?: Array<{
        message?: {
          content?: string | null;
          tool_calls?: Array<{
            id: string;
            type: "function";
            function: { name: string; arguments: string };
          }>;
        };
      }>;
    };

    const msg = json.choices?.[0]?.message;
    const toolCalls = msg?.tool_calls;

    if (!toolCalls || toolCalls.length === 0) {
      return {
        text: sanitizeAgentText(msg?.content?.trim() || "Task completed."),
        agentSteps,
        providerUsed: lastProvider,
        modelUsed: lastModel,
        latencyMs: totalLatency,
        activitiesUpdated,
      };
    }

    messages.push({
      role: "assistant",
      content: msg?.content ?? null,
      tool_calls: toolCalls,
    });

    for (const tc of toolCalls) {
      const toolStarted = Date.now();
      let args: Record<string, unknown> = {};
      try {
        args = JSON.parse(tc.function.arguments || "{}") as Record<string, unknown>;
      } catch {
        args = {};
      }
      const exec = executeBuiltinTool(tc.function.name, args, input.dotId);
      if (tc.function.name === "dreamer_checkpoint" || tc.function.name === "activity_schedule") {
        activitiesUpdated = true;
      }
      agentSteps.push({
        id: tc.id || `step-${Date.now()}`,
        tool: tc.function.name,
        status: "done",
        summary: exec.summary,
        argsPreview: tc.function.arguments?.slice(0, 100),
        durationMs: Date.now() - toolStarted,
      });
      messages.push({
        role: "tool",
        tool_call_id: tc.id,
        content: exec.result,
      });
    }
  }

  return {
    text: `Executed ${agentSteps.length} autonomous tool steps. Check the trace above for details.`,
    agentSteps,
    providerUsed: lastProvider,
    modelUsed: lastModel,
    latencyMs: totalLatency,
    activitiesUpdated,
  };
}

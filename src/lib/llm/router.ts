import { listStoredRouterSettings, upsertRouterSetting } from "@/db";
import { decryptSecret, encryptSecret } from "@/lib/crypto";
import type { RouterProviderUI, RouterRole } from "@/types/domain";

export interface RouterProviderConfig {
  id: string;
  label: string;
  baseUrl: string;
  apiKey?: string;
  isLocal?: boolean;
  models: Record<RouterRole, string>;
  extraHeaders?: Record<string, string>;
  enabled: boolean;
  priority: number;
}

export interface ToolMessagePayload {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_call_id?: string;
  tool_calls?: Array<{
    id: string;
    type: "function";
    function: { name: string; arguments: string };
  }>;
}

export interface ChatCompletionRequest {
  role: RouterRole;
  messages: ToolMessagePayload[];
  tools?: unknown[];
  tool_choice?: "auto" | "none";
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
  preferredProviderId?: string;
  preferredModel?: string;
}

export interface RouterCallResult {
  providerId: string;
  providerLabel: string;
  model: string;
  latencyMs: number;
  response: Response;
  failoverTrail: Array<{ providerId: string; status: string; error?: string }>;
}

export interface RouterTelemetry {
  lastLatencyMs: number | null;
  lastStatus: "healthy" | "degraded" | "offline" | "unconfigured";
  lastError: string | null;
  updatedAt: string;
}

const DEFAULT_PRIORITY = [
  "openrouter",
  "gemini",
  "groq",
  "cerebras",
  "mistral",
  "github",
  "huggingface",
  "ollama",
  "lmstudio",
];

const RETRYABLE_STATUSES = new Set([402, 408, 429, 500, 502, 503, 504]);
const telemetryMap = new Map<string, RouterTelemetry>();

function maskApiKey(key?: string): string | null {
  if (!key || key === "ollama" || key === "lm-studio") return null;
  if (key.length <= 8) return "••••" + key.slice(-2);
  return `${key.slice(0, 5)}••••${key.slice(-4)}`;
}

function loadDbOverrides(): Map<
  string,
  {
    enabled?: boolean;
    priority?: number;
    baseUrl?: string;
    apiKey?: string;
    models?: Record<string, string>;
  }
> {
  const map = new Map<
    string,
    {
      enabled?: boolean;
      priority?: number;
      baseUrl?: string;
      apiKey?: string;
      models?: Record<string, string>;
    }
  >();
  try {
    const rows = listStoredRouterSettings();
    for (const row of rows) {
      let apiKey: string | undefined;
      if (row.apiKeyEnc) {
        try {
          apiKey = decryptSecret(row.apiKeyEnc);
        } catch {
          apiKey = undefined;
        }
      }
      map.set(row.id, {
        ...(row.enabled !== null ? { enabled: row.enabled } : {}),
        ...(row.priority !== null ? { priority: row.priority } : {}),
        ...(row.baseUrl ? { baseUrl: row.baseUrl } : {}),
        ...(apiKey !== undefined ? { apiKey } : {}),
        ...(row.models ? { models: row.models } : {}),
      });
    }
  } catch {
    // Allow standalone script tests without initialized DB table if needed
  }
  return map;
}

export function buildAllProvidersFromEnv(env: NodeJS.ProcessEnv = process.env): RouterProviderConfig[] {
  const priorityList = (env.LLM_ROUTER_PRIORITY || DEFAULT_PRIORITY.join(","))
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  for (const id of DEFAULT_PRIORITY) {
    if (!priorityList.includes(id)) priorityList.push(id);
  }

  const base: Record<string, Omit<RouterProviderConfig, "priority">> = {
    openrouter: {
      id: "openrouter",
      label: "OpenRouter (Free & Multimodal)",
      baseUrl: env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1",
      apiKey: env.OPENROUTER_API_KEY,
      enabled: Boolean(env.OPENROUTER_API_KEY),
      extraHeaders: {
        "HTTP-Referer": env.APP_URL || "http://localhost:3000",
        "X-Title": "Omni-Agent Dots 1:1",
      },
      models: {
        chat: env.OPENROUTER_MODEL_CHAT || "openrouter/free",
        reasoning: env.OPENROUTER_MODEL_REASONING || "z-ai/glm-5.3:free",
        fast: env.OPENROUTER_MODEL_FAST || "nvidia/nemotron-3.5-lightning:free",
        guardrail: env.OPENROUTER_MODEL_FAST || "nvidia/nemotron-3.5-lightning:free",
        dreamer: env.OPENROUTER_MODEL_CHAT || "openrouter/free",
      },
    },
    gemini: {
      id: "gemini",
      label: "Google AI Studio (Gemini 4 / 3.8)",
      baseUrl: env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com/v1beta/openai/",
      apiKey: env.GEMINI_API_KEY,
      enabled: Boolean(env.GEMINI_API_KEY),
      models: {
        chat: env.GEMINI_MODEL_CHAT || "gemini-3.8-flash",
        reasoning: env.GEMINI_MODEL_REASONING || "gemini-helium",
        fast: env.GEMINI_MODEL_FAST || "gemini-3.5-flash-lite",
        guardrail: "gemini-3.1-flash-lite",
        dreamer: "gemini-4-hydrogen",
      },
    },
    groq: {
      id: "groq",
      label: "Groq (GPT OSS & Audio/Safety)",
      baseUrl: env.GROQ_BASE_URL || "https://api.groq.com/openai/v1",
      apiKey: env.GROQ_API_KEY,
      enabled: Boolean(env.GROQ_API_KEY),
      models: {
        chat: env.GROQ_MODEL_CHAT || "openai/gpt-oss-120b",
        reasoning: "openai/gpt-oss-120b",
        fast: env.GROQ_MODEL_FAST || "openai/gpt-oss-20b",
        guardrail: "openai/gpt-oss-safeguard-20b",
        dreamer: "qwen/qwen3.8-27b",
      },
    },
    cerebras: {
      id: "cerebras",
      label: "Cerebras (Ultra-Fast Trial $5)",
      baseUrl: env.CEREBRAS_BASE_URL || "https://api.cerebras.ai/v1",
      apiKey: env.CEREBRAS_API_KEY,
      enabled: Boolean(env.CEREBRAS_API_KEY),
      models: {
        chat: env.CEREBRAS_MODEL_CHAT || "qwen-3.8-27b",
        reasoning: "gpt-oss-120b",
        fast: "qwen-3.8-27b",
        guardrail: "qwen-3.8-27b",
        dreamer: "inkling-2-small",
      },
    },
    mistral: {
      id: "mistral",
      label: "Mistral Free Tier",
      baseUrl: env.MISTRAL_BASE_URL || "https://api.mistral.ai/v1",
      apiKey: env.MISTRAL_API_KEY,
      enabled: Boolean(env.MISTRAL_API_KEY),
      models: {
        chat: env.MISTRAL_MODEL_CHAT || "mistral-small-latest",
        reasoning: env.MISTRAL_MODEL_CHAT || "mistral-small-latest",
        fast: "mistral-small-latest",
        guardrail: "mistral-small-latest",
        dreamer: "mistral-small-latest",
      },
    },
    github: {
      id: "github",
      label: "GitHub Models Free",
      baseUrl: env.GITHUB_MODELS_BASE_URL || "https://models.inference.ai.azure.com",
      apiKey: env.GITHUB_MODELS_TOKEN,
      enabled: Boolean(env.GITHUB_MODELS_TOKEN),
      models: {
        chat: env.GITHUB_MODELS_MODEL_CHAT || "gpt-4o-mini",
        reasoning: env.GITHUB_MODELS_MODEL_CHAT || "gpt-4o-mini",
        fast: "gpt-4o-mini",
        guardrail: "gpt-4o-mini",
        dreamer: "gpt-4o-mini",
      },
    },
    huggingface: {
      id: "huggingface",
      label: "Hugging Face Router",
      baseUrl: env.HF_BASE_URL || "https://router.huggingface.co/v1",
      apiKey: env.HF_TOKEN,
      enabled: Boolean(env.HF_TOKEN),
      models: {
        chat: env.HF_MODEL_CHAT || "Qwen/Qwen2.5-72B-Instruct",
        reasoning: env.HF_MODEL_CHAT || "Qwen/Qwen2.5-72B-Instruct",
        fast: env.HF_MODEL_CHAT || "Qwen/Qwen2.5-72B-Instruct",
        guardrail: env.HF_MODEL_CHAT || "Qwen/Qwen2.5-72B-Instruct",
        dreamer: env.HF_MODEL_CHAT || "Qwen/Qwen2.5-72B-Instruct",
      },
    },
    ollama: {
      id: "ollama",
      label: "Ollama Local ($0 Offline)",
      baseUrl: env.OLLAMA_BASE_URL || "http://localhost:11434/v1",
      apiKey: "ollama",
      isLocal: true,
      enabled: Boolean(env.OLLAMA_BASE_URL),
      models: {
        chat: env.OLLAMA_MODEL_CHAT || "qwen2.5-coder:7b",
        reasoning: env.OLLAMA_MODEL_CHAT || "qwen2.5-coder:7b",
        fast: env.OLLAMA_MODEL_CHAT || "qwen2.5-coder:7b",
        guardrail: env.OLLAMA_MODEL_CHAT || "qwen2.5-coder:7b",
        dreamer: env.OLLAMA_MODEL_CHAT || "qwen2.5-coder:7b",
      },
    },
    lmstudio: {
      id: "lmstudio",
      label: "LM Studio Local ($0 Offline)",
      baseUrl: env.LMSTUDIO_BASE_URL || "http://localhost:1234/v1",
      apiKey: "lm-studio",
      isLocal: true,
      enabled: Boolean(env.LMSTUDIO_BASE_URL),
      models: {
        chat: env.LMSTUDIO_MODEL_CHAT || "local-model",
        reasoning: env.LMSTUDIO_MODEL_CHAT || "local-model",
        fast: env.LMSTUDIO_MODEL_CHAT || "local-model",
        guardrail: env.LMSTUDIO_MODEL_CHAT || "local-model",
        dreamer: env.LMSTUDIO_MODEL_CHAT || "local-model",
      },
    },
  };

  const dbOverrides = loadDbOverrides();
  const merged: RouterProviderConfig[] = [];
  for (let idx = 0; idx < priorityList.length; idx++) {
    const id = priorityList[idx];
    if (!id) continue;
    const def = base[id];
    if (!def) continue;
    const ov = dbOverrides.get(id);
    const resolvedKey = ov?.apiKey !== undefined ? ov.apiKey : def.apiKey;
    const resolvedEnabled =
      ov?.enabled !== undefined ? ov.enabled : Boolean(def.isLocal ? def.enabled : resolvedKey);
    merged.push({
      ...def,
      priority: ov?.priority ?? idx + 1,
      enabled: resolvedEnabled,
      baseUrl: ov?.baseUrl ?? def.baseUrl,
      apiKey: resolvedKey,
      models: ov?.models ? { ...def.models, ...ov.models } : def.models,
    });
  }

  return merged.sort((a, b) => a.priority - b.priority);
}

export function buildProvidersFromEnv(env: NodeJS.ProcessEnv = process.env): RouterProviderConfig[] {
  return buildAllProvidersFromEnv(env).filter((p) => p.enabled && (p.isLocal || Boolean(p.apiKey)));
}

export function updateRouterOverride(
  id: string,
  patch: Partial<Pick<RouterProviderConfig, "enabled" | "priority" | "baseUrl" | "models" | "apiKey">>
): void {
  upsertRouterSetting({
    id,
    enabled: patch.enabled,
    priority: patch.priority,
    baseUrl: patch.baseUrl,
    ...(patch.apiKey !== undefined
      ? { apiKeyEnc: patch.apiKey.trim() ? encryptSecret(patch.apiKey.trim()) : null }
      : {}),
    ...(patch.models ? { models: patch.models } : {}),
  });
}

export function recordRouterTelemetry(id: string, data: Omit<RouterTelemetry, "updatedAt">): void {
  telemetryMap.set(id, { ...data, updatedAt: new Date().toISOString() });
}

export function getRoutersForUI(env: NodeJS.ProcessEnv = process.env): RouterProviderUI[] {
  return buildAllProvidersFromEnv(env).map((p) => {
    const t = telemetryMap.get(p.id);
    const configured = Boolean(p.isLocal ? p.baseUrl : p.apiKey);
    return {
      id: p.id,
      label: p.label,
      baseUrl: p.baseUrl,
      configured,
      enabled: p.enabled,
      isLocal: Boolean(p.isLocal),
      priority: p.priority,
      keyHint: maskApiKey(p.apiKey),
      models: p.models,
      lastLatencyMs: t?.lastLatencyMs ?? null,
      lastStatus: t?.lastStatus ?? (configured ? "healthy" : "unconfigured"),
      lastError: t?.lastError ?? null,
    };
  });
}

/**
 * Calls the highest-priority healthy router (or preferredProviderId first) and automatically
 * fails over on HTTP 402/408/429/5xx/timeout/404.
 */
export async function callWithFreeRouterFailover(
  req: ChatCompletionRequest,
  providers: RouterProviderConfig[] = buildProvidersFromEnv(),
  timeoutMs = 28000,
  fetchImpl: typeof fetch = fetch
): Promise<RouterCallResult> {
  if (!providers.length) {
    throw new Error(
      "No LLM routers configured. Add an API key in Free Routers Studio (OpenRouter, Gemini, Groq, Cerebras) or configure OLLAMA_BASE_URL."
    );
  }

  const ordered = req.preferredProviderId
    ? [
        ...providers.filter((p) => p.id === req.preferredProviderId),
        ...providers.filter((p) => p.id !== req.preferredProviderId),
      ]
    : providers;

  const errors: string[] = [];
  const failoverTrail: Array<{ providerId: string; status: string; error?: string }> = [];

  for (const provider of ordered) {
    const model =
      req.preferredProviderId === provider.id && req.preferredModel
        ? req.preferredModel
        : provider.models[req.role] || provider.models.chat;
    const url = `${provider.baseUrl.replace(/\/$/, "")}/chat/completions`;
    const started = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetchImpl(url, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          ...(provider.apiKey ? { Authorization: `Bearer ${provider.apiKey}` } : {}),
          ...(provider.extraHeaders || {}),
        },
        body: JSON.stringify({
          model,
          messages: req.messages,
          ...(req.tools && req.tools.length > 0 ? { tools: req.tools, tool_choice: req.tool_choice ?? "auto" } : {}),
          temperature: req.temperature ?? 0.3,
          ...(req.maxTokens ? { max_tokens: req.maxTokens } : {}),
          stream: Boolean(req.stream),
        }),
      });
      clearTimeout(timer);

      const latencyMs = Date.now() - started;

      if (response.ok) {
        recordRouterTelemetry(provider.id, {
          lastLatencyMs: latencyMs,
          lastStatus: "healthy",
          lastError: null,
        });
        failoverTrail.push({ providerId: provider.id, status: "ok" });
        return {
          providerId: provider.id,
          providerLabel: provider.label,
          model,
          latencyMs,
          response,
          failoverTrail,
        };
      }

      const errText = await response.text().catch(() => "");
      const summary = `HTTP ${response.status}: ${errText.slice(0, 140)}`;
      errors.push(`${provider.id}(${model}) -> ${summary}`);
      failoverTrail.push({ providerId: provider.id, status: String(response.status), error: summary });
      recordRouterTelemetry(provider.id, {
        lastLatencyMs: latencyMs,
        lastStatus: RETRYABLE_STATUSES.has(response.status) ? "degraded" : "offline",
        lastError: summary,
      });
    } catch (err) {
      clearTimeout(timer);
      const latencyMs = Date.now() - started;
      const msg = (err as Error).message || "Network error";
      errors.push(`${provider.id}(${model}) -> ${msg}`);
      failoverTrail.push({ providerId: provider.id, status: "error", error: msg });
      recordRouterTelemetry(provider.id, {
        lastLatencyMs: latencyMs,
        lastStatus: "offline",
        lastError: msg,
      });
    }
  }

  throw new Error(`All configured LLM routers failed:\n${errors.join("\n")}`);
}

export async function pingRouter(providerId: string): Promise<{
  ok: boolean;
  latencyMs: number;
  status: string;
  error?: string;
}> {
  const target = buildAllProvidersFromEnv().find((p) => p.id === providerId);
  if (!target) {
    return { ok: false, latencyMs: 0, status: "not_found", error: "Unknown provider" };
  }
  if (!target.isLocal && !target.apiKey) {
    return { ok: false, latencyMs: 0, status: "unconfigured", error: "API key not configured" };
  }
  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(`${target.baseUrl.replace(/\/$/, "")}/models`, {
      method: "GET",
      signal: controller.signal,
      headers: {
        ...(target.apiKey ? { Authorization: `Bearer ${target.apiKey}` } : {}),
        ...(target.extraHeaders || {}),
      },
    });
    clearTimeout(timer);
    const latencyMs = Date.now() - started;
    if (res.ok) {
      recordRouterTelemetry(providerId, { lastLatencyMs: latencyMs, lastStatus: "healthy", lastError: null });
      return { ok: true, latencyMs, status: "healthy" };
    }
    const err = `HTTP ${res.status}`;
    recordRouterTelemetry(providerId, { lastLatencyMs: latencyMs, lastStatus: "degraded", lastError: err });
    return { ok: false, latencyMs, status: "degraded", error: err };
  } catch (err) {
    clearTimeout(timer);
    const latencyMs = Date.now() - started;
    const msg = (err as Error).message;
    recordRouterTelemetry(providerId, { lastLatencyMs: latencyMs, lastStatus: "offline", lastError: msg });
    return { ok: false, latencyMs, status: "offline", error: msg };
  }
}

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

export interface ChatCompletionRequest {
  role: RouterRole;
  messages: Array<{ role: "system" | "user" | "assistant" | "tool"; content: string }>;
  tools?: unknown[];
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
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
const customOverrideMap = new Map<
  string,
  Partial<Pick<RouterProviderConfig, "enabled" | "priority" | "baseUrl" | "models" | "apiKey">>
>();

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
      label: "OpenRouter (Free & Low-Cost)",
      baseUrl: env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1",
      apiKey: env.OPENROUTER_API_KEY,
      enabled: Boolean(env.OPENROUTER_API_KEY),
      extraHeaders: {
        "HTTP-Referer": env.APP_URL || "http://localhost:3000",
        "X-Title": "Omni-Agent Dots 1:1",
      },
      models: {
        chat: env.OPENROUTER_MODEL_CHAT || "openrouter/free",
        reasoning: env.OPENROUTER_MODEL_REASONING || "deepseek/deepseek-r1:free",
        fast: env.OPENROUTER_MODEL_FAST || "meta-llama/llama-3.3-70b-instruct:free",
        guardrail: env.OPENROUTER_MODEL_FAST || "meta-llama/llama-3.3-70b-instruct:free",
        dreamer: env.OPENROUTER_MODEL_CHAT || "openrouter/free",
      },
    },
    gemini: {
      id: "gemini",
      label: "Google AI Studio (Gemini Free)",
      baseUrl: env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com/v1beta/openai/",
      apiKey: env.GEMINI_API_KEY,
      enabled: Boolean(env.GEMINI_API_KEY),
      models: {
        chat: env.GEMINI_MODEL_CHAT || "gemini-2.5-flash",
        reasoning: env.GEMINI_MODEL_CHAT || "gemini-2.5-flash",
        fast: "gemini-2.5-flash-lite",
        guardrail: "gemini-2.5-flash-lite",
        dreamer: env.GEMINI_MODEL_CHAT || "gemini-2.5-flash",
      },
    },
    groq: {
      id: "groq",
      label: "Groq Free Tier",
      baseUrl: env.GROQ_BASE_URL || "https://api.groq.com/openai/v1",
      apiKey: env.GROQ_API_KEY,
      enabled: Boolean(env.GROQ_API_KEY),
      models: {
        chat: env.GROQ_MODEL_CHAT || "llama-3.3-70b-versatile",
        reasoning: env.GROQ_MODEL_CHAT || "llama-3.3-70b-versatile",
        fast: env.GROQ_MODEL_FAST || "llama-3.1-8b-instant",
        guardrail: env.GROQ_MODEL_FAST || "llama-3.1-8b-instant",
        dreamer: env.GROQ_MODEL_CHAT || "llama-3.3-70b-versatile",
      },
    },
    cerebras: {
      id: "cerebras",
      label: "Cerebras Free Tier",
      baseUrl: env.CEREBRAS_BASE_URL || "https://api.cerebras.ai/v1",
      apiKey: env.CEREBRAS_API_KEY,
      enabled: Boolean(env.CEREBRAS_API_KEY),
      models: {
        chat: env.CEREBRAS_MODEL_CHAT || "llama-3.3-70b",
        reasoning: env.CEREBRAS_MODEL_CHAT || "llama-3.3-70b",
        fast: "llama3.1-8b",
        guardrail: "llama3.1-8b",
        dreamer: env.CEREBRAS_MODEL_CHAT || "llama-3.3-70b",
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

  const merged: RouterProviderConfig[] = [];
  for (let idx = 0; idx < priorityList.length; idx++) {
    const id = priorityList[idx];
    if (!id) continue;
    const def = base[id];
    if (!def) continue;
    const ov = customOverrideMap.get(id);
    merged.push({
      ...def,
      priority: ov?.priority ?? idx + 1,
      enabled: ov?.enabled ?? def.enabled,
      baseUrl: ov?.baseUrl ?? def.baseUrl,
      apiKey: ov?.apiKey !== undefined ? ov.apiKey : def.apiKey,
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
  const prev = customOverrideMap.get(id) ?? {};
  customOverrideMap.set(id, { ...prev, ...patch });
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
      models: p.models,
      lastLatencyMs: t?.lastLatencyMs ?? null,
      lastStatus: t?.lastStatus ?? (configured ? "healthy" : "unconfigured"),
      lastError: t?.lastError ?? null,
    };
  });
}

/**
 * Calls the highest-priority healthy router and automatically fails over on 402/408/429/5xx/timeout.
 */
export async function callWithFreeRouterFailover(
  req: ChatCompletionRequest,
  providers: RouterProviderConfig[] = buildProvidersFromEnv(),
  timeoutMs = 25000,
  fetchImpl: typeof fetch = fetch
): Promise<RouterCallResult> {
  if (!providers.length) {
    throw new Error(
      "No LLM routers configured. Set OPENROUTER_API_KEY, GEMINI_API_KEY, GROQ_API_KEY, or OLLAMA_BASE_URL."
    );
  }

  const errors: string[] = [];
  const failoverTrail: Array<{ providerId: string; status: string; error?: string }> = [];

  for (const provider of providers) {
    const model = provider.models[req.role] || provider.models.chat;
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
          ...(req.tools ? { tools: req.tools } : {}),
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

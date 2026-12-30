/**
 * Universal OpenRouter + Free LLM Router Failover Engine
 * Drop into: src/lib/llm/router.ts
 * Supports: OpenRouter (:free & paid), Gemini Free, Groq, Cerebras, Mistral Free,
 *           GitHub Models, Hugging Face Router, Ollama, and LM Studio.
 */

export type RouterRole = "chat" | "reasoning" | "fast" | "guardrail" | "dreamer";

export interface RouterProviderConfig {
  id: string;
  label: string;
  baseUrl: string;
  apiKey?: string;
  isLocal?: boolean;
  models: Record<RouterRole, string>;
  extraHeaders?: Record<string, string>;
  enabled: boolean;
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
  model: string;
  latencyMs: number;
  response: Response;
}

export function buildProvidersFromEnv(env: NodeJS.ProcessEnv = process.env): RouterProviderConfig[] {
  const all: Record<string, RouterProviderConfig> = {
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

  const priority = (env.LLM_ROUTER_PRIORITY || "openrouter,gemini,groq,cerebras,mistral,github,huggingface,ollama,lmstudio")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  return priority.map((id) => all[id]).filter((p): p is RouterProviderConfig => Boolean(p && p.enabled));
}

const RETRYABLE_STATUSES = new Set([402, 408, 429, 500, 502, 503, 504]);

/**
 * Calls the highest-priority healthy router and automatically fails over on 429/5xx/timeout.
 */
export async function callWithFreeRouterFailover(
  req: ChatCompletionRequest,
  providers: RouterProviderConfig[] = buildProvidersFromEnv(),
  timeoutMs = 25000
): Promise<RouterCallResult> {
  if (!providers.length) {
    throw new Error("No LLM routers configured. Set OPENROUTER_API_KEY, GEMINI_API_KEY, GROQ_API_KEY, or OLLAMA_BASE_URL.");
  }

  const errors: string[] = [];

  for (const provider of providers) {
    const model = provider.models[req.role] || provider.models.chat;
    const url = `${provider.baseUrl.replace(/\/$/, "")}/chat/completions`;
    const started = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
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

      if (response.ok) {
        return { providerId: provider.id, model, latencyMs: Date.now() - started, response };
      }

      const errText = await response.text().catch(() => "");
      errors.push(`${provider.id}(${model}) -> HTTP ${response.status}: ${errText.slice(0, 160)}`);
      if (!RETRYABLE_STATUSES.has(response.status)) {
        // Continue failover even on model-not-found (404) so user stays online
        continue;
      }
    } catch (err) {
      clearTimeout(timer);
      errors.push(`${provider.id}(${model}) -> ${(err as Error).message}`);
    }
  }

  throw new Error(`All configured LLM routers failed:\n${errors.join("\n")}`);
}

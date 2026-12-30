import { z } from "zod";

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  APP_URL: z.string().url().default("http://localhost:3000"),
  HOST: z.string().default("0.0.0.0"),
  PORT: z.coerce.number().int().positive().default(3000),
  SESSION_SECRET: z.string().default("omni-agent-dev-session-secret-change-in-prod"),
  HITL_APPROVAL_SIGNING_SECRET: z.string().default("omni-agent-dev-hitl-signing-secret-change-in-prod"),
  OAUTH_TOKEN_ENCRYPTION_KEY: z.string().default(""),
  DATABASE_URL: z.string().default("file:./data/omni_agent.db"),
  REFERENCES_DIR: z.string().default("./references"),
  UI_DESIGN_SYSTEM_DIR: z.string().default("./ui_design_system"),
  LLM_ROUTER_PRIORITY: z
    .string()
    .default("openrouter,gemini,groq,cerebras,mistral,github,huggingface,ollama,lmstudio"),
  OPENROUTER_API_KEY: z.string().optional(),
  OPENROUTER_BASE_URL: z.string().default("https://openrouter.ai/api/v1"),
  OPENROUTER_MODEL_CHAT: z.string().default("openrouter/free"),
  OPENROUTER_MODEL_REASONING: z.string().default("deepseek/deepseek-r1:free"),
  OPENROUTER_MODEL_FAST: z.string().default("meta-llama/llama-3.3-70b-instruct:free"),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_BASE_URL: z.string().default("https://generativelanguage.googleapis.com/v1beta/openai/"),
  GEMINI_MODEL_CHAT: z.string().default("gemini-2.5-flash"),
  GROQ_API_KEY: z.string().optional(),
  GROQ_BASE_URL: z.string().default("https://api.groq.com/openai/v1"),
  GROQ_MODEL_CHAT: z.string().default("llama-3.3-70b-versatile"),
  GROQ_MODEL_FAST: z.string().default("llama-3.1-8b-instant"),
  CEREBRAS_API_KEY: z.string().optional(),
  CEREBRAS_BASE_URL: z.string().default("https://api.cerebras.ai/v1"),
  CEREBRAS_MODEL_CHAT: z.string().default("llama-3.3-70b"),
  MISTRAL_API_KEY: z.string().optional(),
  MISTRAL_BASE_URL: z.string().default("https://api.mistral.ai/v1"),
  MISTRAL_MODEL_CHAT: z.string().default("mistral-small-latest"),
  GITHUB_MODELS_TOKEN: z.string().optional(),
  GITHUB_MODELS_BASE_URL: z.string().default("https://models.inference.ai.azure.com"),
  GITHUB_MODELS_MODEL_CHAT: z.string().default("gpt-4o-mini"),
  HF_TOKEN: z.string().optional(),
  HF_BASE_URL: z.string().default("https://router.huggingface.co/v1"),
  HF_MODEL_CHAT: z.string().default("Qwen/Qwen2.5-72B-Instruct"),
  OLLAMA_BASE_URL: z.string().optional(),
  OLLAMA_MODEL_CHAT: z.string().default("qwen2.5-coder:7b"),
  LMSTUDIO_BASE_URL: z.string().optional(),
  LMSTUDIO_MODEL_CHAT: z.string().default("local-model"),
  MCP_ENABLED: z.string().default("true"),
  ZAPIER_MCP_URL: z.string().optional(),
  ZAPIER_MCP_API_KEY: z.string().optional(),
  HITL_DEFAULT_POLICY: z.enum(["AUTO_ALLOW", "PRE_APPROVED_RULE", "ASK_FIRST", "HAND_BACK_TO_USER"]).default("ASK_FIRST"),
  HITL_APPROVAL_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  DREAMER_ENABLED: z.string().default("true"),
  DREAMER_INTERVAL_MINUTES: z.coerce.number().int().positive().default(30),
  BROWSER_MODE: z.enum(["local", "cloud_cdp"]).default("cloud_cdp"),
  BROWSER_CDP_URL: z.string().optional(),
  BROWSER_DENIED_DOMAINS: z.string().default("localhost,127.0.0.1,169.254.169.254"),
  TAILSCALE_ENABLED: z.string().default("true"),
  TAILSCALE_MAGIC_DNS: z.string().optional(),
});

export type AppEnv = z.infer<typeof EnvSchema>;

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (!cachedEnv) {
    cachedEnv = EnvSchema.parse(process.env);
  }
  return cachedEnv;
}

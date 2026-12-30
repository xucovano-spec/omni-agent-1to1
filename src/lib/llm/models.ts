export type ModelCategory = "chat" | "reasoning" | "multimodal" | "fast" | "audio" | "safety" | "routing";

export interface CatalogModel {
  id: string;
  label: string;
  provider: "openrouter" | "gemini" | "cerebras" | "groq";
  category: ModelCategory;
  rank?: number;
  contextTokens?: number;
  context?: string;
  speed?: string;
  badge?: string;
  note?: string;
  selectableForChat?: boolean;
  specializedGroup?: "voice" | "safety" | "routing";
}

/**
 * Ranked 1 → 17 best-to-fast rotation order requested by user.
 * Auto-rotation walks this order on HTTP 429 / 402 / 5xx / timeout.
 */
export const RANKED_ROTATION_MODELS: CatalogModel[] = [
  {
    rank: 1,
    id: "gemini-helium",
    label: "Gemini Helium",
    provider: "gemini",
    category: "reasoning",
    contextTokens: 1_000_000,
    context: "1M ctx",
    badge: "#1 Flagship",
    note: "Top-ranked reasoning & agentic intelligence",
    selectableForChat: true,
  },
  {
    rank: 2,
    id: "z-ai/glm-5.3:free",
    label: "Z.AI GLM-5.3",
    provider: "openrouter",
    category: "reasoning",
    contextTokens: 200_000,
    context: "200K ctx",
    badge: "#2 :free",
    note: "Top free OpenRouter reasoning & tool-calling model",
    selectableForChat: true,
  },
  {
    rank: 3,
    id: "gemini-4-hydrogen",
    label: "Gemini 4 Hydrogen",
    provider: "gemini",
    category: "chat",
    contextTokens: 1_000_000,
    context: "1M ctx",
    badge: "#3 Gen 4",
    note: "Balanced high-capability Gemini 4 daily driver",
    selectableForChat: true,
  },
  {
    rank: 4,
    id: "openai/gpt-oss-120b",
    label: "GPT OSS 120B",
    provider: "groq",
    category: "reasoning",
    contextTokens: 131_072,
    context: "131K ctx",
    speed: "~500 tok/s",
    badge: "#4 Flagship",
    note: "Groq (~500 tok/s) / Cerebras gpt-oss-120b (~3,000 tok/s, 65K ctx, 5 RPM)",
    selectableForChat: true,
  },
  {
    rank: 5,
    id: "gemini-3.8-flash",
    label: "Gemini 3.8 Flash",
    provider: "gemini",
    category: "fast",
    contextTokens: 1_000_000,
    context: "1M ctx",
    badge: "#5 Flash",
    note: "Fast agentic chat & reliable function calling",
    selectableForChat: true,
  },
  {
    rank: 6,
    id: "nvidia/nemotron-3.5-super-vl:free",
    label: "NVIDIA Nemotron 3.5 Super VL",
    provider: "openrouter",
    category: "multimodal",
    contextTokens: 131_072,
    context: "131K ctx",
    badge: "#6 Vision",
    note: "Multimodal vision-language reasoning",
    selectableForChat: true,
  },
  {
    rank: 7,
    id: "qwen/qwen3.8-27b",
    label: "Qwen 3.8 27B",
    provider: "groq",
    category: "multimodal",
    contextTokens: 131_072,
    context: "131K ctx",
    speed: "~450 tok/s",
    badge: "#7 Vision",
    note: "Groq (~450 tok/s, 131K) / Cerebras qwen-3.8-27b (~1,850 tok/s, 64K, 300 RPM)",
    selectableForChat: true,
  },
  {
    rank: 8,
    id: "google/gemma-4-31b:free",
    label: "Google Gemma 4 31B",
    provider: "openrouter",
    category: "reasoning",
    contextTokens: 131_072,
    context: "131K ctx",
    badge: "#8 31B",
    note: "Dense open-weights reasoning model",
    selectableForChat: true,
  },
  {
    rank: 9,
    id: "google/gemma-4-26b-a4b:free",
    label: "Google Gemma 4 26B A4B",
    provider: "openrouter",
    category: "chat",
    contextTokens: 131_072,
    context: "131K ctx",
    badge: "#9 MoE",
    note: "Gemma 4 26B (4B active) mixture-of-experts",
    selectableForChat: true,
  },
  {
    rank: 10,
    id: "gemini-3.6-flash",
    label: "Gemini 3.6 Flash",
    provider: "gemini",
    category: "fast",
    contextTokens: 1_000_000,
    context: "1M ctx",
    badge: "#10 Flash",
    note: "Fast reliable fallback Flash tier",
    selectableForChat: true,
  },
  {
    rank: 11,
    id: "gemini-3-flash-preview",
    label: "Gemini 3 Flash Preview",
    provider: "gemini",
    category: "fast",
    contextTokens: 1_000_000,
    context: "1M ctx",
    badge: "#11 Preview",
    note: "Low-latency Flash preview model",
    selectableForChat: true,
  },
  {
    rank: 12,
    id: "openai/gpt-oss-20b",
    label: "GPT OSS 20B",
    provider: "groq",
    category: "fast",
    contextTokens: 131_072,
    context: "131K ctx",
    speed: "~1,000 tok/s",
    badge: "#12 Fast",
    note: "Fast general-purpose Groq model",
    selectableForChat: true,
  },
  {
    rank: 13,
    id: "gemini-3.5-flash-lite",
    label: "Gemini 3.5 Flash-Lite",
    provider: "gemini",
    category: "fast",
    contextTokens: 500_000,
    context: "500K ctx",
    badge: "#13 Lite",
    note: "Ultra-cheap guardrail & Dreamer checks",
    selectableForChat: true,
  },
  {
    rank: 14,
    id: "gemini-3.1-flash-lite",
    label: "Gemini 3.1 Flash-Lite",
    provider: "gemini",
    category: "fast",
    contextTokens: 500_000,
    context: "500K ctx",
    badge: "#14 Lite",
    note: "High-RPM lightweight classifier",
    selectableForChat: true,
  },
  {
    rank: 15,
    id: "nvidia/nemotron-3.5-lightning:free",
    label: "NVIDIA Nemotron 3.5 Lightning",
    provider: "openrouter",
    category: "fast",
    contextTokens: 131_072,
    context: "131K ctx",
    badge: "#15 :free",
    note: "Ultra-fast low-latency free tier",
    selectableForChat: true,
  },
  {
    rank: 16,
    id: "nvidia/nemotron-3-nano-omni:free",
    label: "NVIDIA Nemotron 3 Nano Omni",
    provider: "openrouter",
    category: "multimodal",
    contextTokens: 65_536,
    context: "65K ctx",
    badge: "#16 Omni",
    note: "Compact omni-modal fallback",
    selectableForChat: true,
  },
  {
    rank: 17,
    id: "liquid/lfm-3-1.7b:free",
    label: "LiquidAI LFM3-1.7B",
    provider: "openrouter",
    category: "fast",
    contextTokens: 32_768,
    context: "32K ctx",
    badge: "#17 Edge",
    note: "Ultra-compact fast Liquid Foundation Model",
    selectableForChat: true,
  },
];

/**
 * Specialized models (Voice/Audio, Safety/Guardrails, Routing)
 */
export const SPECIALIZED_MODELS: CatalogModel[] = [
  {
    id: "gemini-live-1",
    label: "Gemini 4 Live",
    provider: "gemini",
    category: "audio",
    specializedGroup: "voice",
    badge: "Live Audio",
    note: "Realtime duplex voice FEM streaming",
    selectableForChat: false,
  },
  {
    id: "fishaudio/fish-audio",
    label: "Fish Audio",
    provider: "openrouter",
    category: "audio",
    specializedGroup: "voice",
    badge: "TTS",
    note: "Expressive neural text-to-speech synthesis",
    selectableForChat: false,
  },
  {
    id: "whisper-large-v3",
    label: "Whisper Large V3 / Turbo",
    provider: "groq",
    category: "audio",
    specializedGroup: "voice",
    badge: "STT",
    note: "whisper-large-v3 & whisper-large-v3-turbo transcription",
    selectableForChat: false,
  },
  {
    id: "inworld/realtime-stt-tts",
    label: "Inworld Realtime STT/TTS",
    provider: "openrouter",
    category: "audio",
    specializedGroup: "voice",
    badge: "Realtime Voice",
    note: "Low-latency streaming STT & TTS voice pipeline",
    selectableForChat: false,
  },
  {
    id: "canopylabs/orpheus-v1-english",
    label: "Orpheus TTS",
    provider: "groq",
    category: "audio",
    specializedGroup: "voice",
    badge: "TTS EN/AR",
    note: "canopylabs/orpheus-v1-english & canopylabs/orpheus-arabic-saudi",
    selectableForChat: false,
  },
  {
    id: "openai/gpt-oss-safeguard-20b",
    label: "gpt-oss-safeguard-20b",
    provider: "groq",
    category: "safety",
    specializedGroup: "safety",
    badge: "Safety",
    note: "Server-side moderation & HITL risk classifier",
    selectableForChat: false,
  },
  {
    id: "meta-llama/llama-prompt-guard-2-86m",
    label: "Llama Prompt Guard 2 (86M / 22M)",
    provider: "groq",
    category: "safety",
    specializedGroup: "safety",
    badge: "Prompt Guard",
    note: "86M & 22M prompt injection defense classifiers",
    selectableForChat: false,
  },
  {
    id: "langchain/raven-1",
    label: "LangChain raven-1",
    provider: "openrouter",
    category: "routing",
    specializedGroup: "routing",
    badge: "Agent Router",
    note: "Specialized agent orchestration & tool routing",
    selectableForChat: true,
  },
  {
    id: "openrouter/free",
    label: "openrouter/free",
    provider: "openrouter",
    category: "routing",
    specializedGroup: "routing",
    badge: "Auto Free",
    note: "Meta-router automatically picking the best live :free endpoint",
    selectableForChat: true,
  },
];

// Additional Cerebras aliases shown on the Cerebras card
export const CEREBRAS_EXTRA_MODELS: CatalogModel[] = [
  {
    id: "inkling-2-small",
    label: "Inkling 2 Small Preview",
    provider: "cerebras",
    category: "reasoning",
    contextTokens: 65_536,
    context: "64K ctx",
    speed: "~1,500 tok/s",
    badge: "594B / 17B MoE",
    note: "15 RPM / 1M TPD · Available through Jan 13, 2027",
    selectableForChat: true,
  },
  {
    id: "gpt-oss-120b",
    label: "GPT OSS 120B (Cerebras)",
    provider: "cerebras",
    category: "reasoning",
    contextTokens: 65_536,
    context: "65K ctx",
    speed: "~3,000 tok/s",
    badge: "5 RPM",
    note: "5 RPM / 1M TPD · Ultra-high throughput",
    selectableForChat: true,
  },
  {
    id: "qwen-3.8-27b",
    label: "Qwen 3.8 27B (Cerebras)",
    provider: "cerebras",
    category: "chat",
    contextTokens: 65_536,
    context: "64K ctx",
    speed: "~1,850 tok/s",
    badge: "300 RPM",
    note: "300 RPM · No daily token cap until $5 credit expires",
    selectableForChat: true,
  },
];

export const MODEL_CATALOG: CatalogModel[] = [
  ...RANKED_ROTATION_MODELS,
  ...SPECIALIZED_MODELS,
];

export const CEREBRAS_CAVEATS = {
  creditNote:
    "Cerebras no longer offers a permanent no-card free tier; new accounts receive a one-time $5 credit (valid for 30 days) after adding a verified payment method.",
  rateLimits:
    "gpt-oss-120b: 5 RPM / 1M TPD · inkling-2-small: 15 RPM / 1M TPD (through Jan 13, 2027) · qwen-3.8-27b: 300 RPM with no daily token cap until the $5 credit runs out.",
};

export function getModelsForProvider(providerId: string): CatalogModel[] {
  if (providerId === "cerebras") return CEREBRAS_EXTRA_MODELS;
  return MODEL_CATALOG.filter((m) => m.provider === providerId);
}

export function getSelectableChatModels(): CatalogModel[] {
  const ranked = RANKED_ROTATION_MODELS;
  const routingExtras = SPECIALIZED_MODELS.filter((m) => m.selectableForChat);
  return [...ranked, ...routingExtras];
}

export function getNextRankedModel(currentModelId: string): CatalogModel {
  const idx = RANKED_ROTATION_MODELS.findIndex((m) => m.id === currentModelId);
  if (idx === -1) return RANKED_ROTATION_MODELS[0]!;
  return RANKED_ROTATION_MODELS[(idx + 1) % RANKED_ROTATION_MODELS.length]!;
}

export function estimateMessageTokens(text: string): number {
  if (!text) return 0;
  // Practical cross-script estimate (Georgian/English/JSON averages ~3.5 chars/token)
  return Math.max(1, Math.ceil(text.length / 3.5));
}

export function getContextLimitForModel(modelId: string): number {
  const match =
    RANKED_ROTATION_MODELS.find((m) => m.id === modelId) ??
    CEREBRAS_EXTRA_MODELS.find((m) => m.id === modelId);
  return match?.contextTokens ?? 131_072;
}

export type ViewId =
  | "chat"
  | "home"
  | "onboarding"
  | "guardrails"
  | "plugins"
  | "routers"
  | "vault"
  | "browser"
  | "tailscale";

export type RiskTier =
  | "AUTO_ALLOW"
  | "PRE_APPROVED_RULE"
  | "ASK_FIRST"
  | "HAND_BACK_TO_USER";

export type HitlDecision =
  | "PENDING"
  | "APPROVED"
  | "MODIFIED"
  | "DENIED"
  | "EXPIRED";

export type RouterRole = "chat" | "reasoning" | "fast" | "guardrail" | "dreamer";

export interface HitlOption {
  id: string;
  label: string;
  style?: "primary" | "secondary" | "danger";
  decision: "APPROVED" | "MODIFIED" | "DENIED";
}

export interface HitlCardData {
  id: string;
  dotId: string;
  runId: string;
  toolName: string;
  riskTier: RiskTier;
  actionSummary: string;
  details?: string;
  options: HitlOption[];
  decision: HitlDecision;
  selectedOptionId: string | null;
  idempotencyKey: string;
  expiresAt: string;
  decidedAt?: string | null;
}

export interface ReplyQuote {
  messageId: string;
  authorLabel: string;
  excerpt: string;
}

export interface InChatFormField {
  id: string;
  label: string;
  type: "text" | "select" | "number" | "date";
  placeholder?: string;
  options?: string[];
  required?: boolean;
}

export interface InChatFormData {
  id: string;
  title: string;
  description?: string;
  fields: InChatFormField[];
  submitLabel: string;
  submitted?: boolean;
}

export interface MorningBriefCardData {
  dateLabel: string;
  headline: string;
  priorities: Array<{ id: string; title: string; time?: string; source: string; done?: boolean }>;
  metrics: Array<{ label: string; value: string }>;
}

export interface AgentStepTrace {
  id: string;
  tool: string;
  status: "done" | "paused_hitl" | "error";
  summary: string;
  argsPreview?: string;
  durationMs?: number;
}

export interface ChatMessage {
  id: string;
  dotId: string;
  threadId: string | null;
  role: "USER" | "ASSISTANT" | "SYSTEM" | "TOOL" | "HITL_CARD";
  content: string;
  replyTo?: ReplyQuote;
  replyCount?: number;
  hitlCard?: HitlCardData;
  morningBrief?: MorningBriefCardData;
  inChatForm?: InChatFormData;
  agentSteps?: AgentStepTrace[];
  providerUsed?: string;
  modelUsed?: string;
  latencyMs?: number;
  seq: number;
  createdAt: string;
}

export interface ScheduledActivity {
  id: string;
  dotId: string;
  kind: "DREAMER" | "CRON" | "FOLLOW_UP" | "BACKGROUND_TASK" | "PROACTIVE_CHECKIN";
  title: string;
  prompt: string;
  cronExpr: string | null;
  status: string;
  progressLabel: string | null;
  resultSummary: string | null;
  nextRunAt: string | null;
  lastRunAt: string | null;
}

export interface GuardrailInstruction {
  id: string;
  dotId: string;
  naturalLanguageRule: string;
  category: "SPEND" | "EMAIL" | "UPLOAD" | "PURCHASE" | "BROWSER_LOGIN" | "CUSTOM";
  policyAction: RiskTier;
  enabled: boolean;
  priority: number;
}

export interface McpServerRecord {
  id: string;
  name: string;
  slug: string;
  transport: "STREAMABLE_HTTP" | "LEGACY_SSE" | "STDIO_LOCAL";
  endpointUrl: string;
  protocolVersion: string;
  authMode: "NONE" | "BEARER" | "OAUTH2";
  trustLevel: RiskTier;
  cachedTools: Array<{ name: string; description: string }>;
  enabled: boolean;
  connected: boolean;
}

export interface RouterProviderUI {
  id: string;
  label: string;
  baseUrl: string;
  configured: boolean;
  enabled: boolean;
  isLocal: boolean;
  priority: number;
  keyHint?: string | null;
  models: Record<RouterRole, string>;
  lastLatencyMs?: number | null;
  lastStatus?: "healthy" | "degraded" | "offline" | "unconfigured";
  lastError?: string | null;
}

export interface SkillIndexEntry {
  id: string;
  provider: "openai_dots" | "anthropic_claude_duet" | "xai_grok_bot";
  name: string;
  relativePath: string;
  sha256?: string;
  bytes?: number;
  description?: string;
}

export interface DotProfile {
  id: string;
  name: string;
  avatarId: string;
  personaMd: string;
  defaultModel: string;
  sandboxMode: "CLOUD" | "LOCAL_BRIDGE" | "ASK";
  dreamerEnabled: boolean;
  dreamerCron: string;
  status: "IDLE" | "RUNNING" | "PAUSED_HITL" | "ERROR";
  pausedGlobal: boolean;
  phoneHandle: string;
  emailHandle: string;
}

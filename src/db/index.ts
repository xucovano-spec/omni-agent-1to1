import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import type {
  ChatMessage,
  DotProfile,
  GuardrailInstruction,
  HitlDecision,
  HitlOption,
  McpServerRecord,
  RiskTier,
  ScheduledActivity,
} from "@/types/domain";

interface SqliteStatementCompat {
  run: (...params: unknown[]) => { changes: number | bigint };
  get: (...params: unknown[]) => unknown;
  all: (...params: unknown[]) => unknown[];
}

export interface SqliteCompat {
  pragma: (statement: string) => void;
  exec: (sql: string) => void;
  prepare: (sql: string) => SqliteStatementCompat;
}

const DB_FILE_URL = process.env.DATABASE_URL || "file:./data/omni_agent.db";
const DB_PATH = DB_FILE_URL.startsWith("file:")
  ? path.resolve(process.cwd(), DB_FILE_URL.slice(5))
  : path.resolve(process.cwd(), "data", "omni_agent.db");

let dbInstance: SqliteCompat | null = null;

function openSqliteDatabase(dbPath: string): SqliteCompat {
  const req = createRequire(import.meta.url);
  if (process.env.FORCE_NODE_SQLITE !== "1") {
    try {
      const BetterSqlite3 = req("better-sqlite3") as new (p: string) => SqliteCompat;
      return new BetterSqlite3(dbPath);
    } catch {
      // Fallback to Node built-in node:sqlite (works on Termux android/arm64 without native rebuild)
    }
  }

  const nodeSqlite = req("node:sqlite") as {
    DatabaseSync: new (p: string) => {
      exec: (sql: string) => void;
      prepare: (sql: string) => {
        run: (...params: unknown[]) => { changes: number | bigint };
        get: (...params: unknown[]) => unknown;
        all: (...params: unknown[]) => unknown[];
      };
    };
  };
  const nativeDb = new nodeSqlite.DatabaseSync(dbPath);
  return {
    pragma: (statement: string) => {
      nativeDb.exec(`PRAGMA ${statement}`);
    },
    exec: (sql: string) => {
      nativeDb.exec(sql);
    },
    prepare: (sql: string) => {
      const stmt = nativeDb.prepare(sql);
      return {
        run: (...params: unknown[]) => stmt.run(...params),
        get: (...params: unknown[]) => stmt.get(...params),
        all: (...params: unknown[]) => stmt.all(...params),
      };
    },
  };
}

function ensureSchema(db: SqliteCompat): void {
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  db.exec(`
    CREATE TABLE IF NOT EXISTS dots (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      name TEXT NOT NULL,
      avatar_id TEXT NOT NULL,
      persona_md TEXT NOT NULL,
      voice_config_json TEXT NOT NULL DEFAULT '{}',
      default_model TEXT NOT NULL,
      sandbox_mode TEXT NOT NULL DEFAULT 'CLOUD',
      dreamer_enabled INTEGER NOT NULL DEFAULT 1,
      dreamer_cron TEXT NOT NULL DEFAULT '*/30 * * * *',
      status TEXT NOT NULL DEFAULT 'IDLE',
      paused_global INTEGER NOT NULL DEFAULT 0,
      phone_handle TEXT NOT NULL DEFAULT '+1 (555) 019-DOTS',
      email_handle TEXT NOT NULL DEFAULT 'jarvis@omni.local',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reply_threads (
      id TEXT PRIMARY KEY,
      dot_id TEXT NOT NULL,
      root_message_id TEXT NOT NULL,
      title TEXT NOT NULL,
      channel TEXT NOT NULL DEFAULT 'WEB',
      status TEXT NOT NULL DEFAULT 'OPEN',
      unread_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      dot_id TEXT NOT NULL,
      thread_id TEXT,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      parts_json TEXT NOT NULL DEFAULT '{}',
      status TEXT NOT NULL DEFAULT 'DONE',
      activity_id TEXT,
      seq INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_messages_dot_seq ON messages(dot_id, seq);

    CREATE TABLE IF NOT EXISTS hitl_approvals (
      id TEXT PRIMARY KEY,
      dot_id TEXT NOT NULL,
      run_id TEXT NOT NULL,
      message_id TEXT NOT NULL,
      guardrail_id TEXT,
      tool_name TEXT NOT NULL,
      tool_args_json TEXT NOT NULL,
      risk_tier TEXT NOT NULL,
      action_summary TEXT NOT NULL,
      details TEXT NOT NULL DEFAULT '',
      options_json TEXT NOT NULL,
      selected_option_id TEXT,
      decision TEXT NOT NULL DEFAULT 'PENDING',
      checkpoint_json TEXT NOT NULL DEFAULT '{}',
      idempotency_key TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      decided_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS scheduled_activities (
      id TEXT PRIMARY KEY,
      dot_id TEXT NOT NULL,
      kind TEXT NOT NULL,
      title TEXT NOT NULL,
      prompt TEXT NOT NULL,
      cron_expr TEXT,
      timezone TEXT NOT NULL DEFAULT 'UTC',
      next_run_at TEXT,
      last_run_at TEXT,
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      progress_label TEXT,
      result_summary TEXT,
      artifacts_json TEXT NOT NULL DEFAULT '[]',
      bullmq_job_id TEXT
    );

    CREATE TABLE IF NOT EXISTS guardrail_instructions (
      id TEXT PRIMARY KEY,
      dot_id TEXT NOT NULL,
      owner_id TEXT NOT NULL,
      natural_language_rule TEXT NOT NULL,
      compiled_policy_json TEXT NOT NULL,
      category TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1,
      priority INTEGER NOT NULL DEFAULT 100
    );

    CREATE TABLE IF NOT EXISTS dot_memories (
      id TEXT PRIMARY KEY,
      dot_id TEXT NOT NULL,
      owner_id TEXT NOT NULL,
      scope TEXT NOT NULL DEFAULT 'DOT_PRIVATE',
      kind TEXT NOT NULL DEFAULT 'FACT',
      content TEXT NOT NULL,
      source_type TEXT NOT NULL DEFAULT 'CHAT',
      embedding_json TEXT,
      confidence REAL NOT NULL DEFAULT 0.9,
      pinned INTEGER NOT NULL DEFAULT 0,
      superseded_by_id TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS mcp_servers (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      dot_id TEXT NOT NULL,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      transport TEXT NOT NULL DEFAULT 'STREAMABLE_HTTP',
      endpoint_url TEXT NOT NULL,
      protocol_version TEXT NOT NULL DEFAULT '2026-07-28',
      auth_mode TEXT NOT NULL DEFAULT 'OAUTH2',
      cached_tools_json TEXT NOT NULL DEFAULT '[]',
      trust_level TEXT NOT NULL DEFAULT 'ASK_FIRST',
      enabled INTEGER NOT NULL DEFAULT 1,
      connected INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS oauth_connections (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      mcp_server_id TEXT NOT NULL,
      issuer_url TEXT NOT NULL,
      authorization_endpoint TEXT NOT NULL,
      token_endpoint TEXT NOT NULL,
      client_id TEXT NOT NULL,
      resource_uri TEXT NOT NULL,
      scopes TEXT NOT NULL,
      access_token_enc TEXT,
      refresh_token_enc TEXT,
      pkce_state_hash TEXT,
      code_verifier_enc TEXT,
      status TEXT NOT NULL DEFAULT 'PENDING',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS router_settings (
      id TEXT PRIMARY KEY,
      enabled INTEGER,
      priority INTEGER,
      base_url TEXT,
      api_key_enc TEXT,
      models_json TEXT,
      updated_at TEXT NOT NULL
    );
  `);
}

function seedIfEmpty(db: SqliteCompat): void {
  const countRow = db.prepare("SELECT COUNT(*) as c FROM dots").get() as { c: number };
  if (countRow.c > 0) return;

  const now = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  db.prepare(
    `INSERT INTO dots (id, owner_id, name, avatar_id, persona_md, default_model, sandbox_mode, dreamer_enabled, dreamer_cron, status, paused_global, phone_handle, email_handle, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    "dot-primary",
    "owner-local",
    "Jarvis",
    "sky-dot",
    "Unified Omni-Agent combining OpenAI Dots, Claude Duet Morning Briefs, and Grok Bot desktop playbooks.",
    "openrouter/free",
    "CLOUD",
    1,
    "*/30 * * * *",
    "IDLE",
    0,
    "+1 (555) 019-DOTS",
    "jarvis@omni.local",
    now
  );

  const insertMsg = db.prepare(
    `INSERT INTO messages (id, dot_id, thread_id, role, content, parts_json, status, seq, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  insertMsg.run(
    "msg-1",
    "dot-primary",
    null,
    "ASSISTANT",
    "Good morning! I've synthesized your inbox, calendar, and background Dreamer notes across all 112 unified skills.",
    JSON.stringify({
      morningBrief: {
        dateLabel: "TODAY · 8:00 AM BRIEF",
        headline: "3 priority actions ready for review",
        priorities: [
          {
            id: "p-1",
            title: "Reply to Sam with December invoice PDF",
            time: "9:30 AM",
            source: "Gmail · Zapier MCP",
            done: false,
          },
          {
            id: "p-2",
            title: "Verify Tailscale mobile PWA connection",
            time: "11:00 AM",
            source: "Local Node · MagicDNS",
            done: true,
          },
          {
            id: "p-3",
            title: "Dreamer nightly reflection consolidated 4 memories",
            time: "3:00 AM",
            source: "Dreamer Read-Only",
            done: true,
          },
        ],
        metrics: [
          { label: "Skills Indexed", value: "112" },
          { label: "Active Router", value: "Free Failover" },
          { label: "HITL Guard", value: "Fail-Closed" },
        ],
      },
    }),
    "DONE",
    1,
    now
  );

  insertMsg.run(
    "msg-2",
    "dot-primary",
    null,
    "USER",
    "Can you send the December invoice email to Sam and clean up those 3 old PDFs in Downloads?",
    JSON.stringify({}),
    "DONE",
    2,
    now
  );

  const emailApprovalId = "hitl-seed-email";
  const emailOptions: HitlOption[] = [
    { id: "deny", label: "No", style: "secondary", decision: "DENIED" },
    { id: "approve", label: "Approve", style: "primary", decision: "APPROVED" },
  ];

  insertMsg.run(
    "msg-3",
    "dot-primary",
    "thread-invoice",
    "HITL_CARD",
    "Approval required before sending external email via Zapier MCP.",
    JSON.stringify({
      hitlApprovalId: emailApprovalId,
      replyTo: {
        messageId: "msg-2",
        authorLabel: "You",
        excerpt: "send the December invoice email to Sam...",
      },
      replyCount: 2,
    }),
    "DONE",
    3,
    now
  );

  db.prepare(
    `INSERT INTO hitl_approvals (id, dot_id, run_id, message_id, tool_name, tool_args_json, risk_tier, action_summary, details, options_json, decision, idempotency_key, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    emailApprovalId,
    "dot-primary",
    "run-seed-1",
    "msg-3",
    "mcp__zapier__gmail_send_email",
    JSON.stringify({ to: "sam@acme.co", subject: "December Invoice", attachment: "invoice-dec.pdf" }),
    "ASK_FIRST",
    "Send this email? To Sam: December invoice",
    "Recipient: sam@acme.co · Attachment: invoice-dec.pdf (142 KB)",
    JSON.stringify(emailOptions),
    "PENDING",
    "seed-idemp-email-sam-dec-001",
    expiresAt,
    now
  );

  const insertAct = db.prepare(
    `INSERT INTO scheduled_activities (id, dot_id, kind, title, prompt, cron_expr, timezone, next_run_at, last_run_at, status, progress_label, result_summary)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  insertAct.run(
    "act-dreamer",
    "dot-primary",
    "DREAMER",
    "Dreamer Heartbeat (Read-Only)",
    "Analyze last 2 hours of chat and write checkpoint to /agent_notes/dreamer_runs/heartbeat/.",
    "*/30 * * * *",
    "UTC",
    new Date(Date.now() + 25 * 60 * 1000).toISOString(),
    now,
    "ACTIVE",
    "Monitoring silently",
    "Wrote last checkpoint with 0 external mutations."
  );
  insertAct.run(
    "act-brief",
    "dot-primary",
    "PROACTIVE_CHECKIN",
    "Claude Duet Morning Brief",
    "Synthesize calendar, inbox, and action items into an actionable Morning Brief card.",
    "0 8 * * *",
    "UTC",
    new Date(Date.now() + 18 * 60 * 60 * 1000).toISOString(),
    now,
    "ACTIVE",
    "Scheduled 8:00 AM daily",
    "Delivered 3 priority items."
  );
  insertAct.run(
    "act-checkin",
    "dot-primary",
    "FOLLOW_UP",
    "Proactive Check-In",
    "Follow up gently on open action items and pending approvals.",
    "0 14,19 * * *",
    "UTC",
    new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
    now,
    "ACTIVE",
    "2x daily",
    "Waiting for Sam invoice approval."
  );

  const insertRule = db.prepare(
    `INSERT INTO guardrail_instructions (id, dot_id, owner_id, natural_language_rule, compiled_policy_json, category, enabled, priority)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  insertRule.run(
    "gr-1",
    "dot-primary",
    "owner-local",
    "Always ask me before sending any email, Slack DM, or message on my behalf.",
    JSON.stringify({ match: ["email", "gmail", "slack", "send", "message"], action: "ASK_FIRST" }),
    "EMAIL",
    1,
    10
  );
  insertRule.run(
    "gr-2",
    "dot-primary",
    "owner-local",
    "Always ask before spending money, purchasing, or booking flights/restaurants.",
    JSON.stringify({ match: ["buy", "purchase", "pay", "checkout", "book", "spend", "charge"], action: "ASK_FIRST" }),
    "SPEND",
    1,
    20
  );
  insertRule.run(
    "gr-3",
    "dot-primary",
    "owner-local",
    "Never log into banking or payment pages autonomously — hand back browser control to me.",
    JSON.stringify({ match: ["bank", "login", "password", "2fa", "captcha", "stripe"], action: "HAND_BACK_TO_USER" }),
    "BROWSER_LOGIN",
    1,
    5
  );
  insertRule.run(
    "gr-4",
    "dot-primary",
    "owner-local",
    "Allow read-only search, drafting notes, and Dreamer heartbeat checkpoints automatically.",
    JSON.stringify({ match: ["read", "search", "draft", "list", "dreamer"], action: "AUTO_ALLOW" }),
    "CUSTOM",
    1,
    50
  );

  const insertMcp = db.prepare(
    `INSERT INTO mcp_servers (id, owner_id, dot_id, name, slug, transport, endpoint_url, protocol_version, auth_mode, cached_tools_json, trust_level, enabled, connected)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  insertMcp.run(
    "mcp-zapier",
    "owner-local",
    "dot-primary",
    "Zapier MCP (7,000+ Apps)",
    "zapier",
    "STREAMABLE_HTTP",
    "https://mcp.zapier.com/api/mcp/s/connect",
    "2026-07-28",
    "OAUTH2",
    JSON.stringify([
      { name: "gmail_send_email", description: "Send an email via Gmail (HITL guarded)" },
      { name: "google_drive_delete_file", description: "Delete files from Drive (HITL guarded)" },
      { name: "google_calendar_list_events", description: "List upcoming calendar events" },
      { name: "notion_create_page", description: "Create a structured Notion page" },
      { name: "slack_post_message", description: "Post a message to a Slack channel" },
    ]),
    "ASK_FIRST",
    1,
    1
  );
  insertMcp.run(
    "mcp-google-ws",
    "owner-local",
    "dot-primary",
    "Google Workspace Direct",
    "google-workspace",
    "STREAMABLE_HTTP",
    "https://workspace-mcp.example.com/mcp",
    "2026-07-28",
    "OAUTH2",
    JSON.stringify([
      { name: "gmail_search", description: "Search inbox threads" },
      { name: "docs_read", description: "Read Google Docs content" },
      { name: "sheets_append", description: "Append row to spreadsheet" },
    ]),
    "ASK_FIRST",
    1,
    0
  );
  insertMcp.run(
    "mcp-github",
    "owner-local",
    "dot-primary",
    "GitHub & Source Control",
    "github-mcp",
    "STREAMABLE_HTTP",
    "https://api.githubcopilot.com/mcp/",
    "2026-07-28",
    "OAUTH2",
    JSON.stringify([
      { name: "repos_list", description: "List accessible repositories" },
      { name: "pulls_create", description: "Open a pull request (HITL guarded)" },
    ]),
    "ASK_FIRST",
    1,
    1
  );
}

export function getDb(): SqliteCompat {
  if (!dbInstance) {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    dbInstance = openSqliteDatabase(DB_PATH);
    ensureSchema(dbInstance);
    seedIfEmpty(dbInstance);
  }
  return dbInstance;
}

export function getPrimaryDot(): DotProfile {
  const db = getDb();
  const row = db.prepare("SELECT * FROM dots WHERE id = 'dot-primary'").get() as Record<string, unknown>;
  return {
    id: String(row.id),
    name: String(row.name),
    avatarId: String(row.avatar_id),
    personaMd: String(row.persona_md),
    defaultModel: String(row.default_model),
    sandboxMode: String(row.sandbox_mode) as DotProfile["sandboxMode"],
    dreamerEnabled: Boolean(row.dreamer_enabled),
    dreamerCron: String(row.dreamer_cron),
    status: String(row.status) as DotProfile["status"],
    pausedGlobal: Boolean(row.paused_global),
    phoneHandle: String(row.phone_handle),
    emailHandle: String(row.email_handle),
  };
}

export function listMessagesWithHitl(dotId = "dot-primary"): ChatMessage[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM messages WHERE dot_id = ? ORDER BY seq ASC")
    .all(dotId) as Array<Record<string, unknown>>;

  const hitlRows = db
    .prepare("SELECT * FROM hitl_approvals WHERE dot_id = ?")
    .all(dotId) as Array<Record<string, unknown>>;
  const hitlMap = new Map(hitlRows.map((h) => [String(h.id), h]));

  return rows.map((r) => {
    const parts = JSON.parse(String(r.parts_json || "{}")) as Record<string, unknown>;
    const approvalId = typeof parts.hitlApprovalId === "string" ? parts.hitlApprovalId : undefined;
    const hitlRow = approvalId ? hitlMap.get(approvalId) : undefined;

    return {
      id: String(r.id),
      dotId: String(r.dot_id),
      threadId: r.thread_id ? String(r.thread_id) : null,
      role: String(r.role) as ChatMessage["role"],
      content: String(r.content),
      replyTo: parts.replyTo as ChatMessage["replyTo"],
      replyCount: typeof parts.replyCount === "number" ? parts.replyCount : undefined,
      morningBrief: parts.morningBrief as ChatMessage["morningBrief"],
      inChatForm: parts.inChatForm as ChatMessage["inChatForm"],
      agentSteps: parts.agentSteps as ChatMessage["agentSteps"],
      providerUsed: typeof parts.providerUsed === "string" ? parts.providerUsed : undefined,
      modelUsed: typeof parts.modelUsed === "string" ? parts.modelUsed : undefined,
      latencyMs: typeof parts.latencyMs === "number" ? parts.latencyMs : undefined,
      hitlCard: hitlRow
        ? {
            id: String(hitlRow.id),
            dotId: String(hitlRow.dot_id),
            runId: String(hitlRow.run_id),
            toolName: String(hitlRow.tool_name),
            riskTier: String(hitlRow.risk_tier) as RiskTier,
            actionSummary: String(hitlRow.action_summary),
            details: String(hitlRow.details || ""),
            options: JSON.parse(String(hitlRow.options_json)) as HitlOption[],
            decision: String(hitlRow.decision) as HitlDecision,
            selectedOptionId: hitlRow.selected_option_id ? String(hitlRow.selected_option_id) : null,
            idempotencyKey: String(hitlRow.idempotency_key),
            expiresAt: String(hitlRow.expires_at),
            decidedAt: hitlRow.decided_at ? String(hitlRow.decided_at) : null,
          }
        : undefined,
      seq: Number(r.seq),
      createdAt: String(r.created_at),
    };
  });
}

export function getNextMessageSeq(dotId = "dot-primary"): number {
  const db = getDb();
  const row = db
    .prepare("SELECT COALESCE(MAX(seq), 0) as maxSeq FROM messages WHERE dot_id = ?")
    .get(dotId) as { maxSeq: number };
  return row.maxSeq + 1;
}

export function listActivities(dotId = "dot-primary"): ScheduledActivity[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM scheduled_activities WHERE dot_id = ? ORDER BY kind ASC")
    .all(dotId) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    dotId: String(r.dot_id),
    kind: String(r.kind) as ScheduledActivity["kind"],
    title: String(r.title),
    prompt: String(r.prompt),
    cronExpr: r.cron_expr ? String(r.cron_expr) : null,
    status: String(r.status),
    progressLabel: r.progress_label ? String(r.progress_label) : null,
    resultSummary: r.result_summary ? String(r.result_summary) : null,
    nextRunAt: r.next_run_at ? String(r.next_run_at) : null,
    lastRunAt: r.last_run_at ? String(r.last_run_at) : null,
  }));
}

export function listGuardrails(dotId = "dot-primary"): GuardrailInstruction[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM guardrail_instructions WHERE dot_id = ? ORDER BY priority ASC")
    .all(dotId) as Array<Record<string, unknown>>;
  return rows.map((r) => {
    const compiled = JSON.parse(String(r.compiled_policy_json || "{}")) as { action?: RiskTier };
    return {
      id: String(r.id),
      dotId: String(r.dot_id),
      naturalLanguageRule: String(r.natural_language_rule),
      category: String(r.category) as GuardrailInstruction["category"],
      policyAction: compiled.action ?? "ASK_FIRST",
      enabled: Boolean(r.enabled),
      priority: Number(r.priority),
    };
  });
}

export function listMcpServers(dotId = "dot-primary"): McpServerRecord[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM mcp_servers WHERE dot_id = ? ORDER BY name ASC")
    .all(dotId) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    slug: String(r.slug),
    transport: String(r.transport) as McpServerRecord["transport"],
    endpointUrl: String(r.endpoint_url),
    protocolVersion: String(r.protocol_version),
    authMode: String(r.auth_mode) as McpServerRecord["authMode"],
    trustLevel: String(r.trust_level) as RiskTier,
    cachedTools: JSON.parse(String(r.cached_tools_json || "[]")) as McpServerRecord["cachedTools"],
    enabled: Boolean(r.enabled),
    connected: Boolean(r.connected),
  }));
}

export interface StoredRouterSetting {
  id: string;
  enabled: boolean | null;
  priority: number | null;
  baseUrl: string | null;
  apiKeyEnc: string | null;
  models: Record<string, string> | null;
}

export function listStoredRouterSettings(): StoredRouterSetting[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM router_settings").all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    enabled: r.enabled === null || r.enabled === undefined ? null : Boolean(r.enabled),
    priority: r.priority === null || r.priority === undefined ? null : Number(r.priority),
    baseUrl: r.base_url ? String(r.base_url) : null,
    apiKeyEnc: r.api_key_enc ? String(r.api_key_enc) : null,
    models: r.models_json ? (JSON.parse(String(r.models_json)) as Record<string, string>) : null,
  }));
}

export function upsertRouterSetting(input: {
  id: string;
  enabled?: boolean;
  priority?: number;
  baseUrl?: string;
  apiKeyEnc?: string | null;
  models?: Record<string, string>;
}): void {
  const db = getDb();
  const existing = db
    .prepare("SELECT * FROM router_settings WHERE id = ?")
    .get(input.id) as Record<string, unknown> | undefined;

  const enabled =
    input.enabled !== undefined
      ? input.enabled
        ? 1
        : 0
      : existing && existing.enabled !== null
      ? Number(existing.enabled)
      : null;
  const priority =
    input.priority !== undefined
      ? input.priority
      : existing && existing.priority !== null
      ? Number(existing.priority)
      : null;
  const baseUrl =
    input.baseUrl !== undefined
      ? input.baseUrl
      : existing && existing.base_url
      ? String(existing.base_url)
      : null;
  const apiKeyEnc =
    input.apiKeyEnc !== undefined
      ? input.apiKeyEnc
      : existing && existing.api_key_enc
      ? String(existing.api_key_enc)
      : null;
  const mergedModels = input.models
    ? {
        ...(existing?.models_json
          ? (JSON.parse(String(existing.models_json)) as Record<string, string>)
          : {}),
        ...input.models,
      }
    : existing?.models_json
    ? (JSON.parse(String(existing.models_json)) as Record<string, string>)
    : null;

  db.prepare(
    `INSERT INTO router_settings (id, enabled, priority, base_url, api_key_enc, models_json, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       enabled = excluded.enabled,
       priority = excluded.priority,
       base_url = excluded.base_url,
       api_key_enc = excluded.api_key_enc,
       models_json = excluded.models_json,
       updated_at = excluded.updated_at`
  ).run(
    input.id,
    enabled,
    priority,
    baseUrl,
    apiKeyEnc,
    mergedModels ? JSON.stringify(mergedModels) : null,
    new Date().toISOString()
  );
}

export function saveDotMemory(content: string, dotId = "dot-primary", kind = "FACT"): { id: string; content: string } {
  const db = getDb();
  const id = `mem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  db.prepare(
    `INSERT INTO dot_memories (id, dot_id, owner_id, scope, kind, content, source_type, confidence, pinned, created_at)
     VALUES (?, ?, 'owner-local', 'DOT_PRIVATE', ?, ?, 'CHAT', 0.95, 0, ?)`
  ).run(id, dotId, kind, content, new Date().toISOString());
  return { id, content };
}

export function searchDotMemories(query: string, dotId = "dot-primary"): Array<{ id: string; content: string; createdAt: string }> {
  const db = getDb();
  const q = `%${query.trim().toLowerCase()}%`;
  const rows = db
    .prepare(
      `SELECT id, content, created_at FROM dot_memories
       WHERE dot_id = ? AND (LOWER(content) LIKE ? OR ? = '%%')
       ORDER BY created_at DESC LIMIT 10`
    )
    .all(dotId, q, q) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    content: String(r.content),
    createdAt: String(r.created_at),
  }));
}

export function createScheduledActivity(input: {
  dotId?: string;
  title: string;
  prompt: string;
  cronExpr?: string;
  kind?: ScheduledActivity["kind"];
}): ScheduledActivity {
  const db = getDb();
  const dotId = input.dotId ?? "dot-primary";
  const id = `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const kind = input.kind ?? "FOLLOW_UP";
  const cronExpr = input.cronExpr ?? "0 9 * * *";
  db.prepare(
    `INSERT INTO scheduled_activities (id, dot_id, kind, title, prompt, cron_expr, timezone, status, progress_label, result_summary)
     VALUES (?, ?, ?, ?, ?, ?, 'UTC', 'ACTIVE', 'Scheduled by Agent', ?)`
  ).run(id, dotId, kind, input.title, input.prompt, cronExpr, `Created: ${input.title}`);
  return {
    id,
    dotId,
    kind,
    title: input.title,
    prompt: input.prompt,
    cronExpr,
    status: "ACTIVE",
    progressLabel: "Scheduled by Agent",
    resultSummary: `Created: ${input.title}`,
    nextRunAt: null,
    lastRunAt: null,
  };
}


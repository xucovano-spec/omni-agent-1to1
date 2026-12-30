# 03 — Backend, 9-Table DB, Dreamer Loop, Cloud Browser, HITL, MCP OAuth 2.1 & SSE

## 1. მონაცემთა ბაზის 9 ძირითადი ცხრილი
1. **`dots`** — `id`, `owner_id`, `name`, `avatar_id`, `persona_md`, `voice_config_json`, `default_model`, `sandbox_mode (CLOUD|LOCAL_BRIDGE|ASK)`, `dreamer_enabled`, `dreamer_cron`, `status (IDLE|RUNNING|PAUSED_HITL|ERROR)`, `paused_global` (kill switch).
2. **`messages`** — `id`, `dot_id`, `thread_id`, `role (USER|ASSISTANT|SYSTEM|TOOL|HITL_CARD)`, `content`, `parts_json`, `status`, `activity_id`, `seq` (მონოტონური რიგითობა SSE `Last-Event-ID` replay-სთვის).
3. **`reply_threads`** — `id`, `dot_id`, `root_message_id`, `title`, `channel (WEB|VOICE|SLACK)`, `status`, `unread_count`.
4. **`hitl_approvals`** — `id`, `dot_id`, `run_id`, `message_id`, `guardrail_id`, `tool_name`, `tool_args_json`, `risk_tier`, `action_summary`, `options_json`, `selected_option_id`, `decision (PENDING|APPROVED|MODIFIED|DENIED|EXPIRED)`, `checkpoint_json`, `idempotency_key (UNIQUE)`, `expires_at`, `decided_at`.
5. **`scheduled_activities`** — `id`, `dot_id`, `kind (DREAMER|CRON|FOLLOW_UP|BACKGROUND_TASK|PROACTIVE_CHECKIN)`, `title`, `prompt`, `cron_expr`, `timezone`, `next_run_at`, `last_run_at`, `status`, `progress_label`, `result_summary`, `artifacts_json`, `bullmq_job_id`.
6. **`guardrail_instructions`** — `id`, `dot_id`, `owner_id`, `natural_language_rule`, `compiled_policy_json`, `category (SPEND|EMAIL|UPLOAD|PURCHASE|BROWSER_LOGIN|CUSTOM)`, `enabled`, `priority`.
7. **`dot_memories`** — `id`, `dot_id`, `owner_id`, `scope (DOT_PRIVATE|SHARED_USER|SOURCE_FACT)`, `kind`, `content`, `source_type (CHAT|DREAMER|CONNECTED_APP|USER_EXPLICIT)`, `embedding` (`vector(1536)` / `sqlite-vec`), `confidence`, `pinned`, `superseded_by_id`.
8. **`mcp_servers`** — `id`, `owner_id`, `dot_id`, `name`, `slug`, `transport (STREAMABLE_HTTP|LEGACY_SSE|STDIO_LOCAL)`, `endpoint_url`, `protocol_version ('2026-07-28')`, `auth_mode (NONE|BEARER|OAUTH2)`, `cached_tools_json`, `trust_level`, `enabled`.
9. **`oauth_connections`** — `id`, `owner_id`, `mcp_server_id`, `issuer_url`, `authorization_endpoint`, `token_endpoint`, `client_id`, `resource_uri (RFC 8707)`, `scopes`, `access_token_enc`, `refresh_token_enc`, `pkce_state_hash`, `code_verifier_enc`, `status`.

## 2. Dreamer ფონური ციკლი (Read-Only + Checkpointing)
- ცალკე Worker რიგები (`cron-tick`, `dreamer-cycle`, `dot-run`, `hitl-resume`) + DB-first outbox pattern (`jobId = activity.id`).
- Dreamer კითხულობს `openai_dots_reference/dreamer.md`-ს, აანალიზებს ბოლო ~2 საათის ჩატს და წერს მხოლოდ `/agent_notes/dreamer_runs/heartbeat/YYYY-MM-DD/HH-mm-ssZ.md`-ში.
- ~3am ადგილობრივ დროს უშვებს **Nightly Reflection** ციკლს, ახდენს მეხსიერების დედუპლიკაციას (cosine `> 0.90`) და სთავაზობს follow-up-ებს.

## 3. HITL Interceptor (Fail-Closed)
- სარისკო ინსტრუმენტის გამოძახებისას: `idempotency_key = sha256(run_id + step_index + tool_name + canonical_args)` → ერთ ტრანზაქციაში იწერება `hitl_approvals` + `messages(HITL_CARD)` → იგზავნება SSE `hitl.card` → worker თავისუფლდება.
- მომხმარებლის დაჭერაზე (`POST /api/hitl/:id/resolve`) სრულდება ატომური `UPDATE ... WHERE decision='PENDING' AND expires_at > NOW()`, რაც გამორიცხავს double-tap რბოლას, და ეშვება `hitl-resume` ჯობი.

## 4. Custom MCP Client + OAuth 2.1 + SSRF Guard
- Streamable HTTP (`2026-07-28`) + Legacy SSE fallback, DNS/IP SSRF ბლოკირება (`169.254.169.254`, private CIDRs), OAuth 2.1 PKCE (`S256`) + RFC 9728 / 8414 / 7591 / 8707 (`resource` parameter), AES-256-GCM ტოკენის დაშიფვრა.

## 5. Resumable SSE Streaming Protocol (`GET /api/dots/:dotId/stream`)
- ივენთები: `status.shimmer`, `typing.start/stop`, `message.start/delta/done`, `tool.call/result`, `hitl.card`, `hitl.resolved`, `activity.updated`.
- Keepalive `: ping\n\n` ყოველ 15 წამში + `Last-Event-ID` replay Postgres-დან.

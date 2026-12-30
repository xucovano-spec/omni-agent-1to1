# ANTIGRAVITY MASTER PROMPT — Omni-Agent 1:1 (Dots + Claude Duet + Grok Bot · OpenRouter & Free Routers)

## 1. Mission
Build a breathtaking, **1:1 pixel-faithful, silky-smooth animated personal AI agent web + mobile-PWA platform** that merges:
- **OpenAI Dots** (`references/openai_dots/`): 3D soft-clay Dot mascot, iMessage/WhatsApp light UI, HITL approval cards, Dreamer read-only background loop, Voice FEM mode, and 28 skills.
- **Anthropic Claude Duet** (`references/anthropic_claude_duet/`): Morning Brief (`claude-duet-morning-brief.md`), proactive Check-ins (`claude-duet-check-in.md`), threaded workspaces (`claude-duet-thread.md`), rich `ui-cards` / `task-cards` / `calendar-cards` / `drip-cards`, First-Week Day 1–7 onboarding progression, and 30 skills.
- **xAI Grok Bot** (`references/xai_grok_bot/`): Desktop box automation (`box-desktop.md`), `in-chat-forms.md`, `learn-from-demonstration.md`, `routines.md`, `send-on-behalf.md`, 22 site playbooks, and 54 skills.
- **$0/mo Multi-Router Engine** (`templates/llm-router.ts`): Native support for **OpenRouter (`:free` + cheap models)**, **Google AI Studio (Gemini Free)**, **Groq**, **Cerebras**, **Mistral Free**, **GitHub Models**, **Hugging Face Router**, and **Ollama / LM Studio** with automatic rate-limit failover + per-role model routing.
- **Zapier MCP + Custom MCP + Tailscale Mobile Access**: Connect Gmail, Drive, Notion, Calendar via Zapier MCP or any custom MCP server, guarded by HITL approval cards ("Send this email? No / Approve", "Delete 3 old files? No / Approve"), accessible privately from any phone via Tailscale MagicDNS.

## 2. Build Phases (Execute Sequentially, Verify Each Gate)
1. **Phase 1 — Scaffold, Tailwind v4 & 1:1 Motion System:** Next.js `>=16.5.3`, React `>=19.3.1`, TypeScript strict, `ui_design_system/globals_tailwind_v4.css`, `motion_presets.ts`, Zustand store, Zod `.env` validation.
2. **Phase 2 — Universal Free-Router Engine + 123-File Prompt/Skill Loader + 9-Table DB:** Implement `src/lib/llm/router.ts` from `templates/llm-router.ts` with live UI provider management, health pings, and 429 failover. Build progressive-disclosure skill loader indexing all 112 skills from `references/` with SHA-256 cache. Migrate 9 SQLite WAL / Postgres tables.
3. **Phase 3 — Ultra-Polished 1:1 Animated UI/GUI:** Build every screen to match `ui_design_system/live_1to1_reference_app/index.html`:
   - Left 52px Rail + `Chat | Work` Home + Mobile Bottom Bar (Tailscale PWA ready)
   - 3-Step Onboarding (Floating thought bubble + 3D mascot → Orbiting Google/Zapier icons + iOS spring toggles → Cloud Browser `9:00` vs Local Computer)
   - Main Dot Chat (Sticky blur fade behind 3D mascot + live status shimmer, `#F2F2F7`/`#168BFF` bubbles, reply quotes, HITL approval cards, Claude Duet Morning Brief & Task/Calendar UI cards, Grok Bot In-Chat Forms)
   - Right 320px Slide-Over Profile Drawer (`Activity | Customize` sliding pill) + 416px Character Picker Modal (skeleton shimmer → staggered 3D plush reveal)
   - **Free Routers & OpenRouter Studio** (enable/disable providers, pick `:free` models, test latency, drag/reorder failover priority)
   - Settings → Custom Instructions (Guardrails) + Plugins Directory (Zapier MCP + Custom MCP + Dark `#0D0D10` OAuth Consent Modal)
4. **Phase 4 — HITL Guardrails Interceptor, Zapier/Custom MCP Client & Dreamer/Morning-Brief Worker:** Fail-closed 4-tier policy engine, atomic at-most-once execution, MCP v2 Streamable HTTP + OAuth 2.1, Dreamer heartbeat + Claude Duet Morning Brief & Check-in scheduler, resumable SSE stream.
5. **Phase 5 — Cloud Browser (CDP) / Local Bridge, Voice FEM & Tailscale Mobile Mode:** Isolated Playwright/CDP browser + "Take Control" handoff, optional Voice mode, Tailscale private binding & PWA manifest for iPhone/Android texting.
6. **Phase 6 — Full QA & Zero-Placeholder Verification:** Pass every check in `specs/04_PHASED_ROADMAP_AND_QA_CHECKLIST.md` + Free Router failover test (`RTR-01`: simulate 429 on Router #1 → verify seamless <1.5s fallback to Router #2).

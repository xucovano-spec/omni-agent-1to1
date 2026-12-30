# AGENTS.md — Always-On Antigravity Workspace Rules (Omni-Agent 1:1 · Free Routers Edition)

You are building the **1:1 Omni-Agent Personal AI Platform** combining the exact UX/UI & prompt architecture of **ChatGPT Dots**, **Claude Duet**, and **Grok Bot**, running on **OpenRouter and every free OpenAI-compatible LLM router** with automatic failover, **Zapier MCP**, **HITL Guardrails**, and **Tailscale Private Mobile Access**.

## Mandatory Reading Order
1. `ANTIGRAVITY_MASTER_PROMPT.md`
2. `references/UNIFIED_SKILLS_CATALOG.md` + `references/openai_dots/*` + `references/anthropic_claude_duet/*` + `references/xai_grok_bot/*`
3. `templates/llm-router.ts` & `specs/05_OPENROUTER_AND_FREE_ROUTERS_ENGINE.md` & `specs/06_ZAPIER_MCP_AND_TAILSCALE_MOBILE.md`
4. `ui_design_system/globals_tailwind_v4.css`, `motion_presets.ts`, `animations.css`, `tokens.json`, and `ui_design_system/live_1to1_reference_app/index.html`
5. `specs/01_WHAT_WHERE_HOW_WHY_MASTER.md` through `specs/04_PHASED_ROADMAP_AND_QA_CHECKLIST.md`

## Non-Negotiable Rules
- **Provider-Agnostic Free Router Core:** NEVER hardcode `api.openai.com` or require a paid OpenAI key. Every chat, Dreamer, Morning Brief, Check-in, Guardrail Classifier, and Skill call MUST route through `src/lib/llm/router.ts` (copied/extended from `templates/llm-router.ts`) supporting OpenRouter (`:free` + low-cost), Gemini Free, Groq, Cerebras, Mistral Free, GitHub Models, Hugging Face Router, and Ollama/LM Studio local endpoints with automatic 429/5xx failover.
- **1:1 Visual Polish & Silky Spring Motion:** Match `ui_design_system/` hex tokens, Tailwind v4 `@theme`, glassmorphic sticky fade headers, 3D soft-clay plush avatars, iOS spring toggles, skeleton-to-staggered avatar reveal, HITL approval cards, Claude Duet `ui-cards`/`task-cards`/`calendar-cards`/`morning-brief` cards, and Grok Bot `in-chat-forms`.
- **Security Floor & Zero Placeholders:** Pin `next >= 16.5.3`, `react >= 19.3.1`, Tailwind v4, `motion/react` v15. Server-side fail-closed HITL + at-most-once idempotency keys. Zero `TODO`, `FIXME`, `mockData`, or `@ts-ignore` in `src/`.

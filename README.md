# Antigravity Omni-Agent Ultimate Pack (Dots + Claude Duet + Grok Bot · 100% Free Routers)

ეს არის **მაქსიმალური დონის, 100% მზა სამუშაო პაკეტი Google Antigravity IDE-სთვის**, რომელიც აერთიანებს:

1. **123 ორიგინალი სისტემური პრომპტი და სკილი (`references/`)** — 100% verbatim კლონი GitHub-დან (`asgeirtj/system_prompts_leaks`):
   - `references/openai_dots/` — **32 ფაილი** (`available-skills.md`, `dreamer.md`, `tools.md`, `voice.md` + 28 `SKILL.md`)
   - `references/anthropic_claude_duet/` — **34 ფაილი** (`claude-duet.md`, `claude-duet-morning-brief.md`, `claude-duet-check-in.md`, `claude-duet-thread.md` + 30 `SKILL.md`: `ui-cards`, `task-cards`, `calendar-cards`, `drip-cards`, `first-week-day-1..7`, `learn-how-i-write` და სხვა)
   - `references/xai_grok_bot/` — **57 ფაილი** (`grok-bot.md`, `reference/app-ui.md`, `reference/debugging-the-box.md` + 54 სკილი: `box-desktop`, `in-chat-forms`, `learn-from-demonstration`, `routines`, `send-on-behalf`, 22 `site-playbooks-*` და სხვა)
   - `references/UNIFIED_SKILLS_CATALOG.md` & `UNIFIED_SKILLS_INDEX.json` — ყველა **112 სკილის** ერთიანი ინდექსი.

2. **OpenRouter + ყველა უფასო LLM როუტერის ძრავა (`templates/llm-router.ts`, `specs/05_OPENROUTER_AND_FREE_ROUTERS_ENGINE.md`)**:
   - მუშაობს **OpenRouter** (`:free` და იაფი მოდელები), **Google AI Studio / Gemini Free**, **Groq Free**, **Cerebras Free**, **Mistral Free**, **GitHub Models Free**, **Hugging Face Router**, და ლოკალურ **Ollama / LM Studio**-ზე.
   - ჩაშენებულია **ავტომატური 429/Timeout Failover ჯაჭვი** — თუ ერთ უფასო როუტერს ლიმიტი ამოეწურა, სისტემა მყისიერად გადადის შემდეგზე ნულოვანი წყვეტით!

3. **$0/თვეში Self-Hosted არქიტექტურა (`specs/06_ZAPIER_MCP_AND_TAILSCALE_MOBILE.md`)**:
   - ლოკალური აგენტის ძრავა (PC/Mac/Linux) + **Zapier MCP** (Gmail, Drive, Notion, Calendar) + **HITL დადასტურების ბარათები** + **Tailscale Free Private Mesh VPN** ტელეფონიდან ნებისმიერი ადგილიდან დასაკავშირებლად.

4. **უმაღლესი დონის 1:1 ანიმირებული UI/GUI სისტემა (`ui_design_system/`)**:
   - გახსენი `ui_design_system/live_1to1_reference_app/index.html` ბრაუზერში — დამატებულია **Free Routers Studio**, **Tailscale Mobile + Zapier MCP Preview**, **112-Skill Vault** და ყველა 1:1 ანიმირებული ეკრანი!

## როგორ გაუშვა Antigravity IDE-ში
1. ამოაარქივე ZIP და გახსენი საქაღალდე **Antigravity IDE**-ში.
2. დააკოპირე `.env.example` → `.env.local` და ჩაწერე მინიმუმ ერთი უფასო გასაღები (მაგ. `OPENROUTER_API_KEY`, `GEMINI_API_KEY`, `GROQ_API_KEY` ან ჩართე ლოკალური `OLLAMA_BASE_URL`).
3. Antigravity-ს ჩატში ჩასვი:
   > `Read AGENTS.md and ANTIGRAVITY_MASTER_PROMPT.md in full. Inspect references/ (all 123 OpenAI Dots, Claude Duet, and Grok Bot files), ui_design_system/, templates/llm-router.ts, and specs/. Build the complete 1:1 animated Omni-Agent app supporting OpenRouter + all free LLM routers with automatic failover, Zapier MCP, HITL guardrails, and Tailscale mobile access across Phases 1–6.`

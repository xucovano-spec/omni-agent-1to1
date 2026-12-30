# 04 — Phased Build Roadmap, Pinned Dependencies & QA Verification Matrix

## Pinned Dependencies (`package.json` target floor)
- **Runtime:** `next@^16.5.3`, `react@^19.3.1`, `react-dom@^19.3.1`, `motion@^15.0.3`, `lucide-react@^1.96.0`, `zustand@^5.1.1`, `zod@^4.6.7`
- **AI / Voice / MCP:** `openai@^7.82.1`, `@openai/agents-realtime@^0.25.0`, `@modelcontextprotocol/client@^2.1.2` (plus optional `@modelcontextprotocol/sdk@^1.32.3` legacy adapter)
- **DB & Styling & Test:** `drizzle-orm@^0.45.4` (or `prisma@^8.0.1`), `tailwindcss@^4.3.5`, `@tailwindcss/postcss@^4.3.5`, `@playwright/test@^1.66.0`

## Mandatory QA Verification Checklist (Phase 6 Exit Gate)
| ID | შემოწმება | ჩაბარების კრიტერიუმი |
|---|---|---|
| `VIS-01` | 1:1 ვიზუალური შედარება (`1440×900` & `390×844`) | ფერები (`#F2F2F7`, `#168BFF`, `#0D0D0D`, `#0D0D10`), რადიუსები და ტიპოგრაფია 1:1 ემთხვევა `ui_design_system/`-ს |
| `ANI-01` | ანიმაციების სიგლუვე (Drawer, Tabs, HITL, Character Modal) | სტაბილური ~60fps, მხოლოდ `transform`/`opacity`, `CLS < 0.05` |
| `ANI-02` | `prefers-reduced-motion: reduce` | `<MotionConfig reducedMotion="user">` თიშავს სპრინგებს ფუნქციურობის დაკარგვის გარეშე |
| `HITL-01` | სერვერული Guardrail ბლოკირება | დაუდასტურებელი ან ყალბი/ვადაგასული `approval_id` უარყოფილია `403`/`409`-ით |
| `HITL-02` | ატომური At-Most-Once ტესტი | პარალელური ორმაგი დაკლიკება ასრულებს ქმედებას ზუსტად ერთხელ |
| `MCP-01` | Custom MCP სერვერის მიერთება + Zod ვალიდაცია | რეალური ტესტ-სერვერი მუშაობს, reconnect ხდება ავტომატურად |
| `VB-01` | Voice FEM + Cloud Browser „Take Control“ | კლიენტი ვერასდროს იღებს raw `OPENAI_API_KEY`-ს; „Take Control“ მყისიერად აჩერებს აგენტს; `169.254.169.254` დაბლოკილია |
| `HYG-01` | Zero-Placeholder & Build Check | `rg -n "TODO|FIXME|mockData|@ts-ignore" src/` = 0 შედეგი; `tsc --noEmit && npm run lint && npm run build` მწვანეა |

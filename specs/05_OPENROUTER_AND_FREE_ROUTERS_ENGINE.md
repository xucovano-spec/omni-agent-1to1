# 05 — OpenRouter & ყველა უფასო LLM როუტერის არქიტექტურა ($0/თვეში)

## რატომ Multi-Router Failover?
უფასო API როუტერებს აქვთ RPM/RPD ლიმიტები (HTTP `429`). ჩაშენებული `templates/llm-router.ts` უზრუნველყოფს, რომ თუ OpenRouter-ის `:free` მოდელმა დააბრუნა `429`, აგენტი ავტომატურად `< 1` წამში გადადის შემდეგ უფასო როუტერზე (Gemini Free → Groq → Cerebras → Mistral Free → GitHub Models → Hugging Face → Ollama Local) ისე, რომ მომხმარებლის ჩატი და Dreamer/Morning-Brief ციკლი არასდროს გაჩერდეს.

## მხარდაჭერილი როუტერების ცხრილი
| # | როუტერი | Base URL (OpenAI-Compatible) | საუკეთესო გამოყენება | ღირებულება |
|---|---|---|---|---|
| 1 | **OpenRouter** | `https://openrouter.ai/api/v1` | `openrouter/free`, `deepseek/deepseek-r1:free`, `meta-llama/llama-3.3-70b-instruct:free`, ან იაფი DeepSeek | **$0 (`:free`)** ან ~$1–5/თვე |
| 2 | **Google AI Studio (Gemini)** | `https://generativelanguage.googleapis.com/v1beta/openai/` | `gemini-2.5-flash` (დიდი კონტექსტი 123 სკილისთვის + სწრაფი) | **უფასო Free Tier** |
| 3 | **Groq** | `https://api.groq.com/openai/v1` | `llama-3.3-70b-versatile` & `llama-3.1-8b-instant` (HITL Guardrail Classifier `<200ms`) | **უფასო Free Tier** |
| 4 | **Cerebras** | `https://api.cerebras.ai/v1` | `llama-3.3-70b` (2000+ tok/s ულტრა-სწრაფი ჩატი) | **უფასო Free Tier** |
| 5 | **Mistral Free** | `https://api.mistral.ai/v1` | `mistral-small-latest` (კარგი Tool Calling) | **უფასო Free Tier** |
| 6 | **GitHub Models** | `https://models.inference.ai.azure.com` | `gpt-4o-mini` / Llama / Phi (GitHub PAT-ით) | **უფასო Free Tier** |
| 7 | **Hugging Face Router** | `https://router.huggingface.co/v1` | `Qwen/Qwen2.5-72B-Instruct` | **უფასო Free Tier** |
| 8 | **Ollama / LM Studio** | `http://localhost:11434/v1` / `:1234/v1` | 100% ოფლაინ ლოკალური მოდელები (`qwen2.5-coder:7b`) | **$0 სამუდამოდ** |

## როლების მიხედვით როუტინგი (Per-Role Routing)
- `chat`: მთავარი Dot / Duet / Grok Bot დიალოგი (`openrouter/free` → `gemini-2.5-flash` → `groq`)
- `reasoning`: რთული კოდის/დოკუმენტის/სკრიპტის შექმნა (`deepseek-r1:free` → `gemini-2.5-flash`)
- `guardrail`: მყისიერი HITL რისკის შემოწმება (`groq/llama-3.1-8b-instant` `<200ms`)
- `dreamer`: ღამის რეფლექსია, Morning Brief და Check-in (`gemini-2.5-flash` → `openrouter/free`)

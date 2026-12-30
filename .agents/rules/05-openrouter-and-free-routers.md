---
trigger: always_on
description: Enforce OpenRouter + universal free LLM router failover across all agent calls.
---
# Universal Free LLM Router Rules
- Every LLM call (Chat, Dreamer, Morning Brief, Check-in, Guardrail Classifier, Skill Execution) MUST go through `src/lib/llm/router.ts`.
- Never require a paid OpenAI API key to boot or run the app.
- Support OpenRouter (`https://openrouter.ai/api/v1` with `HTTP-Referer` & `X-Title`), Google AI Studio OpenAI-compat (`https://generativelanguage.googleapis.com/v1beta/openai/`), Groq, Cerebras, Mistral, GitHub Models, Hugging Face Router, Ollama, and LM Studio.
- On HTTP `402`, `429`, `500`, `502`, `503`, or timeout, automatically fail over to the next healthy configured free router and record telemetry in the UI status pill.

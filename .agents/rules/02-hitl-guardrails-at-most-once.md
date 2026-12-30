---
trigger: model_decision
description: Apply when implementing tool execution, custom instructions, guardrails, or HITL approval cards.
---
# HITL Guardrails & At-Most-Once Execution Rules
- Parse plain-English Custom Instructions into `compiled_policy_json` + semantic fallback classifier; fail CLOSED to `ASK_FIRST` on classifier error/timeout.
- Generate deterministic `idempotency_key = sha256(run_id + step_index + tool_name + canonical_args)` before any external side effect.
- Never execute a mutating action before persisting `hitl_approvals` and receiving an atomic `UPDATE ... WHERE decision='PENDING' AND expires_at > NOW()`.
- Emit `hitl.resolved` over SSE immediately so all open tabs lock the approval card and disable sibling buttons.

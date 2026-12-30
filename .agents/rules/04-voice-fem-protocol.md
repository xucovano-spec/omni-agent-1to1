---
trigger: model_decision
description: Apply when implementing Voice Mode, realtime audio, or FEM-to-Dot delegation.
---
# Dual-Model Voice FEM Protocol Rules
- Load `openai_dots_reference/voice.md` verbatim into the Voice Child runner.
- Keep raw `OPENAI_API_KEY` strictly on the server; mint short-lived ephemeral session tokens for WebRTC/WebSocket clients.
- Enforce single-persona first-person continuity (never mention internal subagents, FEM, or parent/child handoffs).
- Support `COMPLETE` and `STATUS` framing tags for spoken updates, and route written links/text via `send_text_to_user`.

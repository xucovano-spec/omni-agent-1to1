"use client";

import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  AudioLines,
  CheckCircle2,
  Cpu,
  KeyRound,
  RefreshCw,
  Route,
  Shield,
  Zap,
} from "lucide-react";
import {
  CEREBRAS_CAVEATS,
  getModelsForProvider,
  MODEL_CATALOG,
  RANKED_ROTATION_MODELS,
  SPECIALIZED_MODELS,
} from "@/lib/llm/models";
import { cn } from "@/lib/cn";
import { useDotsStore } from "@/store/useDotsStore";
import { IOSSpringToggle } from "@/components/primitives/IOSSpringToggle";

export function FreeRoutersStudio() {
  const routers = useDotsStore((s) => s.routers);
  const setRouters = useDotsStore((s) => s.setRouters);
  const dot = useDotsStore((s) => s.dot);
  const setDot = useDotsStore((s) => s.setDot);
  const showToast = useDotsStore((s) => s.showToast);

  const [pingingId, setPingingId] = useState<string | null>(null);
  const [keyInputs, setKeyInputs] = useState<Record<string, string>>({});
  const [savingKeyId, setSavingKeyId] = useState<string | null>(null);

  const toggleRouter = async (id: string, enabled: boolean) => {
    const res = await fetch("/api/routers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, enabled }),
    });
    if (res.ok) {
      const data = await res.json();
      setRouters(data.routers);
      showToast(enabled ? `Enabled ${id}` : `Disabled ${id}`);
    }
  };

  const saveApiKey = async (id: string) => {
    const val = (keyInputs[id] ?? "").trim();
    if (!val) return;
    setSavingKeyId(id);
    try {
      const res = await fetch("/api/routers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, apiKey: val, enabled: true }),
      });
      if (res.ok) {
        const data = await res.json();
        setRouters(data.routers);
        setKeyInputs((prev) => ({ ...prev, [id]: "" }));
        showToast(`Saved encrypted API key for ${id}`);
      }
    } finally {
      setSavingKeyId(null);
    }
  };

  const selectModelForProvider = async (providerId: string, modelId: string, label: string) => {
    const res = await fetch("/api/routers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: providerId, models: { chat: modelId } }),
    });
    if (res.ok) {
      const data = await res.json();
      setRouters(data.routers);
      setDot({ defaultModel: modelId });
      await fetch(`/api/dots/${dot.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ defaultModel: modelId }),
      });
      showToast(`Active model → ${label}`);
    }
  };

  const movePriority = async (index: number, dir: -1 | 1) => {
    const target = routers[index];
    const swap = routers[index + dir];
    if (!target || !swap) return;
    await Promise.all([
      fetch("/api/routers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: target.id, priority: swap.priority }),
      }),
      fetch("/api/routers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: swap.id, priority: target.priority }),
      }),
    ]);
    const res = await fetch("/api/routers");
    if (res.ok) {
      const data = await res.json();
      setRouters(data.routers);
      showToast("Updated failover priority");
    }
  };

  const ping = async (id: string) => {
    setPingingId(id);
    try {
      const res = await fetch("/api/routers/ping", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (res.ok) {
        const data = await res.json();
        setRouters(data.routers);
        showToast(
          data.result.ok
            ? `${id} healthy (${data.result.latencyMs}ms)`
            : `${id}: ${data.result.error || data.result.status}`
        );
      }
    } finally {
      setPingingId(null);
    }
  };

  return (
    <section className="flex-1 overflow-y-auto bg-gradient-to-b from-[#f4f8ff] via-[#fafafa] to-[#fafafa] px-4 py-8 sm:px-8 pb-28">
      <div className="mx-auto max-w-[900px] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#0f0f12] flex items-center gap-2">
              <Zap className="h-5 w-5 text-[#168bff]" />
              Free Routers & Model Studio
            </h1>
            <p className="text-xs text-[#636369] mt-1">
              OpenRouter, Gemini 4 / 3.8, Groq, Cerebras & local endpoints with AES-256-GCM encrypted key storage and automatic HTTP 402/429/5xx failover.
            </p>
          </div>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#e9f8ef] border border-[#c6efd5] px-3 py-1.5 text-xs font-semibold text-[#137333]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {MODEL_CATALOG.length} Models Cataloged
          </span>
        </div>

        {/* Ranked 1 → 17 Best-to-Fast Rotation Queue */}
        <div className="omni-card rounded-[24px] p-5 space-y-3 bg-gradient-to-br from-white via-[#fafcff] to-[#f1f6ff]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#0f0f12] flex items-center gap-1.5">
                <Route className="h-4 w-4 text-[#168bff]" />
                Ranked Rotation Order (1 → 17 Best-to-Fast)
              </h2>
              <p className="text-[11px] text-[#636369]">
                Click any ranked model to activate it immediately. Auto-rotation walks down this list on 429 / quota / timeout.
              </p>
            </div>
            <span className="rounded-full bg-[#0d0d0d] px-2.5 py-1 text-[10px] font-semibold text-white">
              Active: {dot.defaultModel}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {RANKED_ROTATION_MODELS.map((m) => {
              const isSelected = dot.defaultModel === m.id;
              return (
                <button
                  key={`${m.rank}-${m.id}`}
                  type="button"
                  onClick={() => void selectModelForProvider(m.provider, m.id, `#${m.rank} ${m.label}`)}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-2xl border px-3 py-2 text-left transition cursor-pointer",
                    isSelected
                      ? "bg-[#0d0d0d] text-white border-[#0d0d0d] shadow-sm"
                      : "bg-white text-[#111111] border-[#e5e5ea] hover:border-[#168bff]"
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-bold font-mono",
                        isSelected ? "bg-white/20 text-white" : "bg-[#f2f2f7] text-[#111111]"
                      )}
                    >
                      {m.rank}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold truncate">{m.label}</div>
                      <div
                        className={cn(
                          "text-[9.5px] font-mono truncate",
                          isSelected ? "text-white/70" : "text-[#8e8e93]"
                        )}
                      >
                        {m.provider} · {m.context}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Router Provider Cards */}
        <div className="space-y-4">
          {routers.map((r, idx) => {
            const catalog = getModelsForProvider(r.id).filter((m) => m.selectableForChat !== false);
            return (
              <div
                key={r.id}
                className="omni-card rounded-[22px] p-4 sm:p-5 space-y-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0d0d0d] text-xs font-bold font-mono text-white">
                      #{idx + 1}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-[#0f0f12]">{r.label}</span>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                            r.configured
                              ? r.lastStatus === "degraded"
                                ? "bg-[#fff5e5] text-[#b25e09]"
                                : "bg-[#e9f8ef] text-[#137333]"
                              : "bg-[#f2f2f7] text-[#6e6e73]"
                          )}
                        >
                          {r.configured ? r.lastStatus : "Needs API key"}
                        </span>
                        {r.keyHint && (
                          <span className="font-mono text-[10px] text-[#8e8e93] bg-[#f5f5f7] px-2 py-0.5 rounded-md">
                            {r.keyHint}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-mono text-[#8e8e93] truncate">{r.baseUrl}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => movePriority(idx, -1)}
                      className="rounded-lg border border-[#e5e5ea] p-1.5 text-[#6e6e73] hover:text-[#111111] disabled:opacity-30 cursor-pointer"
                      aria-label="Move priority up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === routers.length - 1}
                      onClick={() => movePriority(idx, 1)}
                      className="rounded-lg border border-[#e5e5ea] p-1.5 text-[#6e6e73] hover:text-[#111111] disabled:opacity-30 cursor-pointer"
                      aria-label="Move priority down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => ping(r.id)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#e5e5ea] px-3 py-1.5 text-[11px] font-medium text-[#111111] hover:bg-[#f5f5f7] cursor-pointer"
                    >
                      {pingingId === r.id ? (
                        <RefreshCw className="h-3 w-3 animate-spin" />
                      ) : (
                        <Activity className="h-3 w-3" />
                      )}
                      Ping
                    </button>
                    <IOSSpringToggle
                      checked={r.enabled}
                      onChange={(next) => toggleRouter(r.id, next)}
                      color="blue"
                      label={`Toggle ${r.label}`}
                    />
                  </div>
                </div>

                {/* Encrypted API Key Vault Input */}
                {!r.isLocal && (
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <KeyRound className="h-3.5 w-3.5 text-[#8e8e93] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        value={keyInputs[r.id] ?? ""}
                        onChange={(e) => setKeyInputs((prev) => ({ ...prev, [r.id]: e.target.value }))}
                        placeholder={
                          r.configured
                            ? "Replace encrypted API key..."
                            : `Paste ${r.id} API key (AES-256-GCM encrypted)...`
                        }
                        className="w-full rounded-xl border border-[#e5e5ea] bg-[#fafafa] pl-9 pr-3 py-1.5 text-xs font-mono focus:border-[#168bff] focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={!(keyInputs[r.id] ?? "").trim() || savingKeyId === r.id}
                      onClick={() => void saveApiKey(r.id)}
                      className="rounded-xl bg-[#0d0d0d] px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-40 cursor-pointer shrink-0"
                    >
                      {savingKeyId === r.id ? "Saving..." : "Save Key"}
                    </button>
                  </div>
                )}

                {/* Selectable Model Chips for OpenRouter, Gemini, Groq, Cerebras */}
                {catalog.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <div className="text-[11px] font-medium text-[#636369]">
                      Click any model to activate for Chat & Agent loop:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {catalog.map((m) => {
                        const isSelected = r.models.chat === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => void selectModelForProvider(r.id, m.id, m.label)}
                            title={m.note || m.id}
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition cursor-pointer",
                              isSelected
                                ? "bg-[#0d0d0d] text-white border-[#0d0d0d]"
                                : "bg-[#fafafa] text-[#111111] border-[#e5e5ea] hover:border-[#168bff]"
                            )}
                          >
                            <span>{m.label}</span>
                            {m.speed && (
                              <span
                                className={cn(
                                  "text-[10px] font-mono",
                                  isSelected ? "text-white/75" : "text-[#8e8e93]"
                                )}
                              >
                                {m.speed}
                              </span>
                            )}
                            {m.badge && !m.speed && (
                              <span
                                className={cn(
                                  "text-[10px] font-mono",
                                  isSelected ? "text-white/75" : "text-[#168bff]"
                                )}
                              >
                                {m.badge}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Cerebras Free Tier Caveats Banner */}
                {r.id === "cerebras" && (
                  <div className="rounded-2xl bg-[#fff8eb] border border-[#fde6b8] p-3 flex items-start gap-2.5 text-[11px] text-[#92400e]">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#d97706]" />
                    <div className="space-y-1">
                      <div className="font-semibold">Free Tier Caveats & Limits</div>
                      <p>{CEREBRAS_CAVEATS.creditNote}</p>
                      <p className="font-mono text-[10px] opacity-90">{CEREBRAS_CAVEATS.rateLimits}</p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[#f2f2f7] text-[11px]">
                  <div className="rounded-xl bg-[#fafafa] px-2.5 py-1.5">
                    <span className="text-[#8e8e93] block">Chat</span>
                    <span className="font-mono text-[#111111] truncate block">{r.models.chat}</span>
                  </div>
                  <div className="rounded-xl bg-[#fafafa] px-2.5 py-1.5">
                    <span className="text-[#8e8e93] block">Reasoning</span>
                    <span className="font-mono text-[#111111] truncate block">{r.models.reasoning}</span>
                  </div>
                  <div className="rounded-xl bg-[#fafafa] px-2.5 py-1.5">
                    <span className="text-[#8e8e93] block">Guardrail</span>
                    <span className="font-mono text-[#111111] truncate block">{r.models.guardrail}</span>
                  </div>
                  <div className="rounded-xl bg-[#fafafa] px-2.5 py-1.5 flex items-center justify-between">
                    <div>
                      <span className="text-[#8e8e93] block">Latency</span>
                      <span className="font-mono text-[#111111]">
                        {r.lastLatencyMs !== null && r.lastLatencyMs !== undefined ? `${r.lastLatencyMs}ms` : "—"}
                      </span>
                    </div>
                    <Cpu className="h-3.5 w-3.5 text-[#8e8e93]" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Specialized Models: Voice, Safety, Routing */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="omni-card rounded-[22px] p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0f0f12]">
              <AudioLines className="h-4 w-4 text-[#168bff]" />
              Voice, STT & TTS
            </div>
            <div className="space-y-2">
              {SPECIALIZED_MODELS.filter((m) => m.specializedGroup === "voice").map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-2 rounded-xl bg-[#fafafa] px-3 py-2 border border-[#f0f0f3]">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#111111] truncate">{m.label}</div>
                    <div className="text-[10px] font-mono text-[#8e8e93] truncate">{m.provider} · {m.id}</div>
                  </div>
                  <span className="rounded-full bg-[#eff6ff] px-2 py-0.5 text-[10px] font-semibold text-[#168bff] shrink-0">
                    {m.badge}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="omni-card rounded-[22px] p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0f0f12]">
              <Shield className="h-4 w-4 text-[#137333]" />
              Safety & Guard
            </div>
            <div className="space-y-2">
              {SPECIALIZED_MODELS.filter((m) => m.specializedGroup === "safety").map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-2 rounded-xl bg-[#fafafa] px-3 py-2 border border-[#f0f0f3]">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#111111] truncate">{m.label}</div>
                    <div className="text-[10px] font-mono text-[#8e8e93] truncate">{m.provider} · {m.id}</div>
                  </div>
                  <span className="rounded-full bg-[#e9f8ef] px-2 py-0.5 text-[10px] font-semibold text-[#137333] shrink-0">
                    {m.badge}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="omni-card rounded-[22px] p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0f0f12]">
              <Route className="h-4 w-4 text-[#7342e8]" />
              Agent Routing
            </div>
            <div className="space-y-2">
              {SPECIALIZED_MODELS.filter((m) => m.specializedGroup === "routing").map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => void selectModelForProvider(m.provider, m.id, m.label)}
                  className="w-full text-left flex items-center justify-between gap-2 rounded-xl bg-[#fafafa] hover:bg-[#f2f2f7] px-3 py-2 border border-[#f0f0f3] transition cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#111111] truncate">{m.label}</div>
                    <div className="text-[10px] font-mono text-[#8e8e93] truncate">{m.provider} · {m.id}</div>
                  </div>
                  <span className="rounded-full bg-[#f5f0ff] px-2 py-0.5 text-[10px] font-semibold text-[#7342e8] shrink-0">
                    {m.badge}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

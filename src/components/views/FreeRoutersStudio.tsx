"use client";

import { useState } from "react";
import { Activity, ArrowDown, ArrowUp, CheckCircle2, Cpu, RefreshCw, Zap } from "lucide-react";
import { cn } from "@/lib/cn";
import { useDotsStore } from "@/store/useDotsStore";
import { IOSSpringToggle } from "@/components/primitives/IOSSpringToggle";

export function FreeRoutersStudio() {
  const routers = useDotsStore((s) => s.routers);
  const setRouters = useDotsStore((s) => s.setRouters);
  const showToast = useDotsStore((s) => s.showToast);
  const [pingingId, setPingingId] = useState<string | null>(null);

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
    <section className="flex-1 overflow-y-auto bg-[#fafafa] px-4 py-8 sm:px-8 pb-24">
      <div className="mx-auto max-w-[820px] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-[#111111] flex items-center gap-2">
              <Zap className="h-5 w-5 text-[#168bff]" />
              Free Routers & OpenRouter Studio
            </h1>
            <p className="text-xs text-[#6e6e73] mt-0.5">
              Automatic HTTP 402/429/5xx/timeout failover across OpenRouter (:free) and 8 free OpenAI-compatible routers.
            </p>
          </div>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#e9f8ef] px-3 py-1 text-xs font-semibold text-[#137333]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            $0/mo Ready
          </span>
        </div>

        <div className="space-y-3">
          {routers.map((r, idx) => (
            <div
              key={r.id}
              className="rounded-[20px] border border-[#e5e5ea] bg-white p-4 space-y-3 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#f2f2f7] text-xs font-bold font-mono text-[#111111]">
                    #{idx + 1}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-[#111111]">{r.label}</span>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] font-medium",
                          r.lastStatus === "healthy" && r.configured
                            ? "bg-[#e9f8ef] text-[#137333]"
                            : r.lastStatus === "degraded"
                            ? "bg-[#fff5e5] text-[#b25e09]"
                            : "bg-[#f2f2f7] text-[#6e6e73]"
                        )}
                      >
                        {r.configured ? r.lastStatus : "Needs API key in .env"}
                      </span>
                      {r.isLocal && (
                        <span className="rounded-full bg-[#eff6ff] px-2 py-0.5 text-[10px] font-medium text-[#168bff]">
                          Local Offline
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
          ))}
        </div>
      </div>
    </section>
  );
}

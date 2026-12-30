"use client";

import { motion } from "motion/react";
import {
  ArrowRight,
  Bot,
  CalendarClock,
  FolderKanban,
  Globe,
  Layers,
  MessageSquare,
  Plug,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { MODEL_CATALOG } from "@/lib/llm/models";
import { SPRINGS } from "@/lib/motion";
import { cn } from "@/lib/cn";
import { useDotsStore } from "@/store/useDotsStore";
import { DotAvatar3D } from "@/components/primitives/DotAvatar3D";
import type { ViewId } from "@/types/domain";

const SPACE_TILES: Array<{ label: string; sub: string; view: ViewId; icon: typeof FolderKanban; color: string; bg: string }> = [
  { label: "Dot Chat", sub: "Autonomous tool loop", view: "chat", icon: MessageSquare, color: "#168BFF", bg: "#EFF6FF" },
  { label: "Free Routers", sub: `${MODEL_CATALOG.length} models & vault`, view: "routers", icon: Bot, color: "#1EA866", bg: "#E9F8EF" },
  { label: "112 Skills Vault", sub: "Dots + Duet + Grok", view: "vault", icon: Layers, color: "#7342E8", bg: "#F5F0FF" },
  { label: "Plugins & MCP", sub: "Zapier + OAuth 2.1", view: "plugins", icon: Plug, color: "#EA580C", bg: "#FFF4ED" },
  { label: "Guardrails", sub: "Fail-closed HITL", view: "guardrails", icon: ShieldCheck, color: "#C5221F", bg: "#FEECEE" },
  { label: "Cloud Browser", sub: "CDP + Take Control", view: "browser", icon: Globe, color: "#0D9488", bg: "#E6FAF7" },
  { label: "Tailscale PWA", sub: "Private phone link", view: "tailscale", icon: Smartphone, color: "#111111", bg: "#F2F2F7" },
  { label: "Onboarding", sub: "3-step setup flow", view: "onboarding", icon: Sparkles, color: "#D97706", bg: "#FFFBEB" },
];

export function HomeScreen() {
  const homeMode = useDotsStore((s) => s.homeMode);
  const setHomeMode = useDotsStore((s) => s.setHomeMode);
  const dot = useDotsStore((s) => s.dot);
  const setActiveView = useDotsStore((s) => s.setActiveView);
  const activities = useDotsStore((s) => s.activities);

  return (
    <section className="flex-1 overflow-y-auto bg-gradient-to-b from-[#f3f8ff] via-[#fafafa] to-[#fafafa] px-4 py-8 sm:px-8 pb-28">
      <div className="mx-auto max-w-[820px] space-y-6">
        {/* Elevated Hero Greeting Card */}
        <div className="omni-card rounded-[28px] p-6 bg-gradient-to-br from-white via-[#f8fbff] to-[#eef6ff] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div className="flex items-center gap-4">
            <DotAvatar3D avatarId={dot.avatarId} size={60} floating blink />
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-white border border-[#e5e5ea] px-2.5 py-0.5 text-[10px] font-semibold text-[#168bff] mb-1">
                <Sparkles className="h-3 w-3" />
                Autonomous Agent Active
              </span>
              <h1 className="text-2xl font-bold tracking-tight text-[#0f0f12]">Good morning</h1>
              <p className="text-xs text-[#636369]">
                {dot.name} is ready on <code className="font-mono text-[#111111]">{dot.defaultModel}</code>
              </p>
            </div>
          </div>

          <div className="flex flex-col items-start sm:items-end gap-3">
            <div className="relative inline-grid grid-cols-2 rounded-full bg-[#e5e5ea]/80 p-1 w-48">
              {(["chat", "work"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setHomeMode(mode)}
                  className={cn(
                    "relative z-10 rounded-full py-1.5 text-xs font-semibold capitalize transition cursor-pointer",
                    homeMode === mode ? "text-[#111111]" : "text-[#6e6e73]"
                  )}
                >
                  {homeMode === mode && (
                    <motion.span
                      layoutId="home-mode-pill"
                      transition={SPRINGS.snappyPill}
                      className="absolute inset-0 -z-10 rounded-full bg-white shadow-xs"
                    />
                  )}
                  {mode}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setActiveView("chat")}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0d0d0d] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 transition cursor-pointer"
            >
              Open Dot Chat
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Live telemetry metrics strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "Unified Skills", value: "112", tone: "#7342E8" },
            { label: "Cataloged Models", value: String(MODEL_CATALOG.length), tone: "#168BFF" },
            { label: "HITL Guardrails", value: "Fail-Closed", tone: "#137333" },
            { label: "Idle Scaling", value: "Auto 0", tone: "#EA580C" },
          ].map((stat) => (
            <div key={stat.label} className="omni-card rounded-2xl px-4 py-3">
              <div className="text-[11px] text-[#8e8e93]">{stat.label}</div>
              <div className="text-lg font-bold tabular-nums mt-0.5" style={{ color: stat.tone }}>
                {stat.value}
              </div>
            </div>
          ))}
        </div>

        {homeMode === "chat" ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {SPACE_TILES.map((tile) => {
              const Icon = tile.icon;
              return (
                <button
                  key={tile.label}
                  type="button"
                  onClick={() => setActiveView(tile.view)}
                  className="omni-card group flex flex-col items-start gap-3 rounded-[22px] p-4 text-left cursor-pointer"
                >
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-2xl transition group-hover:scale-105"
                    style={{ backgroundColor: tile.bg }}
                  >
                    <Icon className="h-[18px] w-[18px]" style={{ color: tile.color }} />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-[#111111]">{tile.label}</div>
                    <div className="text-[11px] text-[#8e8e93]">{tile.sub}</div>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#6e6e73]">
              <CalendarClock className="h-4 w-4" />
              Active Work Loops & Dreamer Checkpoints
            </div>
            {activities.map((a) => (
              <div
                key={a.id}
                className="omni-card rounded-[20px] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
              >
                <div>
                  <div className="text-sm font-semibold text-[#111111]">{a.title}</div>
                  <p className="text-xs text-[#6e6e73] mt-0.5">{a.resultSummary ?? a.prompt}</p>
                </div>
                <span className="inline-flex w-fit items-center rounded-full bg-[#e9f8ef] px-3 py-1 text-[11px] font-medium text-[#137333]">
                  {a.progressLabel ?? a.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

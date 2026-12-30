"use client";

import { motion } from "motion/react";
import {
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
import { SPRINGS } from "@/lib/motion";
import { cn } from "@/lib/cn";
import { useDotsStore } from "@/store/useDotsStore";
import { DotAvatar3D } from "@/components/primitives/DotAvatar3D";
import type { ViewId } from "@/types/domain";

const SPACE_TILES: Array<{ label: string; sub: string; view: ViewId; icon: typeof FolderKanban; color: string; bg: string }> = [
  { label: "Dot Chat", sub: "1:1 animated stream", view: "chat", icon: MessageSquare, color: "#168BFF", bg: "#EFF6FF" },
  { label: "Free Routers", sub: "OpenRouter + 8 free", view: "routers", icon: Bot, color: "#1EA866", bg: "#E9F8EF" },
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
    <section className="flex-1 overflow-y-auto bg-[#fafafa] px-4 py-8 sm:px-8 pb-24">
      <div className="mx-auto max-w-[780px] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <DotAvatar3D avatarId={dot.avatarId} size={48} floating blink />
            <div>
              <h1 className="text-xl font-bold text-[#111111]">Good morning</h1>
              <p className="text-xs text-[#6e6e73]">What are we tackling with {dot.name} today?</p>
            </div>
          </div>

          <div className="relative inline-grid grid-cols-2 rounded-full bg-[#e5e5ea]/70 p-1 w-48">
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
                  className="group flex flex-col items-start gap-3 rounded-[20px] border border-[#e5e5ea] bg-white p-4 text-left hover:border-[#d1d1d6] hover:shadow-sm transition cursor-pointer"
                >
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-xl transition group-hover:scale-105"
                    style={{ backgroundColor: tile.bg }}
                  >
                    <Icon className="h-4 w-4" style={{ color: tile.color }} />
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
                className="rounded-[20px] border border-[#e5e5ea] bg-white p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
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

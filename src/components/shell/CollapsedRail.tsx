"use client";

import { motion } from "motion/react";
import {
  Bot,
  Compass,
  Globe,
  Home,
  Layers,
  MessageCircle,
  Plug,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { SPRINGS } from "@/lib/motion";
import { cn } from "@/lib/cn";
import { useDotsStore } from "@/store/useDotsStore";
import type { ViewId } from "@/types/domain";
import { DotAvatar3D } from "@/components/primitives/DotAvatar3D";

const NAV_ITEMS: Array<{ id: ViewId; label: string; icon: typeof MessageCircle }> = [
  { id: "chat", label: "Dot Chat", icon: MessageCircle },
  { id: "home", label: "Chat | Work Home", icon: Home },
  { id: "onboarding", label: "3-Step Onboarding", icon: Sparkles },
  { id: "routers", label: "Free Routers Studio", icon: Bot },
  { id: "guardrails", label: "Guardrails & Rules", icon: ShieldCheck },
  { id: "plugins", label: "Plugins & MCP", icon: Plug },
  { id: "vault", label: "112 Skills Vault", icon: Layers },
  { id: "browser", label: "Cloud Browser", icon: Globe },
  { id: "tailscale", label: "Tailscale Mobile", icon: Smartphone },
];

export function CollapsedRail() {
  const activeView = useDotsStore((s) => s.activeView);
  const setActiveView = useDotsStore((s) => s.setActiveView);
  const dot = useDotsStore((s) => s.dot);
  const setCharModalOpen = useDotsStore((s) => s.setCharModalOpen);

  return (
    <>
      {/* Desktop 52px collapsed rail */}
      <aside
        className="hidden sm:flex w-[52px] shrink-0 flex-col items-center justify-between border-r border-[#e5e5ea] bg-[#f9f9fb] py-3 select-none"
        aria-label="Primary navigation"
      >
        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => setCharModalOpen(true)}
            title={`${dot.name} — Change avatar`}
            className="mb-1 rounded-full p-0.5 hover:bg-black/5 transition cursor-pointer"
          >
            <DotAvatar3D avatarId={dot.avatarId} size={30} blink />
          </button>

          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                title={item.label}
                aria-label={item.label}
                className={cn(
                  "relative flex h-9 w-9 items-center justify-center rounded-xl transition cursor-pointer",
                  active ? "text-[#111111]" : "text-[#6e6e73] hover:text-[#111111] hover:bg-black/5"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="rail-active-bg"
                    transition={SPRINGS.snappyPill}
                    className="absolute inset-0 rounded-xl bg-white border border-[#e5e5ea] shadow-xs"
                  />
                )}
                <Icon className="relative z-10 h-[18px] w-[18px]" strokeWidth={active ? 2.1 : 1.75} />
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setActiveView("routers")}
          title="Active Free Router Failover"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#137333] bg-[#e9f8ef] hover:opacity-90 transition cursor-pointer"
        >
          <Compass className="h-4 w-4" />
        </button>
      </aside>

      {/* Mobile bottom navigation bar (Tailscale PWA ready) */}
      <nav
        className="sm:hidden fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-[#e5e5ea] bg-white/95 backdrop-blur-md px-2 py-1.5"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveView(item.id)}
              className={cn(
                "flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1 text-[10px] font-medium",
                active ? "text-[#168bff]" : "text-[#6e6e73]"
              )}
            >
              <Icon className="h-[18px] w-[18px]" />
              <span>{item.label.split(" ")[0]}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}

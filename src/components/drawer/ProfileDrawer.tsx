"use client";

import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, Clock, Mail, Phone, Plug, RefreshCw, Shield, Sparkles, X } from "lucide-react";
import { SPRINGS } from "@/lib/motion";
import { useDotsStore } from "@/store/useDotsStore";
import { DotAvatar3D } from "@/components/primitives/DotAvatar3D";
import { IOSSpringToggle } from "@/components/primitives/IOSSpringToggle";
import { cn } from "@/lib/cn";

export function ProfileDrawer() {
  const open = useDotsStore((s) => s.drawerOpen);
  const setDrawerOpen = useDotsStore((s) => s.setDrawerOpen);
  const tab = useDotsStore((s) => s.drawerTab);
  const setDrawerTab = useDotsStore((s) => s.setDrawerTab);
  const dot = useDotsStore((s) => s.dot);
  const setDot = useDotsStore((s) => s.setDot);
  const setCharModalOpen = useDotsStore((s) => s.setCharModalOpen);
  const activities = useDotsStore((s) => s.activities);
  const setActivities = useDotsStore((s) => s.setActivities);
  const mcpServers = useDotsStore((s) => s.mcpServers);
  const setActiveView = useDotsStore((s) => s.setActiveView);
  const showToast = useDotsStore((s) => s.showToast);

  const handleToggleDreamer = async (next: boolean) => {
    setDot({ dreamerEnabled: next });
    await fetch(`/api/dots/${dot.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dreamerEnabled: next }),
    });
    showToast(next ? "Dreamer read-only loop enabled" : "Dreamer paused");
  };

  const handleRunDreamer = async () => {
    showToast("Running Dreamer read-only checkpoint...");
    const res = await fetch("/api/dreamer/run", { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      setActivities(data.activities);
      showToast(`Saved ${data.result.checkpointPath}`);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          initial={{ x: 320, opacity: 0.7 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 320, opacity: 0.7 }}
          transition={SPRINGS.drawerSlide}
          className="hidden lg:flex w-[320px] shrink-0 flex-col border-l border-black/[0.06] bg-gradient-to-b from-[#fafbff] to-white overflow-y-auto"
          aria-label="Dot profile drawer"
        >
          <div className="flex items-center justify-between px-4 pt-3 pb-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#6e6e73] uppercase tracking-wider">
              <span className="h-1.5 w-1.5 rounded-full bg-[#34c759] anim-live-dot" />
              Profile
            </span>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="rounded-lg p-1 text-[#6e6e73] hover:bg-black/[0.04] hover:text-[#111111] transition cursor-pointer"
              aria-label="Close drawer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-col items-center px-5 pb-4 text-center">
            <button
              type="button"
              onClick={() => setCharModalOpen(true)}
              className="group relative rounded-full p-1 transition hover:scale-105 cursor-pointer"
              title="Customize 3D avatar"
            >
              <DotAvatar3D avatarId={dot.avatarId} size={78} floating blink />
              <span className="absolute -bottom-0.5 right-0 rounded-full bg-[#0d0d0d] px-2.5 py-0.5 text-[10px] font-semibold text-white shadow-sm">
                Edit
              </span>
            </button>
            <h2 className="mt-3 text-base font-bold tracking-tight text-[#0f0f12]">{dot.name}</h2>
            <p className="text-[11px] font-mono text-[#6e6e73] mt-0.5 px-2.5 py-0.5 rounded-full bg-[#f2f3f7]">
              {dot.defaultModel}
            </p>
          </div>

          {/* Segmented pill: Activity | Customize */}
          <div className="px-4 pb-3">
            <div className="relative grid grid-cols-2 rounded-full bg-[#f2f2f7] p-1">
              {(["activity", "customize"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setDrawerTab(t)}
                  className={cn(
                    "relative z-10 rounded-full py-1.5 text-xs font-medium capitalize transition cursor-pointer",
                    tab === t ? "text-[#111111]" : "text-[#6e6e73]"
                  )}
                >
                  {tab === t && (
                    <motion.span
                      layoutId="drawer-tab-pill"
                      transition={SPRINGS.snappyPill}
                      className="absolute inset-0 -z-10 rounded-full bg-white shadow-xs"
                    />
                  )}
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 px-4 pb-5 space-y-4">
            {tab === "activity" ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#111111]">Scheduled & Dreamer</span>
                  <button
                    type="button"
                    onClick={handleRunDreamer}
                    className="inline-flex items-center gap-1 rounded-full border border-[#e5e5ea] px-2.5 py-1 text-[11px] font-medium text-[#111111] hover:bg-[#f5f5f7] cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Run now
                  </button>
                </div>

                {activities.map((act) => (
                  <div key={act.id} className="rounded-[14px] border border-[#e5e5ea] bg-[#fafafa] p-3 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#111111] truncate">{act.title}</span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#e9f8ef] px-2 py-0.5 text-[10px] font-medium text-[#137333] shrink-0">
                        <CheckCircle2 className="h-2.5 w-2.5" />
                        {act.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#6e6e73] leading-relaxed">{act.resultSummary ?? act.prompt}</p>
                    <div className="flex items-center gap-1.5 text-[10px] text-[#8e8e93] pt-0.5">
                      <Clock className="h-3 w-3" />
                      <span>{act.cronExpr ?? "On demand"} · {act.progressLabel}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-[14px] border border-[#e5e5ea] p-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#111111] flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-[#168bff]" />
                      Dreamer Read-Only
                    </div>
                    <p className="text-[11px] text-[#6e6e73]">Every 30m heartbeat checkpoint</p>
                  </div>
                  <IOSSpringToggle
                    checked={dot.dreamerEnabled}
                    onChange={handleToggleDreamer}
                    color="green"
                    label="Toggle Dreamer"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-[#111111] flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Plug className="h-3.5 w-3.5 text-[#6e6e73]" />
                      Integrations
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveView("plugins")}
                      className="text-[11px] font-medium text-[#168bff] hover:underline cursor-pointer"
                    >
                      Manage
                    </button>
                  </div>
                  <div className="rounded-[14px] border border-[#e5e5ea] divide-y divide-[#e5e5ea]">
                    {mcpServers.map((s) => (
                      <div key={s.id} className="flex items-center justify-between px-3 py-2">
                        <span className="text-xs text-[#111111] truncate pr-2">{s.name}</span>
                        <span
                          className={cn(
                            "text-[10px] font-medium px-2 py-0.5 rounded-full shrink-0",
                            s.connected
                              ? "bg-[#e9f8ef] text-[#137333]"
                              : "bg-[#f2f2f7] text-[#6e6e73]"
                          )}
                        >
                          {s.connected ? "Connected" : "Setup"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-[#111111] flex items-center gap-1.5">
                    <Shield className="h-3.5 w-3.5 text-[#6e6e73]" />
                    Contact & Channels
                  </div>
                  <div className="rounded-[14px] border border-[#e5e5ea] p-3 space-y-2 text-xs text-[#6e6e73]">
                    <div className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5" />
                      <span>{dot.phoneHandle}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="h-3.5 w-3.5" />
                      <span>{dot.emailHandle}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

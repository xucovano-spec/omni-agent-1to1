"use client";

import { AnimatePresence, motion } from "motion/react";
import { Calendar, Cloud, Globe, Laptop, Mail, Plug, HardDrive, ArrowLeft } from "lucide-react";
import { SPRINGS } from "@/lib/motion";
import { cn } from "@/lib/cn";
import { useDotsStore } from "@/store/useDotsStore";
import { DotAvatar3D } from "@/components/primitives/DotAvatar3D";
import { IOSSpringToggle } from "@/components/primitives/IOSSpringToggle";

const ORBIT_ICONS = [
  { icon: Mail, color: "#EA4335", angle: 0 },
  { icon: Calendar, color: "#168BFF", angle: 90 },
  { icon: HardDrive, color: "#34C759", angle: 180 },
  { icon: Plug, color: "#FF6B00", angle: 270 },
];

export function OnboardingWizard() {
  const step = useDotsStore((s) => s.onboardingStep);
  const setStep = useDotsStore((s) => s.setOnboardingStep);
  const dot = useDotsStore((s) => s.dot);
  const setDot = useDotsStore((s) => s.setDot);
  const googleApps = useDotsStore((s) => s.googleApps);
  const toggleGoogleApp = useDotsStore((s) => s.toggleGoogleApp);
  const computeMode = useDotsStore((s) => s.computeMode);
  const setComputeMode = useDotsStore((s) => s.setComputeMode);
  const setActiveView = useDotsStore((s) => s.setActiveView);
  const showToast = useDotsStore((s) => s.showToast);

  const finish = async () => {
    setDot({ sandboxMode: computeMode });
    await fetch(`/api/dots/${dot.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sandboxMode: computeMode }),
    });
    setActiveView("chat");
    showToast(`${dot.name} is ready on ${computeMode === "CLOUD" ? "Cloud Browser" : "Local Bridge"}`);
  };

  return (
    <section
      className={cn(
        "flex-1 flex flex-col items-center justify-center p-4 sm:p-8 overflow-y-auto h-full transition-colors duration-500",
        step === 1
          ? "bg-gradient-to-b from-[#0ea5e9] via-[#5cc8ff] to-[#f4fbff]"
          : "bg-[#fafafa]"
      )}
    >
      <div className="w-full max-w-[436px] rounded-[28px] bg-white/95 backdrop-blur-md border border-[#e5e5ea] p-6 sm:p-7 shadow-lg space-y-6">
        {/* Step indicator dots */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((step - 1) as 1 | 2 | 3)}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#6e6e73] hover:bg-[#f2f2f7] disabled:opacity-0 transition cursor-pointer"
            aria-label="Previous step"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-1.5">
            {([1, 2, 3] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStep(s)}
                className={cn(
                  "h-1.5 rounded-full transition-all cursor-pointer",
                  step === s ? "w-6 bg-[#0d0d0d]" : "w-1.5 bg-[#d1d1d6]"
                )}
                aria-label={`Step ${s}`}
              />
            ))}
          </div>
          <div className="w-8" />
        </div>

        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, x: 36 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -36 }}
              transition={SPRINGS.drawerSlide}
              className="flex flex-col items-center text-center space-y-4"
            >
              <div className="relative pt-6 pb-2">
                <div className="anim-thought absolute -top-2 -left-10 rounded-2xl bg-[#168bff] px-3.5 py-2 text-xs font-medium text-white shadow-md whitespace-nowrap">
                  What can I take off your plate?
                </div>
                <DotAvatar3D avatarId={dot.avatarId} size={108} floating blink />
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-[#111111]">Meet your dot</h1>
              <p className="text-sm text-[#6e6e73] leading-relaxed">
                Dots are proactive, always-on assistants that merge OpenAI Dots, Claude Duet briefs, and Grok Bot playbooks — on free routers.
              </p>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="mt-2 w-full rounded-full bg-[#0d0d0d] py-3 text-sm font-semibold text-white hover:opacity-90 transition cursor-pointer"
              >
                Continue
              </button>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, x: 36 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -36 }}
              transition={SPRINGS.drawerSlide}
              className="flex flex-col items-center space-y-5"
            >
              {/* Orbiting Google / Zapier icon ring */}
              <div className="relative flex h-36 w-36 items-center justify-center">
                <div className="anim-orbit-ring absolute inset-0 rounded-full border border-dashed border-[#d1d1d6]">
                  {ORBIT_ICONS.map(({ icon: Icon, color, angle }) => {
                    const rad = (angle * Math.PI) / 180;
                    const x = 68 + Math.cos(rad) * 64;
                    const y = 68 + Math.sin(rad) * 64;
                    return (
                      <div
                        key={angle}
                        className="absolute -translate-x-1/2 -translate-y-1/2"
                        style={{ left: x, top: y }}
                      >
                        <div className="anim-orbit-counter flex h-9 w-9 items-center justify-center rounded-full bg-white border border-[#e5e5ea] shadow-sm">
                          <Icon className="h-4 w-4" style={{ color }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <DotAvatar3D avatarId={dot.avatarId} size={58} floating blink />
              </div>

              <div className="text-center space-y-1">
                <h2 className="text-xl font-bold text-[#111111]">Connect your apps</h2>
                <p className="text-xs text-[#6e6e73]">Every mutating action is guarded by fail-closed HITL cards.</p>
              </div>

              <div className="w-full space-y-2.5">
                {([
                  { key: "gmail", label: "Gmail (Draft & Send guarded)" },
                  { key: "calendar", label: "Google Calendar (Morning Brief)" },
                  { key: "drive", label: "Google Drive (Read-only default)" },
                  { key: "zapier", label: "Zapier MCP (7,000+ apps)" },
                ] as const).map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between rounded-2xl border border-[#e5e5ea] bg-[#fafafa] px-4 py-2.5"
                  >
                    <span className="text-xs font-medium text-[#111111]">{item.label}</span>
                    <IOSSpringToggle
                      checked={googleApps[item.key]}
                      onChange={() => toggleGoogleApp(item.key)}
                      color="green"
                      label={item.label}
                    />
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setStep(3)}
                className="w-full rounded-full bg-[#0d0d0d] py-3 text-sm font-semibold text-white hover:opacity-90 transition cursor-pointer"
              >
                Continue
              </button>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step-3"
              initial={{ opacity: 0, x: 36 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -36 }}
              transition={SPRINGS.drawerSlide}
              className="space-y-5"
            >
              <div className="text-center space-y-1">
                <h2 className="text-xl font-bold text-[#111111]">Where should {dot.name} work?</h2>
                <p className="text-xs text-[#6e6e73]">Choose isolated Cloud Browser or your local desktop bridge.</p>
              </div>

              {/* 9:00 Cloud Browser preview card */}
              <div className="rounded-2xl border border-[#e5e5ea] bg-gradient-to-br from-[#0f172a] to-[#1e293b] p-4 text-white space-y-2">
                <div className="flex items-center justify-between text-[11px] text-white/70">
                  <span className="inline-flex items-center gap-1.5">
                    <Globe className="h-3.5 w-3.5 text-[#56b4ff]" />
                    Cloud Browser · CDP Sandbox
                  </span>
                  <span className="font-mono text-white">9:00 AM</span>
                </div>
                <div className="text-xs font-medium">
                  Ready to run morning checks while your laptop is closed.
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                  <div className="h-full w-2/3 rounded-full bg-[#168bff]" />
                </div>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => setComputeMode("CLOUD")}
                  className={cn(
                    "w-full flex items-center justify-between rounded-2xl border p-3.5 text-left transition cursor-pointer",
                    computeMode === "CLOUD"
                      ? "border-[#168bff] bg-[#eff6ff]"
                      : "border-[#e5e5ea] bg-white hover:bg-[#fafafa]"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <Cloud className="h-5 w-5 text-[#168bff]" />
                    <div>
                      <div className="text-xs font-semibold text-[#111111]">Cloud Browser (Recommended)</div>
                      <div className="text-[11px] text-[#6e6e73]">Isolated Playwright/CDP with Take Control</div>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setComputeMode("LOCAL_BRIDGE")}
                  className={cn(
                    "w-full flex items-center justify-between rounded-2xl border p-3.5 text-left transition cursor-pointer",
                    computeMode === "LOCAL_BRIDGE"
                      ? "border-[#168bff] bg-[#eff6ff]"
                      : "border-[#e5e5ea] bg-white hover:bg-[#fafafa]"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <Laptop className="h-5 w-5 text-[#111111]" />
                    <div>
                      <div className="text-xs font-semibold text-[#111111]">Your local computer</div>
                      <div className="text-[11px] text-[#6e6e73]">Private Tailscale + local bridge</div>
                    </div>
                  </div>
                </button>
              </div>

              <button
                type="button"
                onClick={finish}
                className="w-full rounded-full bg-[#0d0d0d] py-3 text-sm font-semibold text-white hover:opacity-90 transition cursor-pointer"
              >
                Finish Setup
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

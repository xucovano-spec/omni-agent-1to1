"use client";

import { Globe, Hand, Lock, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/cn";
import { useDotsStore } from "@/store/useDotsStore";

export function BrowserBridgeView() {
  const takeControl = useDotsStore((s) => s.browserTakeControl);
  const setTakeControl = useDotsStore((s) => s.setBrowserTakeControl);
  const showToast = useDotsStore((s) => s.showToast);

  return (
    <section className="flex-1 overflow-y-auto bg-[#fafafa] px-4 py-8 sm:px-8 pb-24">
      <div className="mx-auto max-w-[820px] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-[#111111] flex items-center gap-2">
              <Globe className="h-5 w-5 text-[#0d9488]" />
              Cloud Browser (Playwright / CDP) & Local Bridge
            </h1>
            <p className="text-xs text-[#6e6e73] mt-0.5">
              Isolated viewport with instant Take Control handoff and SSRF blocking for RFC1918 & <code className="font-mono">169.254.169.254</code>.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const next = !takeControl;
              setTakeControl(next);
              showToast(next ? "Agent paused — you have direct control" : "Returned browser control to Dot");
            }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer",
              takeControl
                ? "bg-[#e9f8ef] text-[#137333] border border-[#34c759]"
                : "bg-[#0d0d0d] text-white hover:opacity-90"
            )}
          >
            <Hand className="h-3.5 w-3.5" />
            {takeControl ? "Release Control to Dot" : "Take Control"}
          </button>
        </div>

        <div className="rounded-[24px] border border-[#e5e5ea] bg-[#0b0e17] overflow-hidden shadow-md">
          <div className="flex items-center justify-between px-4 py-2.5 bg-[#0f1320] border-b border-[#222b42] text-xs text-[#94a3b8]">
            <div className="flex items-center gap-2">
              <Lock className="h-3.5 w-3.5 text-[#34c759]" />
              <span className="font-mono">cdp://sandbox-browser/session</span>
            </div>
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-[10px] font-semibold",
                takeControl ? "bg-[#fff5e5] text-[#b25e09]" : "bg-[#151b2c] text-[#60a5fa]"
              )}
            >
              {takeControl ? "USER IN CONTROL (AGENT PAUSED)" : "AGENT STANDBY"}
            </span>
          </div>
          <div className="h-72 flex flex-col items-center justify-center p-6 text-center space-y-3 text-[#f8fafc]">
            <ShieldCheck className="h-10 w-10 text-[#34c759]" />
            <div className="text-sm font-semibold">SSRF Guard Active</div>
            <p className="text-xs text-[#94a3b8] max-w-md">
              Internal endpoints (`localhost`, `127.0.0.1`, `169.254.169.254`, private RFC1918 CIDRs) are blocked server-side before navigation. Sensitive login & payment screens trigger `HAND_BACK_TO_USER`.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

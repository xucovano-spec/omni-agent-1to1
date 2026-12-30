"use client";

import { CheckCircle2, Copy, Lock, Smartphone } from "lucide-react";
import { useDotsStore } from "@/store/useDotsStore";

export function TailscaleMobileView() {
  const showToast = useDotsStore((s) => s.showToast);

  const copyCmd = async (cmd: string) => {
    await navigator.clipboard.writeText(cmd);
    showToast("Copied command");
  };

  return (
    <section className="flex-1 overflow-y-auto bg-gradient-to-b from-[#f8faff] to-white px-4 py-8 sm:px-8 pb-24">
      <div className="mx-auto max-w-[740px] space-y-5">
        <div>
          <h1 className="text-xl font-bold text-[#111111] flex items-center gap-2">
            <Smartphone className="h-5 w-5 text-[#168bff]" />
            Tailscale Private Mobile PWA
          </h1>
          <p className="text-xs text-[#6e6e73] mt-0.5">
            Bound to <code className="font-mono">HOST=0.0.0.0</code>, <code className="font-mono">PORT=3000</code> — access your Dot from iPhone/Android over private WireGuard MagicDNS with zero public exposure.
          </p>
        </div>

        <div className="space-y-3">
          {[
            {
              step: "1",
              title: "Install Tailscale on desktop & phone",
              desc: "Sign in with the same personal account on both devices and enable MagicDNS.",
              cmd: null,
            },
            {
              step: "2",
              title: "Expose local Omni-Agent over encrypted HTTPS",
              desc: "Run this single command on your host machine:",
              cmd: "tailscale serve --bg 3000",
            },
            {
              step: "3",
              title: "Install as native PWA on your phone",
              desc: "Open your MagicDNS URL and tap Share → Add to Home Screen.",
              cmd: "https://<your-pc>.<your-tailnet>.ts.net",
            },
          ].map((item) => (
            <div key={item.step} className="rounded-[20px] border border-[#e5e5ea] bg-white p-4 space-y-2 shadow-xs">
              <div className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0d0d0d] text-xs font-bold text-white">
                  {item.step}
                </span>
                <span className="text-sm font-semibold text-[#111111]">{item.title}</span>
              </div>
              <p className="text-xs text-[#6e6e73] pl-8">{item.desc}</p>
              {item.cmd && (
                <div className="ml-8 flex items-center justify-between gap-2 rounded-xl bg-[#0d0d10] px-3 py-2 text-xs font-mono text-white">
                  <span className="truncate">{item.cmd}</span>
                  <button
                    type="button"
                    onClick={() => copyCmd(item.cmd!)}
                    className="rounded-md p-1 hover:bg-white/10 cursor-pointer shrink-0"
                    aria-label="Copy command"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="rounded-[20px] bg-[#e9f8ef] border border-[#c6efd5] p-4 flex items-start gap-3">
          <Lock className="h-4 w-4 text-[#137333] mt-0.5 shrink-0" />
          <div className="text-xs text-[#137333] space-y-0.5">
            <div className="font-semibold flex items-center gap-1.5">
              Zero Public Internet Exposure
              <CheckCircle2 className="h-3.5 w-3.5" />
            </div>
            <p>Only devices authenticated inside your private WireGuard Tailnet can reach this server.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

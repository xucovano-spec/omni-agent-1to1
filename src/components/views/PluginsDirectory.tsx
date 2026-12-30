"use client";

import { Lock, Plug, Plus, Wrench } from "lucide-react";
import { cn } from "@/lib/cn";
import { useDotsStore } from "@/store/useDotsStore";

export function PluginsDirectory() {
  const mcpServers = useDotsStore((s) => s.mcpServers);
  const setAddMcpModalOpen = useDotsStore((s) => s.setAddMcpModalOpen);
  const openOAuthModal = useDotsStore((s) => s.openOAuthModal);

  return (
    <section className="flex-1 overflow-y-auto bg-[#fafafa] px-4 py-8 sm:px-8 pb-24">
      <div className="mx-auto max-w-[820px] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-[#111111] flex items-center gap-2">
              <Plug className="h-5 w-5 text-[#ea580c]" />
              Plugins, Zapier MCP & Custom MCP
            </h1>
            <p className="text-xs text-[#6e6e73] mt-0.5">
              Streamable HTTP (2026-07-28) + Legacy SSE + OAuth 2.1 PKCE (S256) + SSRF Guard.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAddMcpModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0d0d0d] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Custom MCP
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {mcpServers.map((s) => (
            <div
              key={s.id}
              className="rounded-[20px] border border-[#e5e5ea] bg-white p-5 flex flex-col justify-between gap-4 shadow-xs"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-[#111111]">{s.name}</h2>
                    <p className="text-[11px] font-mono text-[#8e8e93] break-all">{s.endpointUrl}</p>
                  </div>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[10px] font-semibold shrink-0",
                      s.connected ? "bg-[#e9f8ef] text-[#137333]" : "bg-[#f2f2f7] text-[#6e6e73]"
                    )}
                  >
                    {s.connected ? "Connected" : "Needs OAuth"}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-mono">
                  <span className="rounded-md bg-[#f2f2f7] px-2 py-0.5 text-[#6e6e73]">{s.transport}</span>
                  <span className="rounded-md bg-[#f2f2f7] px-2 py-0.5 text-[#6e6e73]">{s.authMode}</span>
                  <span className="rounded-md bg-[#fff5e5] px-2 py-0.5 text-[#b25e09]">{s.trustLevel}</span>
                </div>

                {s.cachedTools.length > 0 && (
                  <div className="pt-2 space-y-1">
                    {s.cachedTools.slice(0, 3).map((t) => (
                      <div key={t.name} className="flex items-center gap-1.5 text-[11px] text-[#6e6e73]">
                        <Wrench className="h-3 w-3 shrink-0 text-[#8e8e93]" />
                        <span className="font-mono truncate">{`mcp__${s.slug}__${t.name}`}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => openOAuthModal(s)}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0d0d10] py-2 text-xs font-semibold text-white hover:opacity-90 transition cursor-pointer"
              >
                <Lock className="h-3.5 w-3.5" />
                {s.connected ? "Re-authorize (OAuth 2.1)" : "Connect via Dark OAuth Modal"}
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Plug, X } from "lucide-react";
import { SPRINGS } from "@/lib/motion";
import { useDotsStore } from "@/store/useDotsStore";
import type { RiskTier } from "@/types/domain";

export function AddMcpServerModal() {
  const open = useDotsStore((s) => s.addMcpModalOpen);
  const setOpen = useDotsStore((s) => s.setAddMcpModalOpen);
  const setMcpServers = useDotsStore((s) => s.setMcpServers);
  const showToast = useDotsStore((s) => s.showToast);

  const [name, setName] = useState("");
  const [endpointUrl, setEndpointUrl] = useState("");
  const [transport, setTransport] = useState<"STREAMABLE_HTTP" | "LEGACY_SSE">("STREAMABLE_HTTP");
  const [authMode, setAuthMode] = useState<"OAUTH2" | "BEARER" | "NONE">("OAUTH2");
  const [trustLevel, setTrustLevel] = useState<RiskTier>("ASK_FIRST");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, endpointUrl, transport, authMode, trustLevel }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(typeof data.error === "string" ? data.error : "Invalid MCP server configuration");
        return;
      }
      setMcpServers(data.mcpServers);
      setName("");
      setEndpointUrl("");
      setOpen(false);
      showToast(`Added Custom MCP server "${name}"`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-sm p-4"
          onClick={() => setOpen(false)}
        >
          <motion.form
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={SPRINGS.modalPop}
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmit}
            className="w-full max-w-[480px] rounded-[24px] bg-white border border-[#e5e5ea] p-6 space-y-4"
            style={{ boxShadow: "0 12px 40px rgba(0,0,0,0.14)" }}
            role="dialog"
            aria-label="Add Custom MCP Server"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f2f2f7]">
                  <Plug className="h-4 w-4 text-[#111111]" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#111111]">Add Custom MCP Server</h3>
                  <p className="text-[11px] text-[#6e6e73]">Streamable HTTP 2026-07-28 + SSRF Guard</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 text-[#6e6e73] hover:bg-[#f2f2f7] cursor-pointer"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {error && (
              <div className="rounded-xl bg-[#feecee] px-3 py-2 text-xs text-[#c5221f]">{error}</div>
            )}

            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#6e6e73]">Server Name</span>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Digital Maker AI"
                  className="w-full rounded-xl border border-[#e5e5ea] px-3 py-2 text-xs focus:border-[#168bff] focus:outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#6e6e73]">Endpoint URL</span>
                <input
                  required
                  type="url"
                  value={endpointUrl}
                  onChange={(e) => setEndpointUrl(e.target.value)}
                  placeholder="https://mcp.example.com/v1/mcp"
                  className="w-full rounded-xl border border-[#e5e5ea] px-3 py-2 text-xs font-mono focus:border-[#168bff] focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-3 gap-2">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#6e6e73]">Transport</span>
                  <select
                    value={transport}
                    onChange={(e) => setTransport(e.target.value as "STREAMABLE_HTTP" | "LEGACY_SSE")}
                    className="w-full rounded-xl border border-[#e5e5ea] px-2 py-2 text-xs bg-white"
                  >
                    <option value="STREAMABLE_HTTP">Streamable HTTP</option>
                    <option value="LEGACY_SSE">Legacy SSE</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#6e6e73]">Auth</span>
                  <select
                    value={authMode}
                    onChange={(e) => setAuthMode(e.target.value as "OAUTH2" | "BEARER" | "NONE")}
                    className="w-full rounded-xl border border-[#e5e5ea] px-2 py-2 text-xs bg-white"
                  >
                    <option value="OAUTH2">OAuth 2.1</option>
                    <option value="BEARER">Bearer</option>
                    <option value="NONE">None</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#6e6e73]">HITL Policy</span>
                  <select
                    value={trustLevel}
                    onChange={(e) => setTrustLevel(e.target.value as RiskTier)}
                    className="w-full rounded-xl border border-[#e5e5ea] px-2 py-2 text-xs bg-white"
                  >
                    <option value="ASK_FIRST">Ask First</option>
                    <option value="AUTO_ALLOW">Auto Allow</option>
                    <option value="HAND_BACK_TO_USER">Hand Back</option>
                  </select>
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full bg-[#f2f2f7] px-4 py-2 text-xs font-semibold text-[#111111] hover:bg-[#e5e5ea] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-full bg-[#0d0d0d] px-5 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                {submitting ? "Validating..." : "Connect MCP"}
              </button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

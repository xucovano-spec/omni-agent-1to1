"use client";

import { AnimatePresence, motion } from "motion/react";
import { Check, Lock, ShieldCheck, X } from "lucide-react";
import { SPRINGS } from "@/lib/motion";
import { useDotsStore } from "@/store/useDotsStore";

export function DarkOAuthConsentModal() {
  const open = useDotsStore((s) => s.oauthModalOpen);
  const server = useDotsStore((s) => s.oauthTargetServer);
  const close = useDotsStore((s) => s.closeOAuthModal);
  const showToast = useDotsStore((s) => s.showToast);

  return (
    <AnimatePresence>
      {open && server && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-md p-4"
          onClick={close}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.93, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 8 }}
            transition={SPRINGS.modalPop}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[440px] rounded-[24px] bg-[#0d0d10] border border-[#2c2c32] p-6 text-white space-y-5"
            style={{ boxShadow: "0 20px 60px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.06)" }}
            role="dialog"
            aria-label="OAuth 2.1 Consent"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#18181d] border border-[#2c2c32]">
                  <Lock className="h-5 w-5 text-[#168bff]" />
                </div>
                <div>
                  <h3 className="text-base font-semibold">Authorize {server.name}</h3>
                  <p className="text-xs text-[#9ca3af] font-mono">OAuth 2.1 · PKCE (S256) · RFC 8707</p>
                </div>
              </div>
              <button
                type="button"
                onClick={close}
                className="rounded-lg p-1 text-[#9ca3af] hover:bg-[#18181d] hover:text-white cursor-pointer"
                aria-label="Close OAuth modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#18181d] border border-[#2c2c32] p-4 space-y-2.5 text-xs">
              <div className="text-[#9ca3af]">Requested scopes (encrypted with AES-256-GCM):</div>
              {[
                "Read tool metadata & cached schemas",
                "Invoke tools behind fail-closed HITL approvals",
                "Short-lived token binding to resource URI",
              ].map((item) => (
                <div key={item} className="flex items-center gap-2 text-white">
                  <Check className="h-3.5 w-3.5 text-[#34c759] shrink-0" />
                  <span>{item}</span>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 text-[11px] text-[#9ca3af]">
              <ShieldCheck className="h-4 w-4 text-[#34c759] shrink-0" />
              <span>Tokens never leave the server and are blocked from SSRF internal hosts.</span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={close}
                className="flex-1 rounded-full bg-[#18181d] border border-[#2c2c32] py-2.5 text-xs font-semibold text-white hover:bg-[#232329] transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  close();
                  showToast(`OAuth 2.1 PKCE handshake initiated for ${server.name}`);
                }}
                className="flex-1 rounded-full bg-[#168bff] py-2.5 text-xs font-semibold text-white hover:bg-[#0d7ae6] transition cursor-pointer"
              >
                Authorize Securely
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

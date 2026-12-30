"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CollapsedRail } from "@/components/shell/CollapsedRail";
import { DotWorkspace } from "@/components/workspace/DotWorkspace";
import { ProfileDrawer } from "@/components/drawer/ProfileDrawer";
import { CharacterPickerModal } from "@/components/modals/CharacterPickerModal";
import { DarkOAuthConsentModal } from "@/components/modals/DarkOAuthConsentModal";
import { AddMcpServerModal } from "@/components/modals/AddMcpServerModal";
import { OnboardingWizard } from "@/components/onboarding/OnboardingWizard";
import { HomeScreen } from "@/components/views/HomeScreen";
import { FreeRoutersStudio } from "@/components/views/FreeRoutersStudio";
import { GuardrailsView } from "@/components/views/GuardrailsView";
import { PluginsDirectory } from "@/components/views/PluginsDirectory";
import { SkillsVaultView } from "@/components/views/SkillsVaultView";
import { BrowserBridgeView } from "@/components/views/BrowserBridgeView";
import { TailscaleMobileView } from "@/components/views/TailscaleMobileView";
import { useDotsStore } from "@/store/useDotsStore";
import { SPRINGS } from "@/lib/motion";

export function AppShell() {
  const activeView = useDotsStore((s) => s.activeView);
  const dot = useDotsStore((s) => s.dot);
  const hydrateBootstrap = useDotsStore((s) => s.hydrateBootstrap);
  const setStatusShimmer = useDotsStore((s) => s.setStatusShimmer);
  const updateHitlCard = useDotsStore((s) => s.updateHitlCard);
  const appendMessage = useDotsStore((s) => s.appendMessage);
  const setActivities = useDotsStore((s) => s.setActivities);
  const setDot = useDotsStore((s) => s.setDot);
  const toastMessage = useDotsStore((s) => s.toastMessage);

  useEffect(() => {
    fetch("/api/bootstrap")
      .then((r) => r.json())
      .then((data) => {
        if (data.dot) hydrateBootstrap(data);
      })
      .catch(() => undefined);
  }, [hydrateBootstrap]);

  useEffect(() => {
    const es = new EventSource(`/api/dots/${dot.id}/stream`);
    es.addEventListener("status.shimmer", (e) => {
      const payload = JSON.parse((e as MessageEvent).data) as { label?: string };
      if (payload.label) setStatusShimmer(payload.label);
    });
    es.addEventListener("hitl.resolved", (e) => {
      const payload = JSON.parse((e as MessageEvent).data) as {
        approvalId: string;
        decision: "APPROVED" | "MODIFIED" | "DENIED" | "EXPIRED";
        selectedOptionId: string | null;
        decidedAt?: string;
      };
      updateHitlCard(payload.approvalId, payload.decision, payload.selectedOptionId, payload.decidedAt);
    });
    es.addEventListener("hitl.card", (e) => {
      const payload = JSON.parse((e as MessageEvent).data) as { message?: Parameters<typeof appendMessage>[0] };
      if (payload.message) appendMessage(payload.message);
    });
    es.addEventListener("message.done", (e) => {
      const payload = JSON.parse((e as MessageEvent).data) as { message?: Parameters<typeof appendMessage>[0] };
      if (payload.message) appendMessage(payload.message);
    });
    es.addEventListener("activity.updated", (e) => {
      const payload = JSON.parse((e as MessageEvent).data) as {
        kind?: string;
        activities?: Parameters<typeof setActivities>[0];
        dot?: Parameters<typeof setDot>[0];
      };
      if (payload.activities) setActivities(payload.activities);
      if (payload.dot) setDot(payload.dot);
    });
    return () => es.close();
  }, [dot.id, setStatusShimmer, updateHitlCard, appendMessage, setActivities, setDot]);

  return (
    <div className="flex h-dvh w-screen overflow-hidden bg-white text-[#111111]">
      <CollapsedRail />

      <main className="flex flex-1 min-w-0 h-full overflow-hidden">
        {activeView === "chat" && (
          <>
            <DotWorkspace />
            <ProfileDrawer />
          </>
        )}
        {activeView === "home" && <HomeScreen />}
        {activeView === "onboarding" && <OnboardingWizard />}
        {activeView === "routers" && <FreeRoutersStudio />}
        {activeView === "guardrails" && <GuardrailsView />}
        {activeView === "plugins" && <PluginsDirectory />}
        {activeView === "vault" && <SkillsVaultView />}
        {activeView === "browser" && <BrowserBridgeView />}
        {activeView === "tailscale" && <TailscaleMobileView />}
      </main>

      <CharacterPickerModal />
      <AddMcpServerModal />
      <DarkOAuthConsentModal />

      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={SPRINGS.snappyPill}
            className="fixed bottom-20 sm:bottom-6 left-1/2 -translate-x-1/2 z-[60] rounded-full bg-[#0d0d0d] px-4 py-2 text-xs font-medium text-white shadow-lg whitespace-nowrap"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

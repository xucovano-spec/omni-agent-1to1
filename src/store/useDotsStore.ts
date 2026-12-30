"use client";

import { create } from "zustand";
import type {
  ChatMessage,
  DotProfile,
  GuardrailInstruction,
  McpServerRecord,
  RouterProviderUI,
  ScheduledActivity,
  ViewId,
} from "@/types/domain";

interface DotsStoreState {
  activeView: ViewId;
  homeMode: "chat" | "work";
  drawerOpen: boolean;
  drawerTab: "activity" | "customize";
  charModalOpen: boolean;
  addMcpModalOpen: boolean;
  oauthModalOpen: boolean;
  oauthTargetServer: McpServerRecord | null;
  onboardingStep: 1 | 2 | 3;
  computeMode: "CLOUD" | "LOCAL_BRIDGE";
  googleApps: { gmail: boolean; calendar: boolean; drive: boolean; zapier: boolean };
  statusShimmer: string;
  isSending: boolean;
  toastMessage: string | null;
  activeRouterLabel: string;
  voiceActive: boolean;
  browserTakeControl: boolean;
  autoRotateModels: boolean;
  dot: DotProfile;
  messages: ChatMessage[];
  activities: ScheduledActivity[];
  guardrails: GuardrailInstruction[];
  mcpServers: McpServerRecord[];
  routers: RouterProviderUI[];

  setActiveView: (view: ViewId) => void;
  setHomeMode: (mode: "chat" | "work") => void;
  setDrawerOpen: (open: boolean) => void;
  toggleDrawer: () => void;
  setDrawerTab: (tab: "activity" | "customize") => void;
  setCharModalOpen: (open: boolean) => void;
  setAddMcpModalOpen: (open: boolean) => void;
  openOAuthModal: (server: McpServerRecord) => void;
  closeOAuthModal: () => void;
  setOnboardingStep: (step: 1 | 2 | 3) => void;
  setComputeMode: (mode: "CLOUD" | "LOCAL_BRIDGE") => void;
  toggleGoogleApp: (key: "gmail" | "calendar" | "drive" | "zapier") => void;
  setStatusShimmer: (label: string) => void;
  setIsSending: (sending: boolean) => void;
  setActiveRouterLabel: (label: string) => void;
  setVoiceActive: (active: boolean) => void;
  setBrowserTakeControl: (take: boolean) => void;
  setAutoRotateModels: (enabled: boolean) => void;
  setMessages: (messages: ChatMessage[]) => void;
  showToast: (msg: string) => void;
  setDot: (dot: Partial<DotProfile>) => void;
  hydrateBootstrap: (payload: {
    dot: DotProfile;
    messages: ChatMessage[];
    activities: ScheduledActivity[];
    guardrails: GuardrailInstruction[];
    mcpServers: McpServerRecord[];
    routers: RouterProviderUI[];
  }) => void;
  appendMessage: (msg: ChatMessage) => void;
  replaceMessage: (tempId: string, msg: ChatMessage) => void;
  removeMessage: (id: string) => void;
  updateHitlCard: (
    approvalId: string,
    decision: "APPROVED" | "MODIFIED" | "DENIED" | "EXPIRED",
    selectedOptionId: string | null,
    decidedAt?: string
  ) => void;
  setActivities: (activities: ScheduledActivity[]) => void;
  setGuardrails: (guardrails: GuardrailInstruction[]) => void;
  setMcpServers: (servers: McpServerRecord[]) => void;
  setRouters: (routers: RouterProviderUI[]) => void;
}

const DEFAULT_DOT: DotProfile = {
  id: "dot-primary",
  name: "Jarvis",
  avatarId: "sky-dot",
  personaMd: "Unified Omni-Agent combining ChatGPT Dots, Claude Duet, and Grok Bot.",
  defaultModel: "openrouter/free",
  sandboxMode: "CLOUD",
  dreamerEnabled: true,
  dreamerCron: "*/30 * * * *",
  status: "IDLE",
  pausedGlobal: false,
  phoneHandle: "+1 (555) 019-DOTS",
  emailHandle: "jarvis@omni.local",
};

let toastTimer: ReturnType<typeof setTimeout> | null = null;

export const useDotsStore = create<DotsStoreState>((set) => ({
  activeView: "chat",
  homeMode: "chat",
  drawerOpen: true,
  drawerTab: "customize",
  charModalOpen: false,
  addMcpModalOpen: false,
  oauthModalOpen: false,
  oauthTargetServer: null,
  onboardingStep: 1,
  computeMode: "CLOUD",
  googleApps: { gmail: true, calendar: true, drive: false, zapier: true },
  statusShimmer: "Online · Ready",
  isSending: false,
  toastMessage: null,
  activeRouterLabel: "OpenRouter Free",
  voiceActive: false,
  browserTakeControl: false,
  autoRotateModels: true,
  dot: DEFAULT_DOT,
  messages: [],
  activities: [],
  guardrails: [],
  mcpServers: [],
  routers: [],

  setActiveView: (activeView) => set({ activeView }),
  setHomeMode: (homeMode) => set({ homeMode }),
  setDrawerOpen: (drawerOpen) => set({ drawerOpen }),
  toggleDrawer: () => set((s) => ({ drawerOpen: !s.drawerOpen })),
  setDrawerTab: (drawerTab) => set({ drawerTab }),
  setCharModalOpen: (charModalOpen) => set({ charModalOpen }),
  setAddMcpModalOpen: (addMcpModalOpen) => set({ addMcpModalOpen }),
  openOAuthModal: (server) => set({ oauthModalOpen: true, oauthTargetServer: server }),
  closeOAuthModal: () => set({ oauthModalOpen: false, oauthTargetServer: null }),
  setOnboardingStep: (onboardingStep) => set({ onboardingStep }),
  setComputeMode: (computeMode) => set({ computeMode }),
  toggleGoogleApp: (key) =>
    set((s) => ({ googleApps: { ...s.googleApps, [key]: !s.googleApps[key] } })),
  setStatusShimmer: (statusShimmer) => set({ statusShimmer }),
  setIsSending: (isSending) => set({ isSending }),
  setActiveRouterLabel: (activeRouterLabel) => set({ activeRouterLabel }),
  setVoiceActive: (voiceActive) => set({ voiceActive }),
  setBrowserTakeControl: (browserTakeControl) => set({ browserTakeControl }),
  setAutoRotateModels: (autoRotateModels) => set({ autoRotateModels }),
  setMessages: (messages) => set({ messages }),
  showToast: (toastMessage) => {
    if (toastTimer) clearTimeout(toastTimer);
    set({ toastMessage });
    toastTimer = setTimeout(() => set({ toastMessage: null }), 2800);
  },
  setDot: (partial) => set((s) => ({ dot: { ...s.dot, ...partial } })),
  hydrateBootstrap: (payload) =>
    set({
      dot: payload.dot,
      messages: payload.messages,
      activities: payload.activities,
      guardrails: payload.guardrails,
      mcpServers: payload.mcpServers,
      routers: payload.routers,
      activeRouterLabel:
        payload.routers.find((r) => r.enabled && r.configured)?.label ?? "Offline Local Mode",
    }),
  appendMessage: (msg) =>
    set((s) => {
      if (s.messages.some((m) => m.id === msg.id)) {
        return {
          messages: s.messages.map((m) => (m.id === msg.id ? msg : m)),
        };
      }
      return { messages: [...s.messages, msg] };
    }),
  replaceMessage: (tempId, msg) =>
    set((s) => {
      const hasRealAlready = s.messages.some((m) => m.id === msg.id);
      if (hasRealAlready) {
        return {
          messages: s.messages
            .filter((m) => m.id !== tempId)
            .map((m) => (m.id === msg.id ? msg : m)),
        };
      }
      const hasTemp = s.messages.some((m) => m.id === tempId);
      if (hasTemp) {
        return {
          messages: s.messages.map((m) => (m.id === tempId ? msg : m)),
        };
      }
      return { messages: [...s.messages, msg] };
    }),
  removeMessage: (id) =>
    set((s) => ({
      messages: s.messages.filter((m) => m.id !== id),
    })),
  updateHitlCard: (approvalId, decision, selectedOptionId, decidedAt) =>
    set((s) => ({
      messages: s.messages.map((m) =>
        m.hitlCard && m.hitlCard.id === approvalId
          ? {
              ...m,
              hitlCard: {
                ...m.hitlCard,
                decision,
                selectedOptionId,
                decidedAt: decidedAt ?? new Date().toISOString(),
              },
            }
          : m
      ),
    })),
  setActivities: (activities) => set({ activities }),
  setGuardrails: (guardrails) => set({ guardrails }),
  setMcpServers: (mcpServers) => set({ mcpServers }),
  setRouters: (routers) => set({ routers }),
}));

"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  CornerUpLeft,
  Cpu,
  Lock,
  Mic,
  MicOff,
  Minimize2,
  PanelRight,
  RefreshCw,
  Send,
  ShieldAlert,
  Sparkles,
  Wrench,
  XCircle,
} from "lucide-react";
import {
  estimateMessageTokens,
  getContextLimitForModel,
  getNextRankedModel,
  getSelectableChatModels,
} from "@/lib/llm/models";
import { SPRINGS } from "@/lib/motion";
import { cn } from "@/lib/cn";
import { useDotsStore } from "@/store/useDotsStore";
import { DotAvatar3D } from "@/components/primitives/DotAvatar3D";
import type { AgentStepTrace, ChatMessage, InChatFormData } from "@/types/domain";

const QUICK_PROMPTS = [
  { label: "Search skills", prompt: "Search my 112 unified skills for email and flights" },
  { label: "Run Dreamer", prompt: "Run a Dreamer read-only heartbeat checkpoint now" },
  { label: "Remember preference", prompt: "Remember that I prefer OpenRouter free models first with Groq fallback" },
  { label: "HITL Guardrail demo", prompt: "Send email to Sam with the December invoice" },
];

function AgentStepsTrace({ steps }: { steps: AgentStepTrace[] }) {
  const [expanded, setExpanded] = useState(false);
  if (!steps.length) return null;

  return (
    <div className="mb-1.5 w-full max-w-[90%] sm:max-w-[78%]">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="inline-flex items-center gap-1.5 rounded-full border border-[#e5e5ea] bg-white/90 px-2.5 py-1 text-[11px] font-medium text-[#636369] hover:border-[#d1d1d6] hover:text-[#0f0f12] transition cursor-pointer shadow-2xs"
      >
        <Wrench className="h-3 w-3 text-[#168bff]" />
        <span>
          {steps.length} agent {steps.length === 1 ? "step" : "steps"} executed
        </span>
        <ChevronDown
          className={cn("h-3 w-3 transition-transform duration-200", expanded && "rotate-180")}
        />
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, y: -4, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: -4, height: 0 }}
            transition={SPRINGS.snappyPill}
            className="overflow-hidden"
          >
            <div className="mt-1.5 space-y-1.5 rounded-2xl border border-[#e5e5ea] bg-[#fafafa] p-2.5">
              {steps.map((step) => (
                <div
                  key={step.id}
                  className="flex items-start justify-between gap-2 rounded-xl bg-white px-2.5 py-1.5 border border-[#f0f0f3] text-[11px]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          "h-1.5 w-1.5 rounded-full shrink-0",
                          step.status === "paused_hitl"
                            ? "bg-[#f59e0b]"
                            : step.status === "error"
                            ? "bg-[#ef4444]"
                            : "bg-[#34c759]"
                        )}
                      />
                      <span className="font-mono font-semibold text-[#111111]">{step.tool}</span>
                    </div>
                    <p className="text-[#636369] truncate mt-0.5">{step.summary}</p>
                  </div>
                  {step.durationMs !== undefined && (
                    <span className="font-mono text-[10px] text-[#8e8e93] shrink-0">
                      {step.durationMs}ms
                    </span>
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MorningBriefCard({ msg }: { msg: ChatMessage }) {
  const brief = msg.morningBrief;
  if (!brief) return null;

  return (
    <div className="mt-2.5 omni-card rounded-[20px] p-4 space-y-3 bg-gradient-to-b from-white to-[#fafbff]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold tracking-wider text-[#168bff] uppercase">
          {brief.dateLabel}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#eff6ff] border border-[#dbeafe] px-2.5 py-0.5 text-[10px] font-semibold text-[#168bff]">
          <Sparkles className="h-3 w-3" />
          Claude Duet Brief
        </span>
      </div>
      <div className="text-sm font-semibold text-[#0f0f12]">{brief.headline}</div>
      <div className="space-y-2">
        {brief.priorities.map((item) => (
          <div
            key={item.id}
            className="flex items-start justify-between gap-3 rounded-xl bg-white px-3 py-2.5 border border-[#eeeef2]"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <CheckCircle2
                className={cn(
                  "h-4 w-4 mt-0.5 shrink-0",
                  item.done ? "text-[#34c759]" : "text-[#d1d1d6]"
                )}
              />
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#111111] leading-snug">{item.title}</div>
                <div className="text-[11px] text-[#8e8e93]">{item.source}</div>
              </div>
            </div>
            {item.time && (
              <span className="text-[11px] font-mono text-[#636369] bg-[#f5f5f7] px-2 py-0.5 rounded-full shrink-0">
                {item.time}
              </span>
            )}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#f0f0f3]">
        {brief.metrics.map((m) => (
          <div key={m.label} className="text-center py-1 rounded-xl bg-[#f7f7fa]">
            <div className="text-sm font-semibold tabular-nums text-[#0f0f12]">{m.value}</div>
            <div className="text-[10px] text-[#8e8e93]">{m.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function InChatFormCard({
  form,
  onSubmit,
}: {
  form: InChatFormData;
  onSubmit: (values: Record<string, string>) => void;
}) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(Boolean(form.submitted));

  return (
    <form
      className="mt-2.5 omni-card rounded-[20px] p-4 space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        setSubmitted(true);
        onSubmit(values);
      }}
    >
      <div>
        <div className="text-xs font-semibold text-[#111111]">{form.title}</div>
        {form.description && <p className="text-[11px] text-[#6e6e73] mt-0.5">{form.description}</p>}
      </div>
      <div className="space-y-2.5">
        {form.fields.map((field) => (
          <label key={field.id} className="block space-y-1">
            <span className="text-[11px] font-medium text-[#6e6e73]">{field.label}</span>
            <input
              type={field.type === "select" ? "text" : field.type}
              placeholder={field.placeholder}
              required={field.required}
              disabled={submitted}
              value={values[field.id] ?? ""}
              onChange={(e) => setValues((prev) => ({ ...prev, [field.id]: e.target.value }))}
              className="w-full rounded-xl border border-[#e5e5ea] bg-[#fafafa] px-3 py-1.5 text-xs text-[#111111] focus:border-[#168bff] focus:outline-none disabled:opacity-60"
            />
          </label>
        ))}
      </div>
      <button
        type="submit"
        disabled={submitted}
        className="w-full rounded-full bg-[#0d0d0d] py-2 text-xs font-semibold text-white hover:opacity-90 transition disabled:opacity-50 cursor-pointer"
      >
        {submitted ? "Submitted ✓" : form.submitLabel}
      </button>
    </form>
  );
}

export function DotWorkspace() {
  const dot = useDotsStore((s) => s.dot);
  const setDot = useDotsStore((s) => s.setDot);
  const messages = useDotsStore((s) => s.messages);
  const statusShimmer = useDotsStore((s) => s.statusShimmer);
  const isSending = useDotsStore((s) => s.isSending);
  const setIsSending = useDotsStore((s) => s.setIsSending);
  const appendMessage = useDotsStore((s) => s.appendMessage);
  const updateHitlCard = useDotsStore((s) => s.updateHitlCard);
  const setStatusShimmer = useDotsStore((s) => s.setStatusShimmer);
  const toggleDrawer = useDotsStore((s) => s.toggleDrawer);
  const setCharModalOpen = useDotsStore((s) => s.setCharModalOpen);
  const voiceActive = useDotsStore((s) => s.voiceActive);
  const setVoiceActive = useDotsStore((s) => s.setVoiceActive);
  const setActiveView = useDotsStore((s) => s.setActiveView);
  const showToast = useDotsStore((s) => s.showToast);

  const [input, setInput] = useState("");
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [compacting, setCompacting] = useState(false);
  const setMessages = useDotsStore((s) => s.setMessages);
  const autoRotateModels = useDotsStore((s) => s.autoRotateModels);
  const setAutoRotateModels = useDotsStore((s) => s.setAutoRotateModels);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const selectableModels = getSelectableChatModels();
  const activeCatalogModel =
    selectableModels.find((m) => m.id === dot.defaultModel) ?? selectableModels[0]!;

  const usedTokens = messages.reduce(
    (sum, m) => sum + estimateMessageTokens(m.content) + (m.agentSteps?.length ?? 0) * 18,
    0
  );
  const maxContextTokens = getContextLimitForModel(activeCatalogModel.id);
  const fillPercent = Math.min(100, Math.max(1, (usedTokens / maxContextTokens) * 100));

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, isSending]);

  const handleSelectModel = async (providerId: string, modelId: string, label: string) => {
    setDot({ defaultModel: modelId });
    setPickerOpen(false);
    await fetch(`/api/dots/${dot.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ defaultModel: modelId }),
    });
    await fetch("/api/routers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: providerId, models: { chat: modelId } }),
    });
    showToast(`Switched agent model → ${label}`);
  };

  const handleRotateNext = async () => {
    const next = getNextRankedModel(activeCatalogModel.id);
    await handleSelectModel(next.provider, next.id, `#${next.rank} ${next.label}`);
  };

  const handleCompact = async () => {
    if (compacting) return;
    setCompacting(true);
    try {
      const res = await fetch("/api/chat/compact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dotId: dot.id, keepRecent: 2 }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.compacted) {
          setMessages(data.messages);
          showToast(`Compacted ${data.removedCount} msgs · Freed ${data.savedTokens} tokens`);
        } else {
          showToast(data.message || "Context is already compact");
        }
      }
    } finally {
      setCompacting(false);
    }
  };

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isSending) return;
    setInput("");
    setIsSending(true);
    setStatusShimmer(`Agent thinking (${activeCatalogModel.label})...`);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dotId: dot.id,
          content: trimmed,
          preferredProviderId: activeCatalogModel.provider,
          preferredModel: activeCatalogModel.id,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        appendMessage(data.userMessage);
        appendMessage(data.assistantMessage);
        if (data.assistantMessage.hitlCard) {
          setStatusShimmer("Waiting for your approval");
        } else {
          setStatusShimmer("Online · Ready");
        }
      } else {
        showToast("Failed to send message");
        setStatusShimmer("Online · Ready");
      }
    } finally {
      setIsSending(false);
    }
  };

  const handleResolveHitl = async (
    approvalId: string,
    decision: "APPROVED" | "MODIFIED" | "DENIED",
    optionId: string
  ) => {
    setResolvingId(approvalId);
    try {
      const res = await fetch(`/api/hitl/${approvalId}/resolve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, selectedOptionId: optionId, dotId: dot.id }),
      });
      if (res.ok) {
        const data = await res.json();
        updateHitlCard(approvalId, decision, optionId, data.decidedAt);
        showToast(decision === "DENIED" ? "Action declined & locked" : "Approved & locked (at-most-once)");
        if (optionId === "take_control") {
          setActiveView("browser");
        }
      } else {
        const err = await res.json().catch(() => ({ error: "Already resolved" }));
        showToast(err.error || "Approval already locked");
      }
    } finally {
      setResolvingId(null);
    }
  };

  const handleVoiceToggle = async () => {
    if (!voiceActive) {
      const res = await fetch("/api/voice/session", { method: "POST" });
      if (res.ok) {
        setVoiceActive(true);
        setStatusShimmer("Voice FEM active · Barge-in <180ms");
        showToast("Dual-model Voice FEM session ready");
      }
    } else {
      setVoiceActive(false);
      setStatusShimmer("Online · Ready");
    }
  };

  return (
    <section className="relative flex flex-1 flex-col bg-gradient-to-b from-[#f8fbff] via-white to-white min-w-0 h-full overflow-hidden">
      {/* Ambient sky radial glow behind the Dot header */}
      <div className="pointer-events-none absolute top-[-60px] left-1/2 -translate-x-1/2 h-[220px] w-[480px] rounded-full bg-[radial-gradient(circle,rgba(22,139,255,0.12)_0%,rgba(255,255,255,0)_72%)] anim-aura" />

      {/* Sticky top blur fade header (118px) */}
      <header className="pointer-events-none sticky top-0 z-20 flex h-[118px] w-full flex-col items-center justify-start pt-3 bg-gradient-to-b from-white/95 via-white/85 to-transparent backdrop-blur-[2px]">
        <div className="pointer-events-auto flex w-full max-w-[720px] items-center justify-between px-4">
          <button
            type="button"
            onClick={() => setActiveView("routers")}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#e5e5ea] bg-white/90 px-2.5 py-1 text-[11px] font-medium text-[#636369] hover:text-[#111111] hover:border-[#d1d1d6] transition cursor-pointer shadow-2xs"
            title="Open Free Routers Studio"
          >
            <Cpu className="h-3 w-3 text-[#168bff]" />
            <span className="max-w-[110px] truncate">{activeCatalogModel.label}</span>
          </button>
          <div className="sm:hidden w-9" />

          <button
            type="button"
            onClick={() => setCharModalOpen(true)}
            className="flex flex-col items-center gap-0.5 cursor-pointer group"
            title="Click to customize your dot"
          >
            <DotAvatar3D avatarId={dot.avatarId} size={48} floating blink />
            <span className="text-[13px] font-semibold text-[#0f0f12] leading-tight group-hover:underline">
              {dot.name}
            </span>
            <span className="text-[11px] font-medium status-shimmer">{statusShimmer}</span>
          </button>

          <button
            type="button"
            onClick={toggleDrawer}
            title="Toggle Profile Drawer"
            aria-label="Toggle Profile Drawer"
            className="hidden lg:flex h-9 w-9 items-center justify-center rounded-xl border border-[#e5e5ea] bg-white/90 text-[#6e6e73] hover:text-[#111111] hover:bg-[#f5f5f7] transition cursor-pointer shadow-2xs"
          >
            <PanelRight className="h-[18px] w-[18px]" />
          </button>
          <div className="lg:hidden w-9" />
        </div>
      </header>

      {/* Scrollable chat stream (max-w 720px) */}
      <div className="-mt-[118px] flex-1 overflow-y-auto px-4 pt-[130px] pb-48">
        <div className="mx-auto flex w-full max-w-[720px] flex-col gap-3.5">
          <AnimatePresence initial={false}>
            {messages.map((msg) => {
              const isUser = msg.role === "USER";
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 12, x: isUser ? 8 : 0, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, x: 0, scale: 1 }}
                  transition={SPRINGS.bubbleEnter}
                  className={cn("flex flex-col", isUser ? "items-end" : "items-start")}
                >
                  {msg.replyTo && (
                    <div className="mb-1 flex items-center gap-1.5 text-[11px] text-[#8e8e93] px-1">
                      <CornerUpLeft className="h-3 w-3" />
                      <span>
                        Replying to <strong className="font-medium text-[#6e6e73]">{msg.replyTo.authorLabel}</strong>: “{msg.replyTo.excerpt}”
                      </span>
                    </div>
                  )}

                  {!isUser && msg.agentSteps && msg.agentSteps.length > 0 && (
                    <AgentStepsTrace steps={msg.agentSteps} />
                  )}

                  <div
                    className={cn(
                      "max-w-[88%] sm:max-w-[78%] px-4 py-2.5 text-[14px] leading-relaxed",
                      isUser
                        ? "bg-gradient-to-br from-[#1b93ff] to-[#0f7af0] text-white rounded-[20px] rounded-br-[5px] shadow-[0_4px_14px_rgba(22,139,255,0.28)]"
                        : "bg-[#f2f2f7] text-[#111111] rounded-[20px] rounded-bl-[5px]"
                    )}
                  >
                    <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                    {msg.providerUsed && !isUser && (
                      <div className="mt-1.5 flex items-center gap-1.5 flex-wrap text-[10px] text-[#8e8e93] font-mono">
                        <span className="rounded-md bg-white/80 px-1.5 py-0.5 border border-[#e5e5ea]">
                          {msg.providerUsed}
                        </span>
                        <span>{msg.modelUsed}</span>
                        {msg.latencyMs !== undefined && <span>· {msg.latencyMs}ms</span>}
                      </div>
                    )}
                  </div>

                  {msg.morningBrief && (
                    <div className="w-full max-w-[94%] sm:max-w-[86%]">
                      <MorningBriefCard msg={msg} />
                    </div>
                  )}

                  {msg.inChatForm && (
                    <div className="w-full max-w-[92%] sm:max-w-[80%]">
                      <InChatFormCard
                        form={msg.inChatForm}
                        onSubmit={(vals) => {
                          showToast("Form saved — queuing guarded approval");
                          void sendMessage(`Confirm booking request: ${JSON.stringify(vals)}`);
                        }}
                      />
                    </div>
                  )}

                  {msg.hitlCard && (
                    <motion.div
                      layout
                      transition={SPRINGS.hitlLock}
                      className="mt-2 w-full max-w-[92%] sm:max-w-[430px] omni-card rounded-[22px] p-4 space-y-3"
                    >
                      <div className="flex items-start gap-2.5">
                        <div
                          className={cn(
                            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                            msg.hitlCard.riskTier === "HAND_BACK_TO_USER"
                              ? "bg-[#feecee] text-[#c5221f]"
                              : "bg-[#fff5e5] text-[#b25e09]"
                          )}
                        >
                          <ShieldAlert className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[13px] font-semibold text-[#111111] leading-snug">
                            {msg.hitlCard.actionSummary}
                          </div>
                          {msg.hitlCard.details && (
                            <p className="text-[11px] text-[#6e6e73] mt-0.5">{msg.hitlCard.details}</p>
                          )}
                          <div className="mt-1 flex items-center gap-1.5 text-[10px] font-mono text-[#8e8e93]">
                            <Lock className="h-2.5 w-2.5" />
                            <span>{msg.hitlCard.riskTier}</span>
                            <span>·</span>
                            <span className="truncate">{msg.hitlCard.toolName}</span>
                          </div>
                        </div>
                      </div>

                      {msg.hitlCard.decision === "PENDING" ? (
                        <div className="flex items-center gap-2">
                          {msg.hitlCard.options.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={resolvingId === msg.hitlCard?.id}
                              onClick={() =>
                                handleResolveHitl(msg.hitlCard!.id, opt.decision, opt.id)
                              }
                              className={cn(
                                "flex-1 rounded-full py-2 text-xs font-semibold transition cursor-pointer disabled:opacity-50",
                                opt.style === "primary"
                                  ? "bg-[#0d0d0d] text-white hover:opacity-90 shadow-xs"
                                  : "bg-[#f2f2f7] text-[#111111] hover:bg-[#e5e5ea]"
                              )}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <motion.div
                          initial={{ scale: 0.94, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={SPRINGS.hitlLock}
                          className={cn(
                            "flex items-center justify-between rounded-full px-3.5 py-2 text-xs font-semibold",
                            msg.hitlCard.decision === "DENIED"
                              ? "bg-[#feecee] text-[#c5221f]"
                              : "bg-[#e9f8ef] text-[#137333]"
                          )}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            {msg.hitlCard.decision === "DENIED" ? (
                              <XCircle className="h-3.5 w-3.5" />
                            ) : (
                              <Check className="h-3.5 w-3.5" />
                            )}
                            {msg.hitlCard.decision === "DENIED"
                              ? "Declined · Locked"
                              : "Approved · Executed once"}
                          </span>
                          <span className="text-[10px] font-mono opacity-80">at-most-once</span>
                        </motion.div>
                      )}
                    </motion.div>
                  )}

                  {typeof msg.replyCount === "number" && msg.replyCount > 0 && (
                    <span className="mt-1 px-2.5 py-0.5 rounded-full bg-[#f5f5f7] text-[10px] font-medium text-[#6e6e73]">
                      {msg.replyCount} {msg.replyCount === 1 ? "reply" : "replies"}
                    </span>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>

          {isSending && (
            <div className="flex items-center gap-2 rounded-[18px] bg-[#f2f2f7] px-4 py-3 w-fit">
              <span className="typing-dot h-2 w-2 rounded-full bg-[#168bff]" />
              <span className="typing-dot h-2 w-2 rounded-full bg-[#168bff] [animation-delay:140ms]" />
              <span className="typing-dot h-2 w-2 rounded-full bg-[#168bff] [animation-delay:280ms]" />
            </div>
          )}

          {/* Subtle quick agent action chips */}
          {!isSending && (
            <div className="flex flex-wrap items-center gap-1.5 pt-2">
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp.label}
                  type="button"
                  onClick={() => void sendMessage(qp.prompt)}
                  className="rounded-full border border-[#e5e5ea] bg-white px-3 py-1 text-[11px] font-medium text-[#636369] hover:border-[#168bff]/50 hover:text-[#168bff] hover:bg-[#eff6ff] transition cursor-pointer"
                >
                  {qp.label}
                </button>
              ))}
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>
      </div>

      {/* Floating Glass Pill Composer (max-w 680px) with Quick Model Picker */}
      <div className="pointer-events-none absolute bottom-16 sm:bottom-5 left-0 right-0 z-20 flex flex-col items-center px-4 gap-2">
        <AnimatePresence>
          {pickerOpen && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={SPRINGS.modalPop}
              className="pointer-events-auto w-full max-w-[680px] rounded-[22px] border border-[#e5e5ea] bg-white/95 backdrop-blur-xl p-3 shadow-xl max-h-[260px] overflow-y-auto"
            >
              <div className="flex items-center justify-between px-2 pb-2 text-[11px] font-semibold text-[#6e6e73]">
                <span>Select Active Agent Model (Auto-Failover Enabled)</span>
                <button
                  type="button"
                  onClick={() => {
                    setPickerOpen(false);
                    setActiveView("routers");
                  }}
                  className="text-[#168bff] hover:underline cursor-pointer"
                >
                  Manage Keys →
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {selectableModels.map((m) => {
                  const isActive = m.id === dot.defaultModel;
                  return (
                    <button
                      key={`${m.provider}:${m.id}`}
                      type="button"
                      onClick={() => void handleSelectModel(m.provider, m.id, m.label)}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition cursor-pointer border",
                        isActive
                          ? "bg-[#eff6ff] border-[#168bff]/40"
                          : "bg-[#fafafa] border-transparent hover:bg-[#f2f2f7]"
                      )}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#111111] truncate">{m.label}</div>
                        <div className="text-[10px] font-mono text-[#8e8e93] truncate">
                          {m.provider} · {m.id}
                        </div>
                      </div>
                      {m.badge && (
                        <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-[#636369] border border-[#e5e5ea]">
                          {m.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Live Context Window Meter + 1-Click Compact + Ranked Rotation Bar */}
        <div className="pointer-events-auto flex w-full max-w-[680px] items-center justify-between gap-2 rounded-full border border-[#e5e5ea]/90 glass-surface px-3 py-1 text-[11px] shadow-xs">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span className="text-[#636369] font-medium shrink-0 hidden sm:inline">Context</span>
            <div className="h-2 flex-1 max-w-[160px] rounded-full bg-[#e5e5ea]/80 overflow-hidden">
              <motion.div
                className={cn(
                  "h-full rounded-full",
                  fillPercent > 75
                    ? "bg-[#ef4444]"
                    : fillPercent > 45
                    ? "bg-[#f59e0b]"
                    : "bg-[#34c759]"
                )}
                animate={{ width: `${fillPercent}%` }}
                transition={SPRINGS.snappyPill}
              />
            </div>
            <span className="font-mono text-[10px] text-[#636369] tabular-nums shrink-0">
              {usedTokens.toLocaleString()} / {Math.round(maxContextTokens / 1000)}K
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setAutoRotateModels(!autoRotateModels)}
              title="Toggle automatic 1→17 rotation on rate limit"
              className={cn(
                "rounded-full px-2 py-0.5 text-[10px] font-semibold transition cursor-pointer border",
                autoRotateModels
                  ? "bg-[#eff6ff] text-[#168bff] border-[#bfdbfe]"
                  : "bg-[#f2f2f7] text-[#6e6e73] border-transparent"
              )}
            >
              Auto {autoRotateModels ? "ON" : "OFF"}
            </button>
            <button
              type="button"
              onClick={() => void handleRotateNext()}
              title="Rotate to next ranked model (1→17)"
              className="inline-flex items-center gap-1 rounded-full bg-[#f2f2f7] px-2.5 py-0.5 text-[10px] font-semibold text-[#111111] hover:bg-[#e5e5ea] transition cursor-pointer"
            >
              <RefreshCw className="h-2.5 w-2.5" />
              Next
            </button>
            <button
              type="button"
              disabled={compacting}
              onClick={() => void handleCompact()}
              title="1-click auto-compact older messages into memory"
              className="inline-flex items-center gap-1 rounded-full bg-[#0d0d0d] px-2.5 py-0.5 text-[10px] font-semibold text-white hover:opacity-90 disabled:opacity-50 transition cursor-pointer"
            >
              <Minimize2 className={cn("h-2.5 w-2.5", compacting && "animate-pulse")} />
              {compacting ? "..." : "Compact"}
            </button>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="pointer-events-auto flex w-full max-w-[680px] items-center gap-2 rounded-[28px] border border-[#e5e5ea]/90 glass-surface px-3 py-1.5"
          style={{
            boxShadow: "0 2px 6px rgba(0,0,0,0.04), 0 14px 36px rgba(15,23,42,0.1)",
          }}
        >
          <button
            type="button"
            onClick={handleVoiceToggle}
            aria-label="Toggle Voice FEM mode"
            title="Dual-Model Voice FEM"
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition cursor-pointer",
              voiceActive
                ? "bg-[#168bff] text-white shadow-sm"
                : "text-[#6e6e73] hover:bg-[#f2f2f7] hover:text-[#111111]"
            )}
          >
            {voiceActive ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask ${dot.name} anything... (autonomous tools active)`}
            className="flex-1 bg-transparent py-2 text-[14px] text-[#111111] placeholder:text-[#8e8e93] focus:outline-none min-w-0"
          />

          <button
            type="button"
            onClick={() => setPickerOpen((v) => !v)}
            className="hidden sm:inline-flex items-center gap-1 rounded-full bg-[#f2f2f7] px-2.5 py-1.5 text-[11px] font-medium text-[#111111] hover:bg-[#e5e5ea] transition cursor-pointer shrink-0 max-w-[140px]"
            title="Switch active LLM model"
          >
            <span className="truncate">{activeCatalogModel.label}</span>
            <ChevronDown className={cn("h-3 w-3 shrink-0 transition", pickerOpen && "rotate-180")} />
          </button>

          <button
            type="submit"
            disabled={!input.trim() || isSending}
            aria-label="Send message"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0d0d0d] text-white transition hover:opacity-90 disabled:opacity-30 cursor-pointer shadow-sm"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </section>
  );
}

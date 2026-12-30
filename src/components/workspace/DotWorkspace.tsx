"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  CheckCircle2,
  CornerUpLeft,
  Lock,
  Mic,
  MicOff,
  PanelRight,
  Send,
  ShieldAlert,
  Sparkles,
  XCircle,
} from "lucide-react";
import { SPRINGS } from "@/lib/motion";
import { cn } from "@/lib/cn";
import { useDotsStore } from "@/store/useDotsStore";
import { DotAvatar3D } from "@/components/primitives/DotAvatar3D";
import type { ChatMessage, InChatFormData } from "@/types/domain";

function MorningBriefCard({ msg }: { msg: ChatMessage }) {
  const brief = msg.morningBrief;
  if (!brief) return null;

  return (
    <div className="mt-2.5 rounded-[18px] border border-[#e5e5ea] bg-white p-4 shadow-xs space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold tracking-wider text-[#168bff] uppercase">
          {brief.dateLabel}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#f2f2f7] px-2 py-0.5 text-[10px] font-medium text-[#6e6e73]">
          <Sparkles className="h-3 w-3 text-[#168bff]" />
          Claude Duet Brief
        </span>
      </div>
      <div className="text-sm font-semibold text-[#111111]">{brief.headline}</div>
      <div className="space-y-2">
        {brief.priorities.map((item) => (
          <div
            key={item.id}
            className="flex items-start justify-between gap-3 rounded-xl bg-[#fafafa] px-3 py-2 border border-[#f0f0f3]"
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
              <span className="text-[11px] font-mono text-[#6e6e73] shrink-0">{item.time}</span>
            )}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2 pt-1 border-t border-[#f0f0f3]">
        {brief.metrics.map((m) => (
          <div key={m.label} className="text-center py-1">
            <div className="text-sm font-semibold tabular-nums text-[#111111]">{m.value}</div>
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
      className="mt-2.5 rounded-[18px] border border-[#e5e5ea] bg-white p-4 shadow-xs space-y-3"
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
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, isSending]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isSending) return;
    setInput("");
    setIsSending(true);
    setStatusShimmer("Thinking via free router...");
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dotId: dot.id, content: trimmed }),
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
    <section className="relative flex flex-1 flex-col bg-white min-w-0 h-full overflow-hidden">
      {/* Sticky top blur fade header (112px) */}
      <header className="pointer-events-none sticky top-0 z-20 flex h-[112px] w-full flex-col items-center justify-start pt-3 bg-gradient-to-b from-white via-white/92 to-transparent">
        <div className="pointer-events-auto flex w-full max-w-[720px] items-center justify-between px-4">
          <div className="w-9" />
          <button
            type="button"
            onClick={() => setCharModalOpen(true)}
            className="flex flex-col items-center gap-0.5 cursor-pointer group"
            title="Click to customize your dot"
          >
            <DotAvatar3D avatarId={dot.avatarId} size={46} floating blink />
            <span className="text-[13px] font-semibold text-[#111111] leading-tight group-hover:underline">
              {dot.name}
            </span>
            <span className="text-[11px] font-medium status-shimmer">{statusShimmer}</span>
          </button>
          <button
            type="button"
            onClick={toggleDrawer}
            title="Toggle Profile Drawer"
            aria-label="Toggle Profile Drawer"
            className="hidden lg:flex h-9 w-9 items-center justify-center rounded-xl border border-[#e5e5ea] bg-white/90 text-[#6e6e73] hover:text-[#111111] hover:bg-[#f5f5f7] transition cursor-pointer"
          >
            <PanelRight className="h-[18px] w-[18px]" />
          </button>
          <div className="lg:hidden w-9" />
        </div>
      </header>

      {/* Scrollable chat stream (max-w 720px) */}
      <div className="-mt-[112px] flex-1 overflow-y-auto px-4 pt-[124px] pb-32">
        <div className="mx-auto flex w-full max-w-[720px] flex-col gap-3">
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

                  <div
                    className={cn(
                      "max-w-[88%] sm:max-w-[78%] px-4 py-2.5 text-[14px] leading-relaxed",
                      isUser
                        ? "bg-[#168bff] text-white rounded-[18px] rounded-br-[4px]"
                        : "bg-[#f2f2f7] text-[#111111] rounded-[18px] rounded-bl-[4px]"
                    )}
                  >
                    <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                    {msg.providerUsed && !isUser && (
                      <div className="mt-1.5 flex items-center gap-1.5 text-[10px] text-[#8e8e93] font-mono">
                        <span>{msg.providerUsed}</span>
                        <span>·</span>
                        <span>{msg.modelUsed}</span>
                        {msg.latencyMs !== undefined && (
                          <>
                            <span>·</span>
                            <span>{msg.latencyMs}ms</span>
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  {msg.morningBrief && (
                    <div className="w-full max-w-[92%] sm:max-w-[84%]">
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
                      className="mt-2 w-full max-w-[92%] sm:max-w-[420px] rounded-[20px] border border-[#e5e5ea] bg-white p-4 shadow-sm space-y-3"
                    >
                      <div className="flex items-start gap-2.5">
                        <div
                          className={cn(
                            "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl",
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
                                  ? "bg-[#0d0d0d] text-white hover:opacity-90"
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
                    <span className="mt-1 px-2 py-0.5 rounded-full bg-[#f5f5f7] text-[10px] font-medium text-[#6e6e73]">
                      {msg.replyCount} {msg.replyCount === 1 ? "reply" : "replies"}
                    </span>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>

          {isSending && (
            <div className="flex items-center gap-1.5 rounded-[18px] bg-[#f2f2f7] px-4 py-3 w-fit">
              <span className="typing-dot h-2 w-2 rounded-full bg-[#8e8e93]" />
              <span className="typing-dot h-2 w-2 rounded-full bg-[#8e8e93] [animation-delay:140ms]" />
              <span className="typing-dot h-2 w-2 rounded-full bg-[#8e8e93] [animation-delay:280ms]" />
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>
      </div>

      {/* Floating Pill Composer (max-w 680px) */}
      <div className="pointer-events-none absolute bottom-16 sm:bottom-5 left-0 right-0 z-20 flex justify-center px-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="pointer-events-auto flex w-full max-w-[680px] items-center gap-2 rounded-[28px] border border-[#e5e5ea] bg-white/95 backdrop-blur-md px-3 py-1.5"
          style={{
            boxShadow: "0 2px 6px rgba(0,0,0,0.04), 0 10px 28px rgba(0,0,0,0.08)",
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
                ? "bg-[#168bff] text-white"
                : "text-[#6e6e73] hover:bg-[#f2f2f7] hover:text-[#111111]"
            )}
          >
            {voiceActive ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Message ${dot.name}... (try "send email" or "book flight")`}
            className="flex-1 bg-transparent py-2 text-[14px] text-[#111111] placeholder:text-[#8e8e93] focus:outline-none min-w-0"
          />

          <button
            type="submit"
            disabled={!input.trim() || isSending}
            aria-label="Send message"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0d0d0d] text-white transition hover:opacity-90 disabled:opacity-30 cursor-pointer"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </section>
  );
}

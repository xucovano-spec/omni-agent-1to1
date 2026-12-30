"use client";

import { useState } from "react";
import { Plus, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/cn";
import { useDotsStore } from "@/store/useDotsStore";
import { IOSSpringToggle } from "@/components/primitives/IOSSpringToggle";
import type { GuardrailInstruction, RiskTier } from "@/types/domain";

export function GuardrailsView() {
  const guardrails = useDotsStore((s) => s.guardrails);
  const setGuardrails = useDotsStore((s) => s.setGuardrails);
  const showToast = useDotsStore((s) => s.showToast);

  const [ruleText, setRuleText] = useState("");
  const [category, setCategory] = useState<GuardrailInstruction["category"]>("CUSTOM");
  const [policyAction, setPolicyAction] = useState<RiskTier>("ASK_FIRST");

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleText.trim()) return;
    const res = await fetch("/api/guardrails", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ naturalLanguageRule: ruleText.trim(), category, policyAction }),
    });
    if (res.ok) {
      const data = await res.json();
      setGuardrails(data.guardrails);
      setRuleText("");
      showToast("Guardrail compiled & saved");
    }
  };

  const handleToggle = async (id: string, enabled: boolean) => {
    const res = await fetch("/api/guardrails", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, enabled }),
    });
    if (res.ok) {
      const data = await res.json();
      setGuardrails(data.guardrails);
    }
  };

  return (
    <section className="flex-1 overflow-y-auto bg-[#fafafa] px-4 py-8 sm:px-8 pb-24">
      <div className="mx-auto max-w-[760px] space-y-5">
        <div>
          <h1 className="text-xl font-bold text-[#111111] flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#137333]" />
            Custom Instructions & HITL Guardrails
          </h1>
          <p className="text-xs text-[#6e6e73] mt-0.5">
            Plain-English rules compiled server-side. Fail-closed strictly to <code className="font-mono">ASK_FIRST</code> on error.
          </p>
        </div>

        <form onSubmit={handleAdd} className="rounded-[20px] border border-[#e5e5ea] bg-white p-4 space-y-3 shadow-xs">
          <textarea
            rows={2}
            value={ruleText}
            onChange={(e) => setRuleText(e.target.value)}
            placeholder="e.g. Always ask me before deleting files or posting to LinkedIn..."
            className="w-full rounded-xl border border-[#e5e5ea] bg-[#fafafa] px-3 py-2 text-xs text-[#111111] focus:border-[#168bff] focus:outline-none resize-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as GuardrailInstruction["category"])}
                className="rounded-xl border border-[#e5e5ea] bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="EMAIL">Email</option>
                <option value="SPEND">Spend</option>
                <option value="PURCHASE">Purchase</option>
                <option value="UPLOAD">Upload</option>
                <option value="BROWSER_LOGIN">Browser Login</option>
                <option value="CUSTOM">Custom</option>
              </select>
              <select
                value={policyAction}
                onChange={(e) => setPolicyAction(e.target.value as RiskTier)}
                className="rounded-xl border border-[#e5e5ea] bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="ASK_FIRST">ASK_FIRST</option>
                <option value="HAND_BACK_TO_USER">HAND_BACK_TO_USER</option>
                <option value="PRE_APPROVED_RULE">PRE_APPROVED_RULE</option>
                <option value="AUTO_ALLOW">AUTO_ALLOW</option>
              </select>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0d0d0d] px-4 py-1.5 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Rule
            </button>
          </div>
        </form>

        <div className="space-y-2.5">
          {guardrails.map((g) => (
            <div
              key={g.id}
              className="rounded-[20px] border border-[#e5e5ea] bg-white p-4 flex items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="text-xs font-medium text-[#111111]">{g.naturalLanguageRule}</div>
                <div className="flex items-center gap-2 text-[10px] font-mono">
                  <span className="rounded-full bg-[#f2f2f7] px-2 py-0.5 text-[#6e6e73]">{g.category}</span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5",
                      g.policyAction === "AUTO_ALLOW"
                        ? "bg-[#e9f8ef] text-[#137333]"
                        : g.policyAction === "HAND_BACK_TO_USER"
                        ? "bg-[#feecee] text-[#c5221f]"
                        : "bg-[#fff5e5] text-[#b25e09]"
                    )}
                  >
                    {g.policyAction}
                  </span>
                </div>
              </div>
              <IOSSpringToggle
                checked={g.enabled}
                onChange={(next) => handleToggle(g.id, next)}
                color="green"
                label={g.naturalLanguageRule}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

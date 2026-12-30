"use client";

import { useEffect, useState } from "react";
import { FileCode2, Layers, Search } from "lucide-react";
import { cn } from "@/lib/cn";
import type { SkillIndexEntry } from "@/types/domain";

export function SkillsVaultView() {
  const [skills, setSkills] = useState<SkillIndexEntry[]>([]);
  const [provider, setProvider] = useState<string>("all");
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<{ entry: SkillIndexEntry; content: string; cacheHit: boolean } | null>(null);
  const [stats, setStats] = useState<{ total: number; byProvider: Record<string, number> } | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    const params = new URLSearchParams();
    if (provider !== "all") params.set("provider", provider);
    if (q.trim()) params.set("q", q.trim());
    fetch(`/api/skills?${params.toString()}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((data) => {
        setSkills(data.skills ?? []);
        setStats(data.stats ?? null);
      })
      .catch(() => undefined);
    return () => ctrl.abort();
  }, [provider, q]);

  const openSkill = async (id: string) => {
    const res = await fetch(`/api/skills?id=${encodeURIComponent(id)}`);
    if (res.ok) {
      setSelected(await res.json());
    }
  };

  return (
    <section className="flex-1 overflow-y-auto bg-[#fafafa] px-4 py-8 sm:px-8 pb-24">
      <div className="mx-auto max-w-[960px] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-[#111111] flex items-center gap-2">
              <Layers className="h-5 w-5 text-[#7342e8]" />
              Unified 112 Skills Vault
            </h1>
            <p className="text-xs text-[#6e6e73] mt-0.5">
              Progressive-disclosure loader indexing OpenAI Dots, Claude Duet, and Grok Bot with SHA-256 caching.
            </p>
          </div>
          {stats && (
            <span className="rounded-full bg-[#f5f0ff] px-3 py-1 text-xs font-semibold text-[#7342e8] font-mono">
              {stats.total} skills indexed
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="h-3.5 w-3.5 text-[#8e8e93] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search 112 skills..."
              className="w-full rounded-full border border-[#e5e5ea] bg-white pl-9 pr-4 py-2 text-xs focus:border-[#168bff] focus:outline-none"
            />
          </div>
          {[
            { id: "all", label: "All" },
            { id: "openai_dots", label: "OpenAI Dots" },
            { id: "anthropic_claude_duet", label: "Claude Duet" },
            { id: "xai_grok_bot", label: "Grok Bot" },
          ].map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setProvider(p.id)}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-medium transition cursor-pointer",
                provider === p.id
                  ? "bg-[#0d0d0d] text-white"
                  : "bg-white border border-[#e5e5ea] text-[#6e6e73] hover:text-[#111111]"
              )}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-5 rounded-[20px] border border-[#e5e5ea] bg-white p-2 max-h-[60vh] overflow-y-auto space-y-1">
            {skills.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => openSkill(s.id)}
                className={cn(
                  "w-full text-left rounded-xl px-3 py-2 transition cursor-pointer",
                  selected?.entry.id === s.id ? "bg-[#f2f2f7]" : "hover:bg-[#fafafa]"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#111111] truncate">{s.name}</span>
                  <span className="text-[10px] font-mono text-[#8e8e93] shrink-0">
                    {s.provider.replace("anthropic_", "").replace("openai_", "").replace("xai_", "")}
                  </span>
                </div>
                {s.description && (
                  <p className="text-[11px] text-[#6e6e73] truncate mt-0.5">{s.description}</p>
                )}
              </button>
            ))}
          </div>

          <div className="md:col-span-7 rounded-[20px] border border-[#e5e5ea] bg-white p-4 max-h-[60vh] overflow-y-auto">
            {selected ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#e5e5ea]">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#111111] flex items-center gap-1.5">
                      <FileCode2 className="h-4 w-4 text-[#7342e8]" />
                      {selected.entry.name}
                    </div>
                    <div className="text-[10px] font-mono text-[#8e8e93] truncate">
                      {selected.entry.relativePath} · sha256:{selected.entry.sha256?.slice(0, 10)}
                    </div>
                  </div>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[10px] font-semibold shrink-0",
                      selected.cacheHit ? "bg-[#e9f8ef] text-[#137333]" : "bg-[#eff6ff] text-[#168bff]"
                    )}
                  >
                    {selected.cacheHit ? "SHA-256 Cache Hit" : "Loaded Fresh"}
                  </span>
                </div>
                <pre className="text-[11px] font-mono whitespace-pre-wrap break-words text-[#111111] leading-relaxed">
                  {selected.content.slice(0, 12000)}
                </pre>
              </div>
            ) : (
              <div className="h-48 flex items-center justify-center text-xs text-[#8e8e93]">
                Select any skill to inspect its progressive-disclosure payload & SHA-256 hash.
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

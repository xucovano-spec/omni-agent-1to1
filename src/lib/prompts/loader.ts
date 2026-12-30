import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { SkillIndexEntry } from "@/types/domain";

interface CachedSkillBody {
  sha256: string;
  content: string;
  loadedAt: number;
}

interface RawUnifiedIndex {
  total_skills: number;
  skills: Array<{
    provider: "openai_dots" | "anthropic_claude_duet" | "xai_grok_bot";
    name: string;
    path: string;
  }>;
}

const skillBodyCache = new Map<string, CachedSkillBody>();
let cachedIndex: SkillIndexEntry[] | null = null;

function resolveWorkspaceRoot(): string {
  return process.cwd();
}

export function loadSkillsIndex(): SkillIndexEntry[] {
  if (cachedIndex) return cachedIndex;

  const root = resolveWorkspaceRoot();
  const indexPath = path.join(root, "references", "UNIFIED_SKILLS_INDEX.json");
  if (!fs.existsSync(indexPath)) {
    return [];
  }

  const raw = JSON.parse(fs.readFileSync(indexPath, "utf-8")) as RawUnifiedIndex;
  cachedIndex = raw.skills.map((s) => {
    const absPath = path.join(root, s.path);
    let sha256: string | undefined;
    let bytes: number | undefined;
    let description = "";
    if (fs.existsSync(absPath)) {
      const buf = fs.readFileSync(absPath);
      bytes = buf.byteLength;
      sha256 = crypto.createHash("sha256").update(buf).digest("hex");
      const preview = buf.toString("utf-8").slice(0, 600);
      const descMatch = preview.match(/description:\s*(.+)/i);
      if (descMatch && descMatch[1]) {
        description = descMatch[1].trim().replace(/^["']|["']$/g, "");
      } else {
        const headingLine = preview
          .split("\n")
          .find((l) => l.trim().length > 8 && !l.startsWith("---"));
        if (headingLine) description = headingLine.replace(/^#+\s*/, "").trim().slice(0, 140);
      }
    }
    return {
      id: `${s.provider}:${s.name}`,
      provider: s.provider,
      name: s.name,
      relativePath: s.path,
      sha256,
      bytes,
      description,
    };
  });

  return cachedIndex;
}

export function readSkillById(skillId: string): { entry: SkillIndexEntry; content: string; cacheHit: boolean } | null {
  const index = loadSkillsIndex();
  const entry = index.find((s) => s.id === skillId || s.name === skillId);
  if (!entry) return null;

  const absPath = path.join(resolveWorkspaceRoot(), entry.relativePath);
  if (!fs.existsSync(absPath)) return null;

  const buf = fs.readFileSync(absPath);
  const currentSha = crypto.createHash("sha256").update(buf).digest("hex");
  const existing = skillBodyCache.get(entry.id);

  if (existing && existing.sha256 === currentSha) {
    return { entry: { ...entry, sha256: currentSha }, content: existing.content, cacheHit: true };
  }

  const content = buf.toString("utf-8");
  skillBodyCache.set(entry.id, {
    sha256: currentSha,
    content,
    loadedAt: Date.now(),
  });
  return { entry: { ...entry, sha256: currentSha, bytes: buf.byteLength }, content, cacheHit: false };
}

export function readReferencePrompt(relativePath: string): string {
  const safePath = path.normalize(relativePath).replace(/^(\.\.(\/|\\|$))+/, "");
  const absPath = path.join(resolveWorkspaceRoot(), "references", safePath);
  if (!fs.existsSync(absPath)) return "";
  return fs.readFileSync(absPath, "utf-8");
}

export function getDreamerSystemPrompt(): string {
  return (
    readReferencePrompt("openai_dots/dreamer.md") ||
    "You are Dreamer, a read-only background checkpointing worker."
  );
}

export function getVoiceSystemPrompt(): string {
  return (
    readReferencePrompt("openai_dots/voice.md") ||
    "You are the low-latency Voice FEM persona with single-persona continuity."
  );
}

export function getSkillsStats(): {
  total: number;
  byProvider: Record<string, number>;
  cacheSize: number;
} {
  const index = loadSkillsIndex();
  const byProvider: Record<string, number> = {};
  for (const s of index) {
    byProvider[s.provider] = (byProvider[s.provider] ?? 0) + 1;
  }
  return { total: index.length, byProvider, cacheSize: skillBodyCache.size };
}

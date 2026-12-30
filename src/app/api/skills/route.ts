import { NextResponse } from "next/server";
import { getSkillsStats, loadSkillsIndex, readSkillById } from "@/lib/prompts/loader";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  const provider = url.searchParams.get("provider");
  const q = url.searchParams.get("q")?.trim().toLowerCase() ?? "";

  if (id) {
    const skill = readSkillById(id);
    if (!skill) {
      return NextResponse.json({ error: "Skill not found" }, { status: 404 });
    }
    return NextResponse.json(skill);
  }

  let skills = loadSkillsIndex();
  if (provider && provider !== "all") {
    skills = skills.filter((s) => s.provider === provider);
  }
  if (q) {
    skills = skills.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.description?.toLowerCase().includes(q) ?? false)
    );
  }

  return NextResponse.json({
    stats: getSkillsStats(),
    skills,
  });
}

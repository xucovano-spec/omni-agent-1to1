import { NextResponse } from "next/server";
import {
  getPrimaryDot,
  listActivities,
  listGuardrails,
  listMcpServers,
  listMessagesWithHitl,
} from "@/db";
import { getRoutersForUI } from "@/lib/llm/router";
import { getSkillsStats } from "@/lib/prompts/loader";

export async function GET() {
  const dot = getPrimaryDot();
  return NextResponse.json({
    dot,
    messages: listMessagesWithHitl(dot.id),
    activities: listActivities(dot.id),
    guardrails: listGuardrails(dot.id),
    mcpServers: listMcpServers(dot.id),
    routers: getRoutersForUI(),
    skillsStats: getSkillsStats(),
  });
}

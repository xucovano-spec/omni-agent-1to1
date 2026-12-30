import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, listGuardrails } from "@/db";

const CreateRuleSchema = z.object({
  dotId: z.string().default("dot-primary"),
  naturalLanguageRule: z.string().min(4).max(500),
  category: z.enum(["SPEND", "EMAIL", "UPLOAD", "PURCHASE", "BROWSER_LOGIN", "CUSTOM"]).default("CUSTOM"),
  policyAction: z.enum(["AUTO_ALLOW", "PRE_APPROVED_RULE", "ASK_FIRST", "HAND_BACK_TO_USER"]).default("ASK_FIRST"),
});

const ToggleRuleSchema = z.object({
  id: z.string().min(1),
  enabled: z.boolean(),
});

export async function GET() {
  return NextResponse.json({ guardrails: listGuardrails() });
}

export async function POST(request: Request) {
  const parsed = CreateRuleSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const id = `gr-${Date.now()}`;
  const keywords = parsed.data.naturalLanguageRule
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4)
    .slice(0, 8);

  const db = getDb();
  db.prepare(
    `INSERT INTO guardrail_instructions (id, dot_id, owner_id, natural_language_rule, compiled_policy_json, category, enabled, priority)
     VALUES (?, ?, 'owner-local', ?, ?, ?, 1, 30)`
  ).run(
    id,
    parsed.data.dotId,
    parsed.data.naturalLanguageRule,
    JSON.stringify({ match: keywords, action: parsed.data.policyAction }),
    parsed.data.category
  );

  return NextResponse.json({ guardrails: listGuardrails(parsed.data.dotId) }, { status: 201 });
}

export async function PATCH(request: Request) {
  const parsed = ToggleRuleSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const db = getDb();
  db.prepare("UPDATE guardrail_instructions SET enabled = ? WHERE id = ?").run(
    parsed.data.enabled ? 1 : 0,
    parsed.data.id
  );
  return NextResponse.json({ guardrails: listGuardrails() });
}

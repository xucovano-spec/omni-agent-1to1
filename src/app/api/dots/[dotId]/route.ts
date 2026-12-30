import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, getPrimaryDot } from "@/db";
import { sseHub } from "@/lib/sse/hub";

const UpdateDotSchema = z.object({
  name: z.string().min(1).max(40).optional(),
  avatarId: z.string().min(1).max(60).optional(),
  personaMd: z.string().max(4000).optional(),
  defaultModel: z.string().min(1).max(120).optional(),
  sandboxMode: z.enum(["CLOUD", "LOCAL_BRIDGE", "ASK"]).optional(),
  dreamerEnabled: z.boolean().optional(),
  pausedGlobal: z.boolean().optional(),
});

export async function GET() {
  return NextResponse.json({ dot: getPrimaryDot() });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ dotId: string }> }
) {
  const { dotId } = await context.params;
  const parsed = UpdateDotSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const db = getDb();
  const current = getPrimaryDot();
  const next = {
    name: parsed.data.name ?? current.name,
    avatarId: parsed.data.avatarId ?? current.avatarId,
    personaMd: parsed.data.personaMd ?? current.personaMd,
    defaultModel: parsed.data.defaultModel ?? current.defaultModel,
    sandboxMode: parsed.data.sandboxMode ?? current.sandboxMode,
    dreamerEnabled: parsed.data.dreamerEnabled ?? current.dreamerEnabled,
    pausedGlobal: parsed.data.pausedGlobal ?? current.pausedGlobal,
  };

  db.prepare(
    `UPDATE dots
     SET name = ?, avatar_id = ?, persona_md = ?, default_model = ?, sandbox_mode = ?, dreamer_enabled = ?, paused_global = ?, updated_at = ?
     WHERE id = ?`
  ).run(
    next.name,
    next.avatarId,
    next.personaMd,
    next.defaultModel,
    next.sandboxMode,
    next.dreamerEnabled ? 1 : 0,
    next.pausedGlobal ? 1 : 0,
    new Date().toISOString(),
    dotId
  );

  const updated = getPrimaryDot();
  sseHub.emit(dotId, "activity.updated", { kind: "dot_profile", dot: updated });
  return NextResponse.json({ dot: updated });
}

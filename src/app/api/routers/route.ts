import { NextResponse } from "next/server";
import { z } from "zod";
import { getRoutersForUI, updateRouterOverride } from "@/lib/llm/router";

const UpdateRouterSchema = z.object({
  id: z.string().min(1),
  enabled: z.boolean().optional(),
  priority: z.number().int().positive().optional(),
  baseUrl: z.string().url().optional(),
  apiKey: z.string().optional(),
  models: z
    .object({
      chat: z.string().optional(),
      reasoning: z.string().optional(),
      fast: z.string().optional(),
      guardrail: z.string().optional(),
      dreamer: z.string().optional(),
    })
    .optional(),
});

export async function GET() {
  return NextResponse.json({ routers: getRoutersForUI() });
}

export async function PATCH(request: Request) {
  const parsed = UpdateRouterSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { id, models, ...rest } = parsed.data;
  const current = getRoutersForUI().find((r) => r.id === id);
  if (!current) {
    return NextResponse.json({ error: "Router not found" }, { status: 404 });
  }
  updateRouterOverride(id, {
    ...rest,
    ...(models ? { models: { ...current.models, ...models } } : {}),
  });
  return NextResponse.json({ routers: getRoutersForUI() });
}

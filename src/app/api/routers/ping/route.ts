import { NextResponse } from "next/server";
import { z } from "zod";
import { getRoutersForUI, pingRouter } from "@/lib/llm/router";

const PingSchema = z.object({
  id: z.string().min(1),
});

export async function POST(request: Request) {
  const parsed = PingSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const result = await pingRouter(parsed.data.id);
  return NextResponse.json({ result, routers: getRoutersForUI() });
}

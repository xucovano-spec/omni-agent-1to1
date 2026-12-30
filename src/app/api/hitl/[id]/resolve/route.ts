import { NextResponse } from "next/server";
import { z } from "zod";
import { resolveHitlApprovalAtomic } from "@/lib/hitl/policy-engine";
import { sseHub } from "@/lib/sse/hub";

const ResolveSchema = z.object({
  decision: z.enum(["APPROVED", "MODIFIED", "DENIED"]),
  selectedOptionId: z.string().min(1),
  dotId: z.string().default("dot-primary"),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const parsed = ResolveSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const outcome = resolveHitlApprovalAtomic(
    id,
    parsed.data.decision,
    parsed.data.selectedOptionId
  );

  if (!outcome.ok) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  }

  sseHub.emit(parsed.data.dotId, "hitl.resolved", {
    approvalId: outcome.approvalId,
    decision: outcome.decision,
    selectedOptionId: parsed.data.selectedOptionId,
    decidedAt: outcome.decidedAt,
    toolName: outcome.toolName,
  });
  sseHub.emit(parsed.data.dotId, "status.shimmer", {
    label: outcome.decision === "DENIED" ? "Action declined · Standing by" : "Action approved · Executing safely",
  });

  return NextResponse.json(outcome);
}

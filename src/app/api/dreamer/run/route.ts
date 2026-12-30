import { NextResponse } from "next/server";
import { listActivities } from "@/db";
import { runDreamerCheckpoint } from "@/lib/dreamer/worker";
import { sseHub } from "@/lib/sse/hub";

export async function POST() {
  const result = runDreamerCheckpoint("dot-primary");
  const activities = listActivities("dot-primary");
  sseHub.emit("dot-primary", "activity.updated", {
    kind: "dreamer_checkpoint",
    result,
    activities,
  });
  return NextResponse.json({ result, activities });
}

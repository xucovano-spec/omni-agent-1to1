import { NextResponse } from "next/server";
import { getVoiceSystemPrompt } from "@/lib/prompts/loader";

export async function POST() {
  const prompt = getVoiceSystemPrompt();
  return NextResponse.json({
    sessionId: `fem-${Date.now()}`,
    mode: "DUAL_MODEL_VOICE_FEM",
    bargeInTargetMs: 180,
    framingTags: ["COMPLETE", "STATUS", "send_text_to_user"],
    singlePersonaContinuity: true,
    voicePromptLoadedBytes: prompt.length,
    ephemeralTokenIssued: Boolean(process.env.OPENROUTER_API_KEY || process.env.GEMINI_API_KEY),
    rawKeyExposed: false,
  });
}

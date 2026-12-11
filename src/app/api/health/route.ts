import { NextResponse } from "next/server";

export async function GET() {
  const configuredProviders = [
    process.env.OPENAI_API_KEY ? "openai" : null,
    process.env.ANTHROPIC_API_KEY ? "anthropic" : null,
    process.env.GEMINI_API_KEY ? "gemini" : null,
  ].filter(Boolean);

  return NextResponse.json({
    ok: true,
    service: "hr-autopilot",
    timestamp: new Date().toISOString(),
    configuredServerProviders: configuredProviders,
    fallbackReady: true,
    webhookConfigured: Boolean(process.env.HR_OUTBOX_WEBHOOK_URL),
  });
}

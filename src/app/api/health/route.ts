import { NextResponse } from "next/server";
import {
  AI_RATE_LIMIT_2M_MAX,
  AI_RATE_LIMIT_DAILY_MAX,
} from "@/lib/ai/rate-limit";
import { isSupabaseConfigured } from "@/lib/storage/supabase-server";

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
    storageMode: isSupabaseConfigured() ? "supabase" : "local",
    webhookConfigured: Boolean(process.env.HR_OUTBOX_WEBHOOK_URL),
    telegramConfigured: Boolean(
      process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID
    ),
    rateLimitPolicy: {
      maxPer2Min: AI_RATE_LIMIT_2M_MAX,
      maxPerDay: AI_RATE_LIMIT_DAILY_MAX,
    },
  });
}

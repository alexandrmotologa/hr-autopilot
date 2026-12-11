import { createHash } from "crypto";
import { NextRequest } from "next/server";
import { getSupabaseConfig, sbFetch } from "../storage/supabase-server";

export const AI_RATE_LIMIT_2M_MAX = 5;
export const AI_RATE_LIMIT_2M_WINDOW_MS = 120_000;
export const AI_RATE_LIMIT_DAILY_MAX = 25;

export interface RateLimitInfo {
  allowed: boolean;
  remaining2m: number;
  remainingDay: number;
  resetSeconds: number;
  limitReason?: "2m_burst" | "daily_cap";
}

interface LocalBucket {
  windowHits: number[];
  dayKey: string;
  dayCount: number;
}

const localBuckets = new Map<string, LocalBucket>();

function currentDayKey(nowMs: number): string {
  return new Date(nowMs).toISOString().slice(0, 10);
}

export function hashClientIp(rawIp: string): string {
  return createHash("sha256").update(rawIp.trim() || "unknown").digest("hex").slice(0, 24);
}

export function getClientIpFromRequest(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "127.0.0.1";
}

/**
 * Pure sliding-window + daily-cap evaluator for deterministic unit testing and DB persistence.
 */
export function evaluateRateLimitStep(params: {
  windowHits: number[];
  dayKey: string;
  dayCount: number;
  nowMs: number;
}): {
  info: RateLimitInfo;
  nextWindowHits: number[];
  nextDayKey: string;
  nextDayCount: number;
} {
  const { nowMs } = params;
  const today = currentDayKey(nowMs);
  const cutoff = nowMs - AI_RATE_LIMIT_2M_WINDOW_MS;
  const recentHits = params.windowHits.filter((ts) => ts > cutoff && ts <= nowMs);
  const activeDayCount = params.dayKey === today ? params.dayCount : 0;

  if (activeDayCount >= AI_RATE_LIMIT_DAILY_MAX) {
    const tomorrowMs = Date.UTC(
      new Date(nowMs).getUTCFullYear(),
      new Date(nowMs).getUTCMonth(),
      new Date(nowMs).getUTCDate() + 1
    );
    return {
      info: {
        allowed: false,
        remaining2m: Math.max(0, AI_RATE_LIMIT_2M_MAX - recentHits.length),
        remainingDay: 0,
        resetSeconds: Math.max(1, Math.ceil((tomorrowMs - nowMs) / 1000)),
        limitReason: "daily_cap",
      },
      nextWindowHits: recentHits,
      nextDayKey: today,
      nextDayCount: activeDayCount,
    };
  }

  if (recentHits.length >= AI_RATE_LIMIT_2M_MAX) {
    const oldest = recentHits[0] ?? nowMs;
    const resetMs = Math.max(1000, oldest + AI_RATE_LIMIT_2M_WINDOW_MS - nowMs);
    return {
      info: {
        allowed: false,
        remaining2m: 0,
        remainingDay: Math.max(0, AI_RATE_LIMIT_DAILY_MAX - activeDayCount),
        resetSeconds: Math.ceil(resetMs / 1000),
        limitReason: "2m_burst",
      },
      nextWindowHits: recentHits,
      nextDayKey: today,
      nextDayCount: activeDayCount,
    };
  }

  const nextWindowHits = [...recentHits, nowMs];
  const nextDayCount = activeDayCount + 1;

  return {
    info: {
      allowed: true,
      remaining2m: Math.max(0, AI_RATE_LIMIT_2M_MAX - nextWindowHits.length),
      remainingDay: Math.max(0, AI_RATE_LIMIT_DAILY_MAX - nextDayCount),
      resetSeconds: Math.ceil(AI_RATE_LIMIT_2M_WINDOW_MS / 1000),
    },
    nextWindowHits,
    nextDayKey: today,
    nextDayCount,
  };
}

interface DbRateRow {
  key: string;
  window_hits: number[];
  day_key: string;
  day_count: number;
}

/**
 * Checks and records an AI rate-limit slot for the given client IP hash.
 * Uses Supabase when configured so limits hold across serverless instances, falling back cleanly to memory.
 */
export async function consumeAiRateLimit(ipKey: string, nowMs = Date.now()): Promise<RateLimitInfo> {
  const key = `ai:${ipKey}`;

  if (getSupabaseConfig()) {
    try {
      const rows = await sbFetch<DbRateRow[]>(
        `hr_autopilot_rate_limits?key=eq.${encodeURIComponent(key)}&select=key,window_hits,day_key,day_count`
      );
      const existing = rows?.[0];
      const evaluated = evaluateRateLimitStep({
        windowHits: (existing?.window_hits ?? []).map(Number),
        dayKey: existing?.day_key ?? currentDayKey(nowMs),
        dayCount: existing?.day_count ?? 0,
        nowMs,
      });

      await sbFetch("hr_autopilot_rate_limits?on_conflict=key", {
        method: "POST",
        headers: {
          Prefer: "resolution=merge-duplicates",
        },
        body: JSON.stringify({
          key,
          window_hits: evaluated.nextWindowHits,
          day_key: evaluated.nextDayKey,
          day_count: evaluated.nextDayCount,
          updated_at: new Date(nowMs).toISOString(),
        }),
      });

      return evaluated.info;
    } catch {
      // Fall through to in-memory limiter if transient network failure occurs
    }
  }

  const existing = localBuckets.get(key);
  const evaluated = evaluateRateLimitStep({
    windowHits: existing?.windowHits ?? [],
    dayKey: existing?.dayKey ?? currentDayKey(nowMs),
    dayCount: existing?.dayCount ?? 0,
    nowMs,
  });
  localBuckets.set(key, {
    windowHits: evaluated.nextWindowHits,
    dayKey: evaluated.nextDayKey,
    dayCount: evaluated.nextDayCount,
  });
  return evaluated.info;
}

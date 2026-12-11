import { describe, expect, it } from "vitest";
import { classifyProviderError } from "@/lib/ai/client";
import { parseLeaveFallback } from "@/lib/ai/fallback";
import {
  AI_RATE_LIMIT_2M_MAX,
  AI_RATE_LIMIT_DAILY_MAX,
  evaluateRateLimitStep,
} from "@/lib/ai/rate-limit";
import { createSeedState } from "@/lib/data/seed";
import { applyUpdateEmployee } from "@/lib/storage/local-store";

describe("rate limiter, relative leave dates, and employee updates", () => {
  it("enforces max 5 requests per 2 minutes and 25 per day with clean reset", () => {
    const baseMs = Date.UTC(2026, 11, 11, 10, 0, 0);
    let hits: number[] = [];
    let dayKey = "2026-12-11";
    let dayCount = 0;

    for (let i = 0; i < AI_RATE_LIMIT_2M_MAX; i++) {
      const res = evaluateRateLimitStep({
        windowHits: hits,
        dayKey,
        dayCount,
        nowMs: baseMs + i * 5000,
      });
      expect(res.info.allowed).toBe(true);
      hits = res.nextWindowHits;
      dayKey = res.nextDayKey;
      dayCount = res.nextDayCount;
    }

    // 6th call inside 2 minutes is blocked cleanly
    const blocked = evaluateRateLimitStep({
      windowHits: hits,
      dayKey,
      dayCount,
      nowMs: baseMs + 30_000,
    });
    expect(blocked.info.allowed).toBe(false);
    expect(blocked.info.limitReason).toBe("2m_burst");
    expect(blocked.info.remaining2m).toBe(0);

    // After > 2 minutes pass, burst window clears
    const recovered = evaluateRateLimitStep({
      windowHits: hits,
      dayKey,
      dayCount,
      nowMs: baseMs + 125_000,
    });
    expect(recovered.info.allowed).toBe(true);

    // Daily cap enforcement
    const dailyBlocked = evaluateRateLimitStep({
      windowHits: [],
      dayKey: "2026-12-11",
      dayCount: AI_RATE_LIMIT_DAILY_MAX,
      nowMs: baseMs + 300_000,
    });
    expect(dailyBlocked.info.allowed).toBe(false);
    expect(dailyBlocked.info.limitReason).toBe("daily_cap");
  });

  it("parses relative English and Romanian leave windows against reference date", () => {
    // Friday Dec 11, 2026 -> next week = Mon Dec 14 .. Fri Dec 18
    const friday = new Date("2026-12-11T09:00:00Z");

    const roNextWeek = parseLeaveFallback(
      "Vreau concediu săptămâna viitoare cu familia",
      friday
    );
    expect(roNextWeek.startDate).toBe("2026-12-14");
    expect(roNextWeek.endDate).toBe("2026-12-18");

    const enTomorrow = parseLeaveFallback("Sick leave tomorrow", friday);
    expect(enTomorrow.leaveType).toBe("medical");
    expect(enTomorrow.startDate).toBe("2026-12-12");

    const monday3Days = parseLeaveFallback("Need leave next monday for 3 days", friday);
    expect(monday3Days.startDate).toBe("2026-12-14");
    expect(monday3Days.endDate).toBe("2026-12-16");
  });

  it("updates employee record cleanly in state", () => {
    const seed = createSeedState();
    const target = seed.employees[0];
    const next = applyUpdateEmployee(seed, {
      ...target,
      monthlySalaryEur: target.monthlySalaryEur + 200,
      role: "Principal Engineer",
    });

    const updated = next.employees.find((e) => e.id === target.id);
    expect(updated?.monthlySalaryEur).toBe(target.monthlySalaryEur + 200);
    expect(updated?.role).toBe("Principal Engineer");
    expect(next.employees.length).toBe(seed.employees.length);
  });

  it("classifies upstream LLM provider errors accurately", () => {
    expect(classifyProviderError(new Error("Gemini HTTP 429"))).toBe("provider_quota");
    expect(classifyProviderError(new Error("OpenAI HTTP 402 quota exceeded"))).toBe(
      "provider_quota"
    );
    expect(classifyProviderError(new Error("Anthropic HTTP 401"))).toBe("provider_auth");
    expect(classifyProviderError(new Error("Gemini HTTP 403"))).toBe("provider_auth");
    expect(classifyProviderError(new Error("Gemini HTTP 503"))).toBe(
      "provider_unavailable"
    );
  });
});

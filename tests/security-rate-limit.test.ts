import { describe, expect, it } from "vitest";
import {
  AI_RATE_LIMIT_GLOBAL_DAILY_MAX,
  consumeAiRateLimit,
  consumeScopedRateLimit,
} from "../src/lib/ai/rate-limit";
import { validatePublicWebhookUrl } from "../src/lib/utils/security";

describe("Security hardening & global caps", () => {
  it("blocks private, loopback, metadata, and malformed webhook URLs (anti-SSRF)", () => {
    const blockedUrls = [
      "not-a-url",
      "ftp://hooks.slack.com/services/a/b",
      "https://user:pass@hooks.slack.com/services/a/b",
      "http://localhost:3000/api/health",
      "http://127.0.0.1:8080/hook",
      "http://169.254.169.254/latest/meta-data/",
      "http://10.0.0.5/internal",
      "http://172.16.0.12/admin",
      "http://192.168.1.50/webhook",
      "http://[::1]:3000/",
      "https://service.internal/webhook",
      "http://printer.local/api",
      "http://2130706433/",
    ];

    for (const url of blockedUrls) {
      const result = validatePublicWebhookUrl(url);
      expect(result.ok, `Expected SSRF URL to be blocked: ${url}`).toBe(false);
    }

    const allowedUrls = [
      "https://hooks.slack.com/services/T000/B000/XXXX",
      "https://discord.com/api/webhooks/123456/token",
      "https://webhook.site/example-id",
    ];

    for (const url of allowedUrls) {
      const result = validatePublicWebhookUrl(url);
      expect(result.ok, `Expected public URL to pass: ${url}`).toBe(true);
    }
  });

  it("enforces global daily AI cap across distributed client IPs", async () => {
    const testDayMs = Date.UTC(2032, 4, 15, 10, 0, 0);

    for (let i = 0; i < AI_RATE_LIMIT_GLOBAL_DAILY_MAX; i++) {
      const ipKey = `dist-ip-${Math.floor(i / 4)}`;
      const step = await consumeAiRateLimit(ipKey, testDayMs + i);
      expect(step.allowed).toBe(true);
    }

    // Even a brand-new IP is blocked once the global cap is hit
    const blocked = await consumeAiRateLimit("brand-new-ip-121", testDayMs + 1000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.limitReason).toBe("daily_cap");
  });

  it("enforces scoped daily caps for new workspace creation", async () => {
    const baseMs = Date.UTC(2032, 4, 16, 12, 0, 0);
    for (let i = 0; i < 4; i++) {
      const res = await consumeScopedRateLimit({
        key: "ws_new:test-client",
        burstMax: 4,
        dailyMax: 4,
        nowMs: baseMs + i * 100,
      });
      expect(res.allowed).toBe(true);
    }

    const fifth = await consumeScopedRateLimit({
      key: "ws_new:test-client",
      burstMax: 4,
      dailyMax: 4,
      nowMs: baseMs + 500,
    });
    expect(fifth.allowed).toBe(false);
    expect(fifth.limitReason).toBe("daily_cap");
  });
});

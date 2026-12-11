import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const DispatchSchema = z.object({
  webhookUrl: z.string().optional(),
  event: z.object({
    id: z.string(),
    channel: z.string(),
    recipient: z.string(),
    subject: z.string(),
    bodyPreview: z.string(),
    payloadJson: z.record(z.unknown()),
  }),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = DispatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ delivered: false, reason: "Invalid payload" }, { status: 400 });
    }

    const targetUrl =
      parsed.data.webhookUrl?.trim() || process.env.HR_OUTBOX_WEBHOOK_URL?.trim() || "";

    if (!targetUrl) {
      return NextResponse.json({ delivered: false, deliveryStatus: "logged_local" });
    }

    let urlObj: URL;
    try {
      urlObj = new URL(targetUrl);
    } catch {
      return NextResponse.json(
        { delivered: false, deliveryStatus: "failed", statusCode: 400 },
        { status: 400 }
      );
    }

    if (urlObj.protocol !== "https:" && urlObj.protocol !== "http:") {
      return NextResponse.json(
        { delivered: false, deliveryStatus: "failed", statusCode: 400 },
        { status: 400 }
      );
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(urlObj.toString(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: `[HR Autopilot] ${parsed.data.event.subject} — ${parsed.data.event.bodyPreview}`,
          ...parsed.data.event,
        }),
        signal: controller.signal,
      });
      return NextResponse.json({
        delivered: res.ok,
        deliveryStatus: res.ok ? "delivered" : "failed",
        statusCode: res.status,
      });
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return NextResponse.json({
      delivered: false,
      deliveryStatus: "failed",
      statusCode: 502,
    });
  }
}

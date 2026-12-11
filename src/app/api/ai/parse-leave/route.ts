import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { parseLeaveWithAi } from "@/lib/ai/client";
import { readAiConfigFromRequest } from "@/lib/ai/request-config";

const RequestSchema = z.object({
  rawText: z
    .string()
    .trim()
    .min(3, "Leave request text must be at least 3 characters.")
    .max(1000, "Leave request text must not exceed 1,000 characters."),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = RequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid leave request payload" },
        { status: 400 }
      );
    }

    const config = readAiConfigFromRequest(req);
    const result = await parseLeaveWithAi(parsed.data.rawText, config);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Failed to parse leave request." }, { status: 500 });
  }
}

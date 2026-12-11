import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { extractCandidateWithAi } from "@/lib/ai/client";
import { readAiConfigFromRequest } from "@/lib/ai/request-config";

const RequestSchema = z.object({
  rawText: z
    .string()
    .trim()
    .min(5, "Candidate notes or CV text must be at least 5 characters.")
    .max(
      20000,
      "Candidate CV text must not exceed 20,000 characters (approx. 3 A4 pages)."
    ),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = RequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid request payload" },
        { status: 400 }
      );
    }

    const config = readAiConfigFromRequest(req);
    const result = await extractCandidateWithAi(parsed.data.rawText, config);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Failed to parse candidate profile." }, { status: 500 });
  }
}

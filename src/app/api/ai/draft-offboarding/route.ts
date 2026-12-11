import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { draftOffboardingWithAi } from "@/lib/ai/client";
import { readAiConfigFromRequest } from "@/lib/ai/request-config";

const RequestSchema = z.object({
  employeeName: z.string().min(2),
  role: z.string().min(2),
  department: z.string().min(2),
  reason: z.string().min(2),
  lastWorkingDay: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  unusedLeaveDays: z.number().nonnegative(),
  totalSettlementEur: z.number().nonnegative(),
  notes: z.string().default(""),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = RequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid offboarding draft payload" },
        { status: 400 }
      );
    }

    const config = readAiConfigFromRequest(req);
    const result = await draftOffboardingWithAi(parsed.data, config);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Failed to generate offboarding summary." },
      { status: 500 }
    );
  }
}

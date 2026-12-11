import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { answerHrWithAi } from "@/lib/ai/client";
import { readAiConfigFromRequest } from "@/lib/ai/request-config";
import { HrAppStateSchema, LocaleSchema } from "@/lib/storage/types";
import { isSupabaseConfigured, loadSupabaseWorkspace } from "@/lib/storage/supabase-server";

const RequestSchema = z.object({
  question: z.string().trim().min(2).max(500),
  locale: LocaleSchema.default("en"),
  workspaceId: z.string().optional(),
  state: HrAppStateSchema.optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = RequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid Q&A request" },
        { status: 400 }
      );
    }

    let state = parsed.data.state;
    if (!state && isSupabaseConfigured()) {
      state = await loadSupabaseWorkspace(parsed.data.workspaceId);
    }
    if (!state) {
      return NextResponse.json({ error: "Workspace state is required." }, { status: 400 });
    }

    const config = readAiConfigFromRequest(req);
    const result = await answerHrWithAi(
      parsed.data.question,
      state,
      parsed.data.locale,
      config
    );
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Failed to answer HR question." }, { status: 500 });
  }
}

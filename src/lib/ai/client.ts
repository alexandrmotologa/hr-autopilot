import { z } from "zod";
import {
  AiEngineUsed,
  AiProviderChoice,
  ParsedCandidate,
  ParsedCandidateSchema,
  ParsedLeaveInput,
  ParsedLeaveInputSchema,
} from "../storage/types";
import { parseCandidateFallback, parseLeaveFallback } from "./fallback";

export interface AiRuntimeConfig {
  provider?: AiProviderChoice;
  apiKey?: string;
  model?: string;
}

interface ResolvedProvider {
  engine: Exclude<AiEngineUsed, "deterministic-fallback">;
  apiKey: string;
  model: string;
}

function resolveProvider(config?: AiRuntimeConfig): ResolvedProvider | null {
  const preferred =
    config?.provider && config.provider !== "auto"
      ? config.provider
      : ((process.env.HR_AI_PROVIDER as AiProviderChoice | undefined) ?? "auto");

  if (preferred === "deterministic") return null;

  const userKey = config?.apiKey?.trim();
  if (userKey && preferred !== "auto") {
    return {
      engine: preferred,
      apiKey: userKey,
      model:
        config?.model?.trim() ||
        (preferred === "openai"
          ? "gpt-4o-mini"
          : preferred === "anthropic"
            ? "claude-3-5-haiku-latest"
            : "gemini-2.0-flash"),
    };
  }

  if (preferred === "openai" || (preferred === "auto" && process.env.OPENAI_API_KEY)) {
    const key = userKey || process.env.OPENAI_API_KEY;
    if (key) {
      return {
        engine: "openai",
        apiKey: key,
        model: config?.model?.trim() || "gpt-4o-mini",
      };
    }
  }

  if (preferred === "anthropic" || (preferred === "auto" && process.env.ANTHROPIC_API_KEY)) {
    const key = userKey || process.env.ANTHROPIC_API_KEY;
    if (key) {
      return {
        engine: "anthropic",
        apiKey: key,
        model: config?.model?.trim() || "claude-3-5-haiku-latest",
      };
    }
  }

  if (preferred === "gemini" || (preferred === "auto" && process.env.GEMINI_API_KEY)) {
    const key = userKey || process.env.GEMINI_API_KEY;
    if (key) {
      return {
        engine: "gemini",
        apiKey: key,
        model: config?.model?.trim() || "gemini-2.0-flash",
      };
    }
  }

  return null;
}

function extractJsonBlock(raw: string): unknown {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : raw.trim();
  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
  }
  return JSON.parse(candidate);
}

async function callLlmJson<T>(
  resolved: ResolvedProvider,
  systemPrompt: string,
  userPrompt: string,
  schema: z.ZodType<T>
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);

  try {
    let rawText = "";

    if (resolved.engine === "openai") {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${resolved.apiKey}`,
        },
        body: JSON.stringify({
          model: resolved.model,
          temperature: 0.1,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}`);
      const json = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      rawText = json.choices?.[0]?.message?.content ?? "";
    } else if (resolved.engine === "anthropic") {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": resolved.apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: resolved.model,
          max_tokens: 700,
          temperature: 0.1,
          system: systemPrompt,
          messages: [{ role: "user", content: userPrompt }],
        }),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`Anthropic HTTP ${res.status}`);
      const json = (await res.json()) as {
        content?: Array<{ text?: string }>;
      };
      rawText = json.content?.[0]?.text ?? "";
    } else {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(resolved.model)}:generateContent?key=${encodeURIComponent(resolved.apiKey)}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [{ text: `${systemPrompt}\n\nINPUT:\n${userPrompt}` }],
            },
          ],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: "application/json",
          },
        }),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
      const json = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      rawText = json.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    }

    const parsedJson = extractJsonBlock(rawText);
    return schema.parse(parsedJson);
  } finally {
    clearTimeout(timer);
  }
}

export async function extractCandidateWithAi(
  rawText: string,
  config?: AiRuntimeConfig
): Promise<{ data: ParsedCandidate; engine: AiEngineUsed; fallbackReason?: string }> {
  const resolved = resolveProvider(config);
  if (!resolved) {
    return {
      data: parseCandidateFallback(rawText),
      engine: "deterministic-fallback",
    };
  }

  const systemPrompt = `You are an HR data extraction parser for NordicSoft Operations (domain @nordicsoft.md).
Return strictly valid JSON matching:
{
  "fullName": string,
  "email": string (corporate email @nordicsoft.md),
  "role": string,
  "department": "Engineering" | "Sales & Growth" | "Operations & Finance",
  "monthlySalaryEur": number,
  "startDate": "YYYY-MM-DD" (year 2026 if unspecified),
  "contractType": "Full-Time CIM" | "B2B Contractor",
  "skills": string[],
  "summaryEn": string,
  "summaryRo": string
}`;

  try {
    const data = await callLlmJson(resolved, systemPrompt, rawText, ParsedCandidateSchema);
    return { data, engine: resolved.engine };
  } catch (err) {
    return {
      data: parseCandidateFallback(rawText),
      engine: "deterministic-fallback",
      fallbackReason: err instanceof Error ? err.message : "LLM fallback",
    };
  }
}

export async function parseLeaveWithAi(
  rawText: string,
  config?: AiRuntimeConfig
): Promise<{ data: ParsedLeaveInput; engine: AiEngineUsed; fallbackReason?: string }> {
  const resolved = resolveProvider(config);
  if (!resolved) {
    return {
      data: parseLeaveFallback(rawText),
      engine: "deterministic-fallback",
    };
  }

  const systemPrompt = `Parse an English or Romanian leave request into strict JSON for planning year 2026.
Return strictly valid JSON matching:
{
  "startDate": "YYYY-MM-DD",
  "endDate": "YYYY-MM-DD",
  "leaveType": "annual" | "medical" | "unpaid" | "parental",
  "reason": string
}`;

  try {
    const data = await callLlmJson(resolved, systemPrompt, rawText, ParsedLeaveInputSchema);
    return { data, engine: resolved.engine };
  } catch (err) {
    return {
      data: parseLeaveFallback(rawText),
      engine: "deterministic-fallback",
      fallbackReason: err instanceof Error ? err.message : "LLM fallback",
    };
  }
}

export async function draftOffboardingWithAi(
  params: {
    employeeName: string;
    role: string;
    department: string;
    reason: string;
    lastWorkingDay: string;
    unusedLeaveDays: number;
    totalSettlementEur: number;
    notes: string;
  },
  config?: AiRuntimeConfig
): Promise<{
  handoverChecklistSummaryEn: string;
  handoverChecklistSummaryRo: string;
  engine: AiEngineUsed;
}> {
  const fallbackResult = {
    handoverChecklistSummaryEn: `Exit pack prepared for ${params.employeeName} (${params.role}, ${params.department}). Final working day ${params.lastWorkingDay}; ${params.unusedLeaveDays} unused leave days included in ${params.totalSettlementEur.toFixed(2)} EUR gross settlement.`,
    handoverChecklistSummaryRo: `Pachetul de plecare a fost pregătit pentru ${params.employeeName} (${params.role}, ${params.department}). Ultima zi de lucru ${params.lastWorkingDay}; ${params.unusedLeaveDays} zile de concediu nefolosite incluse în lichidarea de ${params.totalSettlementEur.toFixed(2)} EUR.`,
    engine: "deterministic-fallback" as const,
  };

  const resolved = resolveProvider(config);
  if (!resolved) return fallbackResult;

  const schema = z.object({
    handoverChecklistSummaryEn: z.string(),
    handoverChecklistSummaryRo: z.string(),
  });

  try {
    const res = await callLlmJson(
      resolved,
      "Write concise, factual English and Romanian HR offboarding handover summaries as JSON: { handoverChecklistSummaryEn, handoverChecklistSummaryRo }.",
      JSON.stringify(params),
      schema
    );
    return { ...res, engine: resolved.engine };
  } catch {
    return fallbackResult;
  }
}

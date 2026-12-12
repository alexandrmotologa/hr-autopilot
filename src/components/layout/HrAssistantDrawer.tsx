"use client";

import { useState } from "react";
import { Loader2, MessageCircleQuestion, Send, X } from "lucide-react";
import { RateLimitInfo } from "@/lib/ai/rate-limit";
import { answerHrQuestion } from "@/lib/domain/qa-assistant";
import { useEscapeClose } from "@/lib/hooks/useEscapeClose";
import { formatEngineLabel, humanizeEnumTokens, humanizeFactTag } from "@/lib/i18n/labels";
import { useHr } from "@/lib/storage/store";
import { AiNoticeReason } from "@/lib/storage/types";

interface HrAssistantDrawerProps {
  open: boolean;
  onClose: () => void;
}

interface ChatTurn {
  id: string;
  question: string;
  answer: string;
  factsUsed: string[];
  engine: string;
}

const MAX_QA_LENGTH = 500;

export function HrAssistantDrawer({ open, onClose }: HrAssistantDrawerProps) {
  const { state, dict, workspaceId, getAiHeaders, notifyRateLimit } = useHr();
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [turns, setTurns] = useState<ChatTurn[]>([]);

  useEscapeClose(open, onClose);

  if (!open) return null;

  const ask = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed || loading) return;
    if (trimmed.length > MAX_QA_LENGTH) {
      setErrorMsg(
        state.locale === "ro"
          ? `Întrebarea nu poate depăși ${MAX_QA_LENGTH} de caractere.`
          : `Question must not exceed ${MAX_QA_LENGTH} characters.`
      );
      return;
    }
    setErrorMsg(null);
    setLoading(true);
    setInput("");

    try {
      const res = await fetch("/api/ai/qa", {
        method: "POST",
        headers: getAiHeaders(),
        body: JSON.stringify({
          question: trimmed,
          locale: state.locale,
          workspaceId,
          state,
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          answer: string;
          factsUsed?: string[];
          engine?: string;
          rateLimited?: boolean;
          rateLimitInfo?: RateLimitInfo;
          noticeReason?: AiNoticeReason;
        };
        notifyRateLimit(json.rateLimited, json.rateLimitInfo, json.noticeReason);
        setTurns((prev) => [
          {
            id: `${Date.now()}-${prev.length}`,
            question: trimmed,
            answer: json.answer,
            factsUsed: json.factsUsed ?? [],
            engine: json.engine ?? "deterministic-fallback",
          },
          ...prev,
        ]);
        return;
      }
      if (res.status >= 400 && res.status < 500) {
        const errJson = (await res.json().catch(() => null)) as { error?: string } | null;
        setErrorMsg(
          errJson?.error ??
            (state.locale === "ro"
              ? "Întrebare invalidă (verifică lungimea maximă de 500 caractere)."
              : "Invalid question (check the 500-character limit).")
        );
        return;
      }
    } catch {
      // fallback offline
    } finally {
      setLoading(false);
    }

    const fallback = answerHrQuestion(trimmed, state, state.locale);
    setTurns((prev) => [
      {
        id: `${Date.now()}-${prev.length}`,
        question: trimmed,
        answer: fallback.answer,
        factsUsed: fallback.factsUsed,
        engine: "deterministic-fallback",
      },
      ...prev,
    ]);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/35"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hr-assistant-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="flex items-center gap-2">
            <MessageCircleQuestion className="h-5 w-5 text-[#2563EB] shrink-0" />
            <div>
              <h2 id="hr-assistant-title" className="text-base font-semibold text-[#0F172A]">
                {dict.assistant.title}
              </h2>
              <p className="text-xs text-[#475569]">{dict.assistant.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={dict.common.close}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4">
          <p className="text-xs font-medium text-[#475569]">
            {dict.assistant.quickPromptsLabel}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {dict.assistant.quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={loading}
                onClick={() => void ask(prompt)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-left text-xs font-medium text-[#0F172A] hover:bg-slate-100 whitespace-normal disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void ask(input);
          }}
          className="mt-4 space-y-1.5"
        >
          <div className="flex gap-2">
            <label htmlFor="hr-qa-input" className="sr-only">
              {dict.assistant.title}
            </label>
            <input
              id="hr-qa-input"
              type="text"
              maxLength={MAX_QA_LENGTH}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder={dict.assistant.placeholder}
              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
            <button
              type="submit"
              disabled={loading || input.trim().length < 2}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span>{dict.assistant.sendBtn}</span>
            </button>
          </div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#64748B]">
            <span className="truncate text-[#BE123C]">{errorMsg ?? ""}</span>
            <span className="font-mono-tabular shrink-0">
              {input.length}/{MAX_QA_LENGTH}
            </span>
          </div>
        </form>

        <div className="mt-4 flex-1 space-y-3 overflow-y-auto pr-1">
          {turns.map((turn) => (
            <div
              key={turn.id}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="font-medium text-[#0F172A]">{turn.question}</p>
                <span className="font-mono-tabular rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] text-slate-500 whitespace-nowrap shrink-0">
                  {formatEngineLabel(turn.engine, state.locale)}
                </span>
              </div>
              <p className="mt-1.5 leading-relaxed text-[#334155]">
                {humanizeEnumTokens(turn.answer, state.locale)}
              </p>
              {turn.factsUsed.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <span className="text-[11px] font-medium text-slate-500">
                    {dict.assistant.factsLabel}:
                  </span>
                  {turn.factsUsed.map((fact) => (
                    <span
                      key={fact}
                      className="font-mono-tabular rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] text-slate-600"
                    >
                      {humanizeFactTag(fact, state.locale)}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

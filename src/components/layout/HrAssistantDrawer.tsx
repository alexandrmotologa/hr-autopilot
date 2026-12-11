"use client";

import { useState } from "react";
import { MessageCircleQuestion, Send, X } from "lucide-react";
import { useHr } from "@/lib/storage/store";
import { answerHrQuestion } from "@/lib/domain/qa-assistant";

interface HrAssistantDrawerProps {
  open: boolean;
  onClose: () => void;
}

interface ChatTurn {
  id: string;
  question: string;
  answer: string;
  factsUsed: string[];
}

export function HrAssistantDrawer({ open, onClose }: HrAssistantDrawerProps) {
  const { state, dict } = useHr();
  const [input, setInput] = useState("");
  const [turns, setTurns] = useState<ChatTurn[]>([]);

  if (!open) return null;

  const ask = (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    const res = answerHrQuestion(trimmed, state, state.locale);
    setTurns((prev) => [
      {
        id: `${Date.now()}-${prev.length}`,
        question: trimmed,
        answer: res.answer,
        factsUsed: res.factsUsed,
      },
      ...prev,
    ]);
    setInput("");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/35"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hr-assistant-title"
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
                onClick={() => ask(prompt)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-left text-xs font-medium text-[#0F172A] hover:bg-slate-100 whitespace-normal"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
          className="mt-4 flex gap-2"
        >
          <label htmlFor="hr-qa-input" className="sr-only">
            {dict.assistant.title}
          </label>
          <input
            id="hr-qa-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={dict.assistant.placeholder}
            className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            <Send className="h-3.5 w-3.5" />
            <span>{dict.assistant.sendBtn}</span>
          </button>
        </form>

        <div className="mt-4 flex-1 space-y-3 overflow-y-auto pr-1">
          {turns.map((turn) => (
            <div
              key={turn.id}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm"
            >
              <p className="font-medium text-[#0F172A]">{turn.question}</p>
              <p className="mt-1.5 leading-relaxed text-[#334155]">{turn.answer}</p>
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
                      {fact}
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

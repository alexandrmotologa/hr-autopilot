"use client";

import { Bot, CheckCircle2, ShieldAlert, ShieldCheck, XCircle } from "lucide-react";
import { useHr } from "@/lib/storage/store";

export type HitlVariant =
  | "auto"
  | "human_gate"
  | "human_approved"
  | "human_rejected"
  | "system_rule";

export function HitlBadge({ variant }: { variant: HitlVariant }) {
  const { dict } = useHr();

  if (variant === "auto") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-[#ECFDF5] px-2.5 py-0.5 text-xs font-medium text-[#047857] whitespace-nowrap shrink-0">
        <Bot className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
        <span>{dict.badges.autoAi}</span>
      </span>
    );
  }

  if (variant === "human_gate") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-[#FFFBEB] px-2.5 py-0.5 text-xs font-medium text-[#B45309] whitespace-nowrap shrink-0">
        <ShieldAlert className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
        <span>{dict.badges.humanGate}</span>
      </span>
    );
  }

  if (variant === "human_approved") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-[#ECFDF5] px-2.5 py-0.5 text-xs font-medium text-[#047857] whitespace-nowrap shrink-0">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
        <span>{dict.badges.humanApproved}</span>
      </span>
    );
  }

  if (variant === "human_rejected") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-[#FFF1F2] px-2.5 py-0.5 text-xs font-medium text-[#BE123C] whitespace-nowrap shrink-0">
        <XCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
        <span>{dict.badges.humanRejected}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0">
      <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
      <span>{dict.badges.systemRule}</span>
    </span>
  );
}

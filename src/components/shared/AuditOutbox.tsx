"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Mail, MessageSquare, Webhook } from "lucide-react";
import { useHr } from "@/lib/storage/store";
import { HitlBadge, type HitlVariant } from "./HitlBadge";

function formatShortTime(iso: string): string {
  try {
    return new Date(iso).toISOString().slice(0, 16).replace("T", " ");
  } catch {
    return iso;
  }
}

export function AuditOutboxPanels() {
  const { state, dict } = useHr();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const actorVariant = (actor: string): HitlVariant => {
    if (actor === "AI_AUTOPILOT") return "auto";
    if (actor === "HUMAN_APPROVED") return "human_approved";
    if (actor === "HUMAN_REJECTED") return "human_rejected";
    return "system_rule";
  };

  return (
    <div id="audit-outbox" className="scroll-mt-28 grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Integration Outbox */}
      <section className="ui-card rounded-xl p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#0F172A]">{dict.dashboard.outboxTitle}</h2>
          <span className="font-mono-tabular rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-600 whitespace-nowrap shrink-0">
            {state.outbox.length}
          </span>
        </div>

        {state.outbox.length === 0 ? (
          <p className="text-sm text-[#475569]">{dict.dashboard.noOutbox}</p>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-label={dict.dashboard.outboxTitle}
            className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-lg"
          >
            {state.outbox.slice(0, 12).map((item) => {
              const isExpanded = expandedId === item.id;
              const ChannelIcon =
                item.channel === "slack"
                  ? MessageSquare
                  : item.channel === "email"
                    ? Mail
                    : Webhook;
              return (
                <div
                  key={item.id}
                  className="rounded-lg border border-slate-200 bg-slate-50/60 p-3 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium uppercase text-slate-700 whitespace-nowrap shrink-0">
                        <ChannelIcon className="h-3 w-3" strokeWidth={1.75} />
                        {item.channel}
                      </span>
                      <span className="font-mono-tabular text-xs text-[#475569] truncate">
                        {item.recipient}
                      </span>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap shrink-0 ${
                        item.deliveryStatus === "delivered"
                          ? "bg-[#ECFDF5] text-[#047857] border border-emerald-200"
                          : item.deliveryStatus === "failed"
                            ? "bg-[#FFF1F2] text-[#BE123C] border border-rose-200"
                            : "bg-slate-100 text-slate-700 border border-slate-200"
                      }`}
                    >
                      {item.deliveryStatus === "delivered"
                        ? dict.common.delivered
                        : item.deliveryStatus === "failed"
                          ? dict.common.failed
                          : dict.common.loggedLocal}
                    </span>
                  </div>
                  <p className="mt-1.5 font-medium text-[#0F172A]">
                    {state.locale === "ro" && item.subjectRo ? item.subjectRo : item.subject}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#475569]">
                    {state.locale === "ro" && item.bodyPreviewRo
                      ? item.bodyPreviewRo
                      : item.bodyPreview}
                  </p>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="font-mono-tabular text-[11px] text-slate-500">
                      {formatShortTime(item.timestamp)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : item.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:text-blue-700 whitespace-nowrap shrink-0"
                    >
                      <span>
                        {dict.common.payloadPreview}
                        <span className="sr-only"> {item.recipient}</span>
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                  {isExpanded && (
                    <pre className="font-mono-tabular mt-2 overflow-x-auto rounded-md border border-slate-200 bg-white p-2.5 text-[11px] leading-relaxed text-slate-800">
                      {JSON.stringify(item.payloadJson, null, 2)}
                    </pre>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Human & Autopilot Audit Trail */}
      <section className="ui-card rounded-xl p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#0F172A]">{dict.dashboard.auditTitle}</h2>
          <span className="font-mono-tabular rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-600 whitespace-nowrap shrink-0">
            {state.auditLog.length}
          </span>
        </div>

        {state.auditLog.length === 0 ? (
          <p className="text-sm text-[#475569]">{dict.dashboard.noAudit}</p>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-label={dict.dashboard.auditTitle}
            className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-lg"
          >
            {state.auditLog.slice(0, 14).map((ev) => (
              <div
                key={ev.id}
                className="rounded-lg border border-slate-200 bg-white p-3 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <HitlBadge variant={actorVariant(ev.actor)} />
                  <span className="font-mono-tabular text-[11px] text-slate-500 whitespace-nowrap shrink-0">
                    +{ev.minutesSaved} {dict.dashboard.minutesSavedShort}
                  </span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-[#0F172A]">
                  {state.locale === "ro" ? ev.summaryRo : ev.summaryEn}
                </p>
                <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-[#475569]">
                  <span>{ev.actorName}</span>
                  <span className="font-mono-tabular text-[11px]">
                    {formatShortTime(ev.timestamp)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

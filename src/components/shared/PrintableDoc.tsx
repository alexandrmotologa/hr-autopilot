"use client";

import { Download, Printer } from "lucide-react";
import { downloadTextFile } from "@/lib/utils/download";
import { useHr } from "@/lib/storage/store";

interface PrintableDocProps {
  title: string;
  filenameBase: string;
  content: string;
  kind: "offer" | "notice";
}

export function PrintableDoc({ title, filenameBase, content, kind }: PrintableDocProps) {
  const { dict, pushToast } = useHr();

  const printLabel =
    kind === "offer" ? dict.onboarding.printOffer : dict.offboarding.printNotice;

  const handlePrint = () => {
    pushToast({
      tone: "info",
      title: dict.feedback.docPrinted,
      description: title,
    });
    window.print();
  };

  const handleDownloadTxt = () => {
    downloadTextFile(`${filenameBase}.txt`, content);
    pushToast({
      tone: "success",
      title: dict.feedback.docDownloadedTxt,
      description: `${filenameBase}.txt`,
    });
  };

  const handleDownloadMd = () => {
    const md = `# ${title}\n\n\`\`\`text\n${content}\n\`\`\`\n`;
    downloadTextFile(`${filenameBase}.md`, md, "text/markdown;charset=utf-8");
    pushToast({
      tone: "success",
      title: dict.feedback.docDownloadedMd,
      description: `${filenameBase}.md`,
    });
  };

  return (
    <div className="space-y-3">
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-[#0F172A]">{title}</h3>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50 active:scale-[0.98] whitespace-nowrap shrink-0"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>{printLabel}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadTxt}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50 active:scale-[0.98] whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{dict.onboarding.downloadTxt}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadMd}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50 active:scale-[0.98] whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{dict.onboarding.downloadMd}</span>
          </button>
        </div>
      </div>

      <pre className="print-document font-mono-tabular whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-[#0F172A]">
        {content}
      </pre>
    </div>
  );
}

"use client";

/**
 * LegislationViewer – Side-panel document preview for a cited law article.
 * Renders an <iframe> when a real PDF URL is available, otherwise shows a
 * styled placeholder that simulates the official document.
 */

import { X, ScrollText, FileText } from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Public types ─────────────────────────────────────────────────────────────

export interface LegislationInfo {
  /** Arabic article number, e.g. "14" */
  articleNumber: string;
  /**
   * Full Arabic law reference including type prefix, e.g.
   * "قانون العمل الأردني" or "نظام ضريبة الدخل"
   */
  lawName: string;
  /** Optional direct PDF / web URL for the real document */
  url?: string;
}

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
  legislation: LegislationInfo;
  onClose: () => void;
  isRtl?: boolean;
}

export default function LegislationViewer({
  legislation,
  onClose,
  isRtl = false,
}: Props) {
  const bannerAr = `يعرض الآن: المادة ${legislation.articleNumber} - ${legislation.lawName}`;
  const bannerEn = `Viewing: Article ${legislation.articleNumber} – ${legislation.lawName}`;

  return (
    <div
      dir={isRtl ? "rtl" : "ltr"}
      className="flex h-full flex-col overflow-hidden rounded-xl bg-[#FAFAF7]"
      style={{ border: "2px solid #D2B48C" }}
    >
      {/* ── Panel header ──────────────────────────────────────────────── */}
      <div
        className="flex shrink-0 items-center gap-2 px-4 py-3"
        style={{ borderBottom: "1px solid #D2B48C", background: "#FAF3E8" }}
      >
        <ScrollText
          className="h-4 w-4 shrink-0"
          style={{ color: "#8B6914" }}
          aria-hidden="true"
        />
        <p className="flex-1 truncate text-xs font-semibold text-stone-700">
          {isRtl ? bannerAr : bannerEn}
        </p>
        <button
          onClick={onClose}
          aria-label={isRtl ? "إغلاق عارض المستند" : "Close document viewer"}
          title={isRtl ? "إغلاق" : "Close"}
          className="shrink-0 rounded-md p-1.5 transition-colors hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-300"
          style={{ color: "#C41E3A" }}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* ── Article identity banner ────────────────────────────────────── */}
      <div
        className="shrink-0 px-4 py-2 text-xs font-bold"
        style={{
          background: "#F5E6D3",
          color: "#7A4F1D",
          borderBottom: "1px solid #E8C99A",
        }}
      >
        {isRtl
          ? `المادة ${legislation.articleNumber} من ${legislation.lawName}`
          : `Article ${legislation.articleNumber} of the ${legislation.lawName}`}
      </div>

      {/* ── Document content area ──────────────────────────────────────── */}
      <div className="flex-1 overflow-auto bg-[#F8F5F0]">
        {legislation.url ? (
          <iframe
            src={legislation.url}
            title={isRtl ? bannerAr : bannerEn}
            className="h-full w-full border-0"
            sandbox="allow-same-origin allow-scripts"
          />
        ) : (
          <PlaceholderDocument legislation={legislation} isRtl={isRtl} />
        )}
      </div>
    </div>
  );
}

// ─── Placeholder document ─────────────────────────────────────────────────────

function PlaceholderDocument({
  legislation,
  isRtl,
}: {
  legislation: LegislationInfo;
  isRtl: boolean;
}) {
  const paragraphsAr = [
    `المادة ${legislation.articleNumber}`,
    `يُحدَّد نطاق تطبيق أحكام هذه المادة من ${legislation.lawName} وفقاً للأحكام العامة الواردة في الباب الأول من هذا القانون.`,
    `تسري أحكام هذه المادة على جميع الجهات والأشخاص المعنيين وفق التعريفات المُدرجة في المادة الأولى من هذا القانون.`,
    `لا يجوز تفسير نصوص هذه المادة بما يتعارض مع المبادئ الدستورية المعمول بها في المملكة الأردنية الهاشمية.`,
    `تُعدّ أيّ مخالفة لأحكام هذه المادة موجبةً للمسؤولية القانونية المقررة في باب الجزاءات المنصوص عليه في هذا القانون.`,
  ];

  const paragraphsEn = [
    `Article ${legislation.articleNumber}`,
    `The scope of Article ${legislation.articleNumber} of the ${legislation.lawName} is governed by the general provisions set forth in Chapter One of this Law.`,
    `The provisions of this Article shall apply to all entities and natural persons as defined in Article One hereof.`,
    `No interpretation of this Article may contravene the constitutional principles in force in the Hashemite Kingdom of Jordan.`,
    `Any violation of the provisions of this Article shall give rise to the legal liability prescribed in the Penalties Chapter of this Law.`,
  ];

  const paras = isRtl ? paragraphsAr : paragraphsEn;

  return (
    <div
      dir={isRtl ? "rtl" : "ltr"}
      className="flex min-h-full items-start justify-center p-4"
    >
      {/* Simulated PDF page */}
      <div
        className="w-full rounded-lg bg-white p-5 shadow-md"
        style={{ border: "1px solid #E8C99A", maxWidth: "360px" }}
      >
        {/* Official seal watermark */}
        <div className="mb-3 flex items-center justify-center opacity-30">
          <FileText className="h-8 w-8 text-stone-500" aria-hidden="true" />
        </div>

        <p className="mb-1 text-center text-[9px] uppercase tracking-widest text-stone-400">
          {isRtl
            ? "المملكة الأردنية الهاشمية – ديوان التشريع والرأي"
            : "Hashemite Kingdom of Jordan – Legislation Bureau"}
        </p>

        <div className="my-3" style={{ borderTop: "1px solid #D2B48C" }} />

        {paras.map((p, i) => (
          <p
            key={i}
            className={cn(
              "mb-3 leading-relaxed",
              i === 0
                ? "text-center text-sm font-bold text-stone-800"
                : "text-xs text-slate-700",
            )}
          >
            {p}
          </p>
        ))}

        <div className="my-3" style={{ borderTop: "1px solid #D2B48C" }} />

        <p className="text-center text-[9px] italic text-stone-400">
          {isRtl
            ? "هذا عرض توضيحي فقط — النص الرسمي يصدر في الجريدة الرسمية"
            : "Illustrative preview only — official text published in the Official Gazette"}
        </p>
      </div>
    </div>
  );
}

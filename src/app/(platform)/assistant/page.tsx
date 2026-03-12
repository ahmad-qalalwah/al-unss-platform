"use client";

/**
 * AI Legal Assistant (Chatbot) page.
 * Triple-pane layout:
 *   [Chat History sidebar] | [Chat panel] | [Legislation Viewer panel (slides in on citation click)]
 * In RTL the visual order is reversed: Viewer | Chat | History.
 */

import { useState, useRef, useEffect, useId, useCallback } from "react";
import { Send, Bot, User, Loader2, Plus, MessageSquare } from "lucide-react";
import ReactMarkdown from "react-markdown";

import ProtectedRoute        from "@/components/auth/ProtectedRoute";
import { useAuth }           from "@/contexts/AuthContext";
import { cn }                from "@/lib/utils";
import LegislationViewer, { type LegislationInfo } from "@/components/ui/LegislationViewer";
import type { ChatMessage, ReferenceDoc } from "@/types/api";

// ─── Mock responses ───────────────────────────────────────────────────────────

const MOCK_REFS: ReferenceDoc[] = [
  {
    id: "ref-001",
    titleAr: "قانون العمل الأردني – المادة 14",
    titleEn: "Labour Law – Article 14",
    excerpt: "Employer obligations regarding tax withholding for employees earning above the threshold…",
  },
  {
    id: "ref-002",
    titleAr: "قانون ضريبة الدخل – المادة 22",
    titleEn: "Income Tax Law – Article 22",
    excerpt: "Independent contractors operating under a registered entity are exempt from employer-side…",
  },
  {
    id: "ref-003",
    titleAr: "نظام حماية البيانات – المادة 7",
    titleEn: "Data Protection Regulation – Article 7",
    excerpt: "Personal data collected for service provision must not be retained beyond 24 months…",
  },
];

const BOT_REPLY = (question: string, lang: "ar" | "en"): ChatMessage => ({
  id:        `bot-${Date.now()}`,
  role:      "assistant",
  content:   lang === "ar"
    ? `**تحليل لسؤالك:** "${question}"\n\nبناءً على قاعدة المعرفة القانونية (GraphRAG)، تم التعرف على **تعارضٍ تشريعي** بين قانونين رئيسيين:\n\n1. **المادة 14 من قانون العمل الأردني** تُلزم صاحب العمل بالاستقطاع الضريبي على رواتب الموظفين.\n2. **المادة 22 من قانون ضريبة الدخل** تمنح إعفاءاتٍ للمقاولين المستقلين المسجلين رسمياً.\n\n> قد يُفضي هذا التعارض إلى **ازدواج في الالتزامات القانونية** ويُعرّض أصحاب العمل للمساءلة القانونية.\n\nالإجراء الموصى به: رفع الطلب إلى لجنة تنسيق السياسات للمراجعة والبت.`
    : `**Analysis for:** "${question}"\n\nBased on the GraphRAG knowledge graph, I have identified **2 relevant legislative nodes** in conflict:\n\n1. **Labour Law Art. 14(3)** mandates employer tax withholding.\n2. **Income Tax Law Art. 22** grants exemptions to independent contractors.\n\n> This creates a **critical conflict** that may expose employers to dual compliance obligations.\n\nRecommended action: Submit for review to the Policy Harmonization Committee.`,
  timestamp: new Date().toISOString(),
  references: MOCK_REFS,
});

// ─── Citation helpers ─────────────────────────────────────────────────────────

/**
 * Wraps Arabic legal citations of the form
 *   "المادة X من قانون|نظام|لائحة Y"
 * into custom citation Markdown links so ReactMarkdown can render them
 * as clickable elements.
 */
function preprocessCitations(content: string): string {
  return content.replace(
    /المادة\s+(\d+)\s+من\s+((قانون|نظام|لائحة|تعليمات)\s+(?:[\u0600-\u06FF]+(?:\s+[\u0600-\u06FF]+){0,4}))/g,
    (_match, num: string, fullLawName: string) =>
      `[📄 ${_match}](citation://${encodeURIComponent(num)}/${encodeURIComponent(fullLawName.trim())})`,
  );
}

// ─── Chat session history (Gemini-style) ───────────────────────────────────────────────────
const SESSION_GROUPS = [
  {
    groupAr: "اليوم",
    groupEn: "Today",
    sessions: [
      { id: "cs-1", titleAr: "تعارض قانون العمل مع ضريبة الدخل", titleEn: "Labour Law vs Income Tax Conflict" },
      { id: "cs-2", titleAr: "لوائح حماية البيانات الشخصية", titleEn: "Personal Data Protection Regulations" },
    ],
  },
  {
    groupAr: "أمس",
    groupEn: "Yesterday",
    sessions: [
      { id: "cs-3", titleAr: "متطلبات الترخيص التجاري", titleEn: "Commercial Licensing Requirements" },
    ],
  },
  {
    groupAr: "الأسبوع الماضي",
    groupEn: "Last Week",
    sessions: [
      { id: "cs-4", titleAr: "نظام المناطق الاقتصادية الخاصة", titleEn: "Special Economic Zones Regime" },
      { id: "cs-5", titleAr: "إجراءات تسجيل العقارات", titleEn: "Property Registration Procedures" },
      { id: "cs-6", titleAr: "قانون الشركات المحدودة المسؤولية", titleEn: "Limited Liability Companies Law" },
    ],
  },
];

// ─── Page ────────────────────────────────────────────────────────────────────

export default function AssistantPage() {
  const { user } = useAuth();
  const isRtl    = user?.preferredLang === "ar";
  const inputId  = useId();

  // ── Legislation viewer state ────────────────────────────────────────────
  const [selectedLegislation, setSelectedLegislation] = useState<LegislationInfo | null>(null);
  const [panelOpen, setPanelOpen]                     = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const openViewer = useCallback((info: LegislationInfo) => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    setSelectedLegislation(info);
    setPanelOpen(true);
  }, []);

  const closeViewer = useCallback(() => {
    setPanelOpen(false);
    closeTimerRef.current = setTimeout(() => setSelectedLegislation(null), 320);
  }, []);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);
  // ────────────────────────────────────────────────────────────────────────────

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id:        "welcome",
      role:      "assistant",
      content:   isRtl
        ? "مرحباً! أنا المساعد القانوني الذكي. كيف يمكنني مساعدتك في تحليل التشريعات الأردنية اليوم؟"
        : "Hello! I am your AI Legal Assistant powered by GraphRAG. Ask me about any Jordanian regulation, potential conflicts, or legal interpretations.",
      timestamp: new Date().toISOString(),
    },
  ]);
  const [input,    setInput]    = useState("");
  const [loading,  setLoading]  = useState(false);
  const [activeSessionId, setActiveSessionId] = useState<string | null>("cs-1");
  const bottomRef  = useRef<HTMLDivElement>(null);
  const inputRef   = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id:        `user-${Date.now()}`,
      role:      "user",
      content:   text,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    // Simulate network delay → in production, call api.assistant.chat(...)
    await new Promise((r) => setTimeout(r, 1500));
    setMessages((prev) => [...prev, BOT_REPLY(text, isRtl ? "ar" : "en")]);
    setLoading(false);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <ProtectedRoute requiredPermissions={["assistant.use"]}>
      {/*
       * Triple-pane layout (flex-row):
       *   DOM order  : [ChatHistory] [Chat] [LegislationViewer]
       *   RTL visual : [LegislationViewer] [Chat] [ChatHistory]
       */}
      <div className="flex h-[calc(100vh-4rem-3rem)] gap-4 overflow-hidden">

        {/* ── Chat History sidebar (RIGHT in RTL = first in DOM) ─────────────── */}
        <ChatHistorySidebar
          activeId={activeSessionId}
          onSelect={setActiveSessionId}
          onNew={() => {
            setActiveSessionId(null);
            setMessages([{
              id:        `welcome-${Date.now()}`,
              role:      "assistant",
              content:   isRtl
                ? "محادثة جديدة: كيف يمكنني مساعدتك في تحليل التشريعات الأردنية اليوم؟"
                : "New conversation: How can I assist you with Jordanian legislation today?",
              timestamp: new Date().toISOString(),
            }]);
          }}
          isRtl={isRtl}
        />

        {/* ── Chat panel ────────────────────────────────────────────────────────────────────── */}
        <div className="flex flex-1 flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-card">

          {/* Header */}
          <div className="flex items-center gap-3 border-b border-border px-5 py-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100">
              <Bot className="h-5 w-5 text-brand-700" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-800">
                {isRtl ? "المساعد القانوني الذكي" : "AI Legal Assistant"}
              </p>
              <p className="text-xs text-slate-500">
                GraphRAG · {isRtl ? "يعمل على أساس قاعدة المعرفة الأردنية" : "Powered by Jordanian Legal Knowledge Graph"}
              </p>
            </div>
            <span className="ms-auto flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Online
            </span>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto space-y-4 px-5 py-4">
            {messages.map((msg) => (
              <MessageBubble
                key={msg.id}
                msg={msg}
                isRtl={isRtl}
                onCitationClick={openViewer}
              />
            ))}
            {loading && <TypingIndicator />}
            <div ref={bottomRef} />
          </div>

          {/* Input area */}
          <div className="border-t border-border px-4 py-3">
            <div className="flex items-end gap-2 rounded-xl border border-border bg-surface-muted p-2 focus-within:border-brand-400 focus-within:ring-2 focus-within:ring-brand-100 transition">
              <label htmlFor={inputId} className="sr-only">
                {isRtl ? "اكتب سؤالك" : "Type your question"}
              </label>
              <textarea
                id={inputId}
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={isRtl ? "اسأل عن أي تشريع أو تعارض قانوني…" : "Ask about any law, conflict, or legal interpretation…"}
                className="flex-1 resize-none bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                style={{ maxHeight: "8rem", overflowY: "auto" }}
              />
              <button
                onClick={handleSend}
                disabled={!input.trim() || loading}
                aria-label={isRtl ? "إرسال" : "Send"}
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors",
                  input.trim() && !loading
                    ? "bg-brand-700 text-white hover:bg-brand-800"
                    : "bg-slate-200 text-slate-400 cursor-not-allowed"
                )}
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
            </div>
            <p className="mt-1.5 px-1 text-[10px] text-slate-400">
              {isRtl ? "اضغط Enter للإرسال • Shift+Enter لسطر جديد" : "Press Enter to send · Shift+Enter for new line"}
            </p>
          </div>
        </div>

        {/* ── Legislation Viewer panel (slides in from the end / left in RTL) ── */}
        <div
          className="hidden shrink-0 xl:block"
          style={{
            width:      panelOpen ? "22rem" : 0,
            opacity:    panelOpen ? 1      : 0,
            overflow:   "hidden",
            transition: "width 300ms cubic-bezier(0.4,0,0.2,1), opacity 250ms ease",
            minWidth:   0,
          }}
          aria-hidden={!panelOpen}
        >
          {/* Keep viewer mounted during close animation via selectedLegislation */}
          {selectedLegislation && (
            <div className="h-full w-[22rem]">
              <LegislationViewer
                legislation={selectedLegislation}
                onClose={closeViewer}
                isRtl={isRtl}
              />
            </div>
          )}
        </div>

      </div>
    </ProtectedRoute>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function MessageBubble({
  msg,
  isRtl,
  onCitationClick,
}: {
  msg:             ChatMessage;
  isRtl:           boolean;
  onCitationClick: (info: LegislationInfo) => void;
}) {
  const isUser = msg.role === "user";

  /**
   * Render Arabic citations as clickable links in assistant messages.
   * Plain user messages are rendered as-is.
   */
  const contentToRender = !isUser ? preprocessCitations(msg.content) : msg.content;

  /** Custom link renderer: intercepts citation:// URIs */
  const citationLinkRenderer = ({
    href,
    children,
  }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => {
    if (href?.startsWith("citation://")) {
      const [rawNum, rawLaw] = href.replace("citation://", "").split("/");
      const articleNumber    = decodeURIComponent(rawNum ?? "");
      const lawName          = decodeURIComponent(rawLaw ?? "");

      return (
        <button
          type="button"
          onClick={() => onCitationClick({ articleNumber, lawName })}
          title={isRtl ? "انقر لعرض المادة" : "Click to preview article"}
          className="inline-flex items-center gap-0.5 rounded bg-amber-50 px-1.5 py-0.5 text-xs font-semibold text-amber-800 underline underline-offset-2 decoration-dashed hover:bg-amber-100 transition-colors focus:outline-none focus:ring-2 focus:ring-amber-300"
          style={{ borderBottom: "1px solid #D2B48C" }}
        >
          {children}
        </button>
      );
    }
    // Fallback for normal links
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="underline hover:opacity-80"
      >
        {children}
      </a>
    );
  };

  return (
    <div className={cn("flex items-end gap-2", isUser && "flex-row-reverse")}>
      {/* Avatar */}
      <div
        className={cn(
          "flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
          isUser ? "bg-brand-700" : "bg-slate-200"
        )}
      >
        {isUser ? (
          <User className="h-4 w-4 text-white" />
        ) : (
          <Bot className="h-4 w-4 text-slate-600" />
        )}
      </div>

      {/* Bubble */}
      <div
        className={cn(
          "max-w-[75%] rounded-2xl px-4 py-2.5 text-sm",
          isUser
            ? "rounded-br-sm bg-brand-700 text-white"
            : "rounded-bl-sm border border-border bg-surface text-slate-800"
        )}
      >
        <div className="prose prose-sm max-w-none prose-p:text-inherit prose-headings:text-inherit prose-strong:text-inherit prose-code:text-inherit prose-blockquote:text-slate-500">
          <ReactMarkdown
            components={{
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              a: citationLinkRenderer as any,
            }}
          >
            {contentToRender}
          </ReactMarkdown>
        </div>
        <p className={cn("mt-1 text-[10px] opacity-60", isUser ? "text-end text-blue-100" : "text-slate-400")}>
          {new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </p>
      </div>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex items-end gap-2">
      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-200">
        <Bot className="h-4 w-4 text-slate-600" />
      </div>
      <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm border border-border bg-surface px-4 py-3">
        {[0, 150, 300].map((d) => (
          <span
            key={d}
            className="h-1.5 w-1.5 rounded-full bg-slate-400 animate-bounce"
            style={{ animationDelay: `${d}ms` }}
          />
        ))}
      </div>
    </div>
  );
}

// ─── Chat History Sidebar (Gemini-style) ────────────────────────────────────────────────
function ChatHistorySidebar({
  activeId,
  onSelect,
  onNew,
  isRtl,
}: {
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew:    () => void;
  isRtl:    boolean;
}) {
  return (
    <aside className="hidden xl:flex w-64 shrink-0 flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-card">

      {/* ── New Inquiry button ─────────────────────────────────────────── */}
      <div className="border-b border-border px-3 py-3">
        <button
          onClick={onNew}
          className="flex w-full items-center gap-2 rounded-lg bg-brand-700 px-3 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-800 active:bg-brand-900"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          {isRtl ? "استفسار جديد" : "New Inquiry"}
        </button>
      </div>

      {/* ── Section label ─────────────────────────────────────────────── */}
      <p className="select-none px-4 pb-1 pt-4 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
        {isRtl ? "عمليات بحث سابقة" : "Recent Inquiries"}
      </p>

      {/* ── Sessions grouped by date ─────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-2 pb-4">
        {SESSION_GROUPS.map((group) => (
          <div key={group.groupAr} className="mt-3">
            <p className="mb-1 px-2 text-[10px] font-medium text-slate-400">
              {isRtl ? group.groupAr : group.groupEn}
            </p>
            <ul className="space-y-0.5">
              {group.sessions.map((session) => (
                <li key={session.id}>
                  <button
                    onClick={() => onSelect(session.id)}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start text-xs transition-colors",
                      session.id === activeId
                        ? "bg-brand-50 font-medium text-brand-800"
                        : "text-slate-600 hover:bg-surface-subtle hover:text-slate-800",
                    )}
                  >
                    <MessageSquare
                      className={cn(
                        "h-3.5 w-3.5 shrink-0",
                        session.id === activeId ? "text-brand-600" : "text-slate-400"
                      )}
                      aria-hidden="true"
                    />
                    <span className="line-clamp-2 leading-snug">
                      {isRtl ? session.titleAr : session.titleEn}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </aside>
  );
}

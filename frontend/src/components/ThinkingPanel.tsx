import { useEffect, useRef, useState } from "react";
import { Brain, Check, ChevronDown, ChevronUp, Copy } from "lucide-react";
import { UI_COPY, type AppLanguage } from "../i18n";

interface ThinkingPanelProps {
  thinking: string | null;
  isOpen: boolean;
  onToggle: () => void;
  isStreaming?: boolean;
  statusMessage?: string | null;
  language?: AppLanguage;
}

export function ThinkingPanel({
  thinking,
  isOpen,
  onToggle,
  isStreaming = false,
  statusMessage = null,
  language = "en",
}: ThinkingPanelProps) {
  const copy = UI_COPY[language];
  const panelRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen && isStreaming && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [thinking, isOpen, isStreaming]);

  const handleToggle = () => {
    const next = !isOpen;
    onToggle();
    if (next) {
      requestAnimationFrame(() => {
        panelRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
        });
      });
    }
  };

  const handleCopy = async () => {
    if (!thinking || !thinking.trim()) return;
    try {
      await navigator.clipboard.writeText(thinking);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be blocked on insecure origins
    }
  };

  return (
    <section
      ref={panelRef}
      className="kavach-card rounded-2xl overflow-hidden"
    >
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={isOpen}
        className="w-full flex items-center justify-between px-4 sm:px-5 py-3.5 text-left bg-[#eff6fa] hover:bg-[#e5f1f6] transition"
      >
        <div className="flex items-center gap-2.5">
          <div className="h-7 w-7 rounded-lg bg-cyan-100 border border-cyan-200 flex items-center justify-center shrink-0">
            <Brain
              className={`h-4 w-4 text-cyan-800 ${
                isStreaming ? "animate-pulse" : ""
              }`}
            />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-[#082032]">
                {copy.thinkHeading}
              </span>
              {isStreaming ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-700 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  <span className="h-1.5 w-1.5 rounded-full bg-teal-300 animate-ping" />
                  {copy.thinkLiveBadge}
                </span>
              ) : (
                <span className="rounded-full bg-cyan-100 border border-cyan-200 px-2 py-0.5 text-[11px] font-semibold text-cyan-900">
                  {isOpen ? copy.thinkShow : copy.thinkExpand}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              {isOpen
                ? isStreaming
                  ? statusMessage ?? "Streaming live reasoning from Gemini..."
                  : "Scroll inside to inspect the model's reasoning process"
                : isStreaming
                ? "Live reasoning available — click Thinking to watch in real time"
                : "Hidden by default — click Thinking to view how the AI reasoned"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-semibold text-cyan-800 shrink-0">
          <span>{isOpen ? copy.thinkHide : copy.thinkHeading}</span>
          {isOpen ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </div>
      </button>

      {isOpen && (
        <div className="border-t border-cyan-950/20 bg-[#061826] text-sky-50 px-4 sm:px-5 py-3.5 space-y-2.5">
          {thinking && thinking.trim() && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-md bg-white/10 hover:bg-white/15 border border-white/15 px-2.5 py-1 text-[11px] font-semibold text-sky-50 transition"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-400" />
                    <span>{copy.copied}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>{copy.thinkCopy}</span>
                  </>
                )}
              </button>
            </div>
          )}

          <div
            ref={scrollRef}
            className="thin-scrollbar max-h-72 overflow-y-auto pr-2 space-y-2 text-xs sm:text-sm font-mono leading-relaxed whitespace-pre-wrap"
          >
            {thinking && thinking.trim() ? (
              <>
                {thinking}
                {isStreaming && (
                  <span className="inline-block w-2 h-4 ml-1 align-middle bg-teal-400 animate-pulse" />
                )}
              </>
            ) : isStreaming ? (
              <span className="text-slate-400">
                Waiting for Gemini thought stream...
              </span>
            ) : (
              <span className="text-slate-400">
                No model thought summary was emitted for this response. Review the
                Matched Risk Indicators above for the extracted evidence and safety checks.
              </span>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

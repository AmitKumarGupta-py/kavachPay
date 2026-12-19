import { useEffect, useState } from "react";
import {
  Copy,
  Check,
  PhoneCall,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  LifeBuoy,
  Lock,
} from "lucide-react";
import { RECOVERY_COPY } from "../data/recoveryGuide";
import { UI_COPY, type AppLanguage } from "../i18n";
import type { IncidentReportDraft } from "../types";
import { defangUrlsInText } from "../utils/urlSafety";

interface ReportDraftCardProps {
  draft: IncidentReportDraft;
  analysisId: string;
  language?: AppLanguage;
  onOpenRecoveryGuide?: () => void;
}

function normalizeAmountInput(raw: string): string {
  return raw
    .trim()
    .replace(/^(?:₹|rs\.?|inr)\s*/i, "")
    .trim();
}

export function ReportDraftCard({
  draft,
  analysisId,
  language = "en",
  onOpenRecoveryGuide,
}: ReportDraftCardProps) {
  const copy = UI_COPY[language];
  const rCopy = RECOVERY_COPY[language];

  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [builderOpen, setBuilderOpen] = useState(false);
  const [defangLinks, setDefangLinks] = useState(true);

  const [utr, setUtr] = useState("");
  const [amount, setAmount] = useState("");
  const [txDate, setTxDate] = useState("");
  const [bankApp, setBankApp] = useState("");

  useEffect(() => {
    setCopied(false);
    setCopyError(false);
    setUtr("");
    setAmount("");
    setTxDate("");
    setBankApp("");
    setBuilderOpen(false);
  }, [analysisId]);

  const cleanUtr = utr.trim();
  const cleanAmount = normalizeAmountInput(amount);
  const utrLooksNonStandard =
    cleanUtr.length > 0 && !/^\d{12}$/.test(cleanUtr.replace(/\s+/g, ""));

  const extraLines: string[] = [];
  if (cleanUtr) extraLines.push(`${rCopy.draftFieldLabels.utr}: ${cleanUtr}`);
  if (cleanAmount) extraLines.push(`${rCopy.draftFieldLabels.amount}: ₹${cleanAmount}`);
  if (txDate.trim()) extraLines.push(`${rCopy.draftFieldLabels.date}: ${txDate.trim()}`);
  if (bankApp.trim()) extraLines.push(`${rCopy.draftFieldLabels.bank}: ${bankApp.trim()}`);

  const baseBody = defangLinks ? defangUrlsInText(draft.body) : draft.body;
  const composedBody =
    extraLines.length > 0
      ? `${baseBody}\n\n${rCopy.draftSectionHeader}:\n${extraLines
          .map((l) => `- ${l}`)
          .join("\n")}`
      : baseBody;

  const fullText = `Helpline: ${draft.helpline}\n${copy.subjectLabel} ${draft.subject}\n\n${composedBody}`;

  const handleCopy = async () => {
    setCopyError(false);
    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyError(true);
    }
  };

  return (
    <section className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-gradient-to-r from-slate-900 to-slate-800 text-white px-4 sm:px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <PhoneCall className="h-4 w-4 text-rose-400 shrink-0" />
          <div>
            <h3 className="text-sm font-semibold">
              {copy.reportHeading} ({draft.helpline})
            </h3>
            <p className="text-xs text-slate-300">{copy.reportSub}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="tel:1930"
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white transition"
          >
            <PhoneCall className="h-3.5 w-3.5" />
            <span>{copy.call1930}</span>
          </a>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 px-3 py-1.5 text-xs font-semibold text-white transition"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span>{copy.copied}</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>{copy.copyDraft}</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-3.5">
        {copyError && (
          <p className="rounded-md bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs text-amber-800">
            {copy.clipboardBlockedMsg}
          </p>
        )}

        {/* Collapsible Victim Transaction Details Builder (local-only, never uploaded) */}
        <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/40 overflow-hidden">
          <button
            type="button"
            onClick={() => setBuilderOpen((prev) => !prev)}
            aria-expanded={builderOpen}
            className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-semibold text-indigo-950 hover:bg-indigo-50 transition"
          >
            <span className="flex items-center gap-1.5">
              <span>{rCopy.builderToggle}</span>
              {extraLines.length > 0 && (
                <span className="rounded-full bg-indigo-600 text-white px-2 py-0.5 text-[10px] font-bold">
                  +{extraLines.length}
                </span>
              )}
            </span>
            {builderOpen ? (
              <ChevronUp className="h-4 w-4 text-indigo-700 shrink-0" />
            ) : (
              <ChevronDown className="h-4 w-4 text-indigo-700 shrink-0" />
            )}
          </button>

          {builderOpen && (
            <div className="border-t border-indigo-200/70 bg-white p-3.5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600">
                    {rCopy.utrLabel}
                  </span>
                  <input
                    type="text"
                    maxLength={32}
                    value={utr}
                    onChange={(e) => setUtr(e.target.value)}
                    placeholder="e.g., 435412980123"
                    className={`w-full rounded-lg border px-3 py-1.5 text-xs font-mono text-slate-900 focus:outline-none focus:ring-1 ${
                      utrLooksNonStandard
                        ? "border-amber-400 focus:border-amber-500 focus:ring-amber-500"
                        : "border-slate-300 focus:border-indigo-600 focus:ring-indigo-600"
                    }`}
                  />
                  {utrLooksNonStandard && (
                    <span className="block text-[10px] text-amber-700 font-medium">
                      {copy.utrHint}
                    </span>
                  )}
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600">
                    {rCopy.amountLabel}
                  </span>
                  <input
                    type="text"
                    maxLength={24}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="e.g., 12,000"
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600">
                    {rCopy.dateLabel}
                  </span>
                  <input
                    type="text"
                    maxLength={40}
                    value={txDate}
                    onChange={(e) => setTxDate(e.target.value)}
                    placeholder="e.g., 19-Dec-2026 02:45 PM"
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600">
                    {rCopy.bankLabel}
                  </span>
                  <input
                    type="text"
                    maxLength={60}
                    value={bankApp}
                    onChange={(e) => setBankApp(e.target.value)}
                    placeholder="e.g., SBI / PhonePe"
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
                  <Lock className="h-3 w-3 text-emerald-600 shrink-0" />
                  <span>{rCopy.privacyNote}</span>
                </p>
                {extraLines.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setUtr("");
                      setAmount("");
                      setTxDate("");
                      setBankApp("");
                    }}
                    className="text-[11px] font-semibold text-rose-700 hover:underline"
                  >
                    {copy.clearDetails}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-slate-700">
            {copy.subjectLabel}{" "}
            <span className="font-normal text-slate-900">{draft.subject}</span>
          </p>
          <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={defangLinks}
              onChange={(e) => setDefangLinks(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
            />
            <span>{copy.defangLinksToggle}</span>
          </label>
        </div>
        <pre className="whitespace-pre-wrap select-all rounded-lg bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-800 font-mono leading-relaxed">
          {composedBody}
        </pre>

        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
          <a
            href="https://cybercrime.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1.5 font-medium text-slate-800 transition"
          >
            <span>cybercrime.gov.in</span>
            <ExternalLink className="h-3 w-3 text-slate-500" />
          </a>
          <a
            href="https://www.npci.org.in"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1.5 font-medium text-slate-800 transition"
          >
            <span>{rCopy.npciLinkLabel}</span>
            <ExternalLink className="h-3 w-3 text-slate-500" />
          </a>
          <a
            href="https://sancharsaathi.gov.in/sfc/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1.5 font-medium text-slate-800 transition"
          >
            <span>{copy.chakshuReport}</span>
            <ExternalLink className="h-3 w-3 text-slate-500" />
          </a>
          <a
            href="https://cms.rbi.org.in"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1.5 font-medium text-slate-800 transition"
          >
            <span>{rCopy.rbiLinkLabel}</span>
            <ExternalLink className="h-3 w-3 text-slate-500" />
          </a>
          {onOpenRecoveryGuide && (
            <button
              type="button"
              onClick={onOpenRecoveryGuide}
              className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 hover:bg-rose-100 px-2.5 py-1.5 font-semibold text-rose-800 transition"
            >
              <LifeBuoy className="h-3.5 w-3.5" />
              <span>{rCopy.openFullGuide}</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

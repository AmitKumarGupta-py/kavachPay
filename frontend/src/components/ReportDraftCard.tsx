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
  Plus,
  Trash2,
} from "lucide-react";
import { RECOVERY_COPY } from "../data/recoveryGuide";
import { UI_COPY, type AppLanguage } from "../i18n";
import type { IncidentReportDraft } from "../types";
import { defangUrlsInText } from "../utils/urlSafety";

interface ReportDraftCardProps {
  draft: IncidentReportDraft;
  analysisId: string;
  hasInvoice?: boolean;
  language?: AppLanguage;
  onOpenRecoveryGuide?: () => void;
}

interface TransactionRow {
  utr: string;
  amount: string;
  txDate: string;
  bankApp: string;
}

const EMPTY_ROW: TransactionRow = { utr: "", amount: "", txDate: "", bankApp: "" };

function normalizeAmountInput(raw: string): string {
  return raw
    .trim()
    .replace(/^(?:₹|rs\.?|inr)\s*/i, "")
    .trim();
}

export function ReportDraftCard({
  draft,
  analysisId,
  hasInvoice = false,
  language = "en",
  onOpenRecoveryGuide,
}: ReportDraftCardProps) {
  const copy = UI_COPY[language];
  const rCopy = RECOVERY_COPY[language];

  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [builderOpen, setBuilderOpen] = useState(false);
  const [defangLinks, setDefangLinks] = useState(true);
  const [rows, setRows] = useState<TransactionRow[]>([{ ...EMPTY_ROW }]);

  useEffect(() => {
    setCopied(false);
    setCopyError(false);
    setRows([{ ...EMPTY_ROW }]);
    setBuilderOpen(false);
  }, [analysisId]);

  const updateRow = (idx: number, field: keyof TransactionRow, value: string) => {
    setRows((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );
  };

  const filledBlocks: string[] = [];
  let totalLost = 0;
  let hasNumericAmount = false;

  rows.forEach((row, idx) => {
    const cleanUtr = row.utr.trim();
    const cleanAmount = normalizeAmountInput(row.amount);
    const numAmt = Number(cleanAmount.replace(/,/g, ""));
    if (cleanAmount && Number.isFinite(numAmt) && numAmt > 0) {
      totalLost += numAmt;
      hasNumericAmount = true;
    }
    const parts: string[] = [];
    if (cleanUtr) parts.push(`${rCopy.draftFieldLabels.utr}: ${cleanUtr}`);
    if (cleanAmount) parts.push(`${rCopy.draftFieldLabels.amount}: ₹${cleanAmount}`);
    if (row.txDate.trim()) parts.push(`${rCopy.draftFieldLabels.date}: ${row.txDate.trim()}`);
    if (row.bankApp.trim()) parts.push(`${rCopy.draftFieldLabels.bank}: ${row.bankApp.trim()}`);
    if (parts.length > 0) {
      const prefix = rows.length > 1 ? `Transaction #${idx + 1}: ` : "- ";
      filledBlocks.push(`${prefix}${parts.join(" | ")}`);
    }
  });

  if (filledBlocks.length > 1 && hasNumericAmount) {
    filledBlocks.push(`Total Reported Loss: ₹${totalLost.toLocaleString("en-IN")}`);
  }

  const baseBody = defangLinks ? defangUrlsInText(draft.body) : draft.body;
  const composedBody =
    filledBlocks.length > 0
      ? `${baseBody}\n\n${rCopy.draftSectionHeader}:\n${filledBlocks.join("\n")}`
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

        {/* Collapsible Multi-Transaction Victim Details Builder (local-only, never uploaded) */}
        <div className="no-print rounded-xl border border-indigo-200/80 bg-indigo-50/40 overflow-hidden">
          <button
            type="button"
            onClick={() => setBuilderOpen((prev) => !prev)}
            aria-expanded={builderOpen}
            className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-semibold text-indigo-950 hover:bg-indigo-50 transition"
          >
            <span className="flex items-center gap-1.5">
              <span>{rCopy.builderToggle}</span>
              {filledBlocks.length > 0 && (
                <span className="rounded-full bg-indigo-600 text-white px-2 py-0.5 text-[10px] font-bold">
                  {rows.length} tx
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
              {rows.map((row, idx) => {
                const cleanUtr = row.utr.trim();
                const utrWarn =
                  cleanUtr.length > 0 && !/^\d{12}$/.test(cleanUtr.replace(/\s+/g, ""));
                return (
                  <div
                    key={idx}
                    className="rounded-lg border border-slate-200 bg-slate-50/50 p-3 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-700">
                        Transaction #{idx + 1}
                      </span>
                      {rows.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setRows((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-800"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>{copy.removeLabel}</span>
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <label className="block space-y-1">
                        <span className="text-[11px] font-semibold text-slate-600">
                          {rCopy.utrLabel}
                        </span>
                        <input
                          type="text"
                          maxLength={32}
                          value={row.utr}
                          onChange={(e) => updateRow(idx, "utr", e.target.value)}
                          placeholder="e.g., 435412980123"
                          className={`w-full rounded-lg border bg-white px-3 py-1.5 text-xs font-mono text-slate-900 focus:outline-none focus:ring-1 ${
                            utrWarn
                              ? "border-amber-400 focus:border-amber-500 focus:ring-amber-500"
                              : "border-slate-300 focus:border-indigo-600 focus:ring-indigo-600"
                          }`}
                        />
                        {utrWarn && (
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
                          value={row.amount}
                          onChange={(e) => updateRow(idx, "amount", e.target.value)}
                          placeholder="e.g., 12,000"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
                        />
                      </label>

                      <label className="block space-y-1">
                        <span className="text-[11px] font-semibold text-slate-600">
                          {rCopy.dateLabel}
                        </span>
                        <input
                          type="text"
                          maxLength={40}
                          value={row.txDate}
                          onChange={(e) => updateRow(idx, "txDate", e.target.value)}
                          placeholder="e.g., 19-Dec-2026 02:45 PM"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
                        />
                      </label>

                      <label className="block space-y-1">
                        <span className="text-[11px] font-semibold text-slate-600">
                          {rCopy.bankLabel}
                        </span>
                        <input
                          type="text"
                          maxLength={60}
                          value={row.bankApp}
                          onChange={(e) => updateRow(idx, "bankApp", e.target.value)}
                          placeholder="e.g., SBI / PhonePe"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
                        />
                      </label>
                    </div>
                  </div>
                );
              })}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  {rows.length < 10 && (
                    <button
                      type="button"
                      onClick={() => setRows((prev) => [...prev, { ...EMPTY_ROW }])}
                      className="inline-flex items-center gap-1 rounded-md border border-indigo-300 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 text-[11px] font-semibold text-indigo-800 transition"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Add another transaction</span>
                    </button>
                  )}
                  <p className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
                    <Lock className="h-3 w-3 text-emerald-600 shrink-0" />
                    <span>{rCopy.privacyNote}</span>
                  </p>
                </div>
                {filledBlocks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setRows([{ ...EMPTY_ROW }])}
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
          {hasInvoice && (
            <a
              href="https://services.gst.gov.in/services/searchtp"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1.5 font-medium text-indigo-900 transition"
            >
              <span>Verify GSTIN (gst.gov.in)</span>
              <ExternalLink className="h-3 w-3 text-indigo-600" />
            </a>
          )}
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

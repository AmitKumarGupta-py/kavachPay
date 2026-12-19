import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Building2,
  CheckSquare,
  Clock,
  ExternalLink,
  Landmark,
  PhoneCall,
  Search,
  ShieldAlert,
  Smartphone,
  Square,
  X,
} from "lucide-react";
import {
  OFFICIAL_BANK_HELPLINES,
  OFFICIAL_UPI_DISPUTE_LINKS,
} from "../data/bankHelplines";
import { RECOVERY_COPY } from "../data/recoveryGuide";
import type { AppLanguage } from "../i18n";

const CHECKLIST_STORAGE_KEY = "kavachpay_recovery_checklist_v1";

function loadChecklistState(): Record<number, boolean> {
  try {
    const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const safe: Record<number, boolean> = {};
    for (const [k, v] of Object.entries(parsed)) {
      const idx = Number(k);
      if (Number.isInteger(idx) && idx >= 0 && idx < 20 && typeof v === "boolean") {
        safe[idx] = v;
      }
    }
    return safe;
  } catch {
    return {};
  }
}

function saveChecklistState(state: Record<number, boolean>): void {
  try {
    localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore private mode / storage quota restrictions
  }
}

interface RecoveryGuideModalProps {
  open: boolean;
  onClose: () => void;
  language: AppLanguage;
}

export function RecoveryGuideModal({
  open,
  onClose,
  language,
}: RecoveryGuideModalProps) {
  const copy = RECOVERY_COPY[language];
  const [checked, setChecked] = useState<Record<number, boolean>>(() =>
    loadChecklistState()
  );
  const [bankQuery, setBankQuery] = useState("");
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return undefined;
    previouslyFocusedRef.current = document.activeElement as HTMLElement | null;
    requestAnimationFrame(() => closeBtnRef.current?.focus());

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
      previouslyFocusedRef.current?.focus();
    };
  }, [open, onClose]);

  const toggleChecklistItem = (idx: number) => {
    setChecked((prev) => {
      const next = { ...prev, [idx]: !prev[idx] };
      saveChecklistState(next);
      return next;
    });
  };

  if (!open) return null;

  const readyCount = copy.checklistItems.reduce(
    (acc, _, i) => acc + (checked[i] ? 1 : 0),
    0
  );
  const filteredBanks = OFFICIAL_BANK_HELPLINES.filter((entry) =>
    entry.bank.toLowerCase().includes(bankQuery.trim().toLowerCase())
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recovery-guide-title"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto thin-scrollbar rounded-2xl bg-white shadow-2xl border border-slate-200 animate-fade-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 bg-gradient-to-r from-rose-700 via-rose-600 to-slate-900 px-5 py-4 text-white">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0 mt-0.5">
              <ShieldAlert className="h-5 w-5 text-white" />
            </div>
            <div>
              <h2
                id="recovery-guide-title"
                className="text-base sm:text-lg font-extrabold tracking-tight"
              >
                {copy.modalTitle}
              </h2>
              <p className="text-xs text-rose-100 mt-0.5">
                {copy.modalSubtitle}
              </p>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label={copy.closeLabel}
            className="rounded-lg bg-white/15 hover:bg-white/25 p-1.5 text-white transition shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-5">
          {/* Golden Hour 3-Step Card */}
          <section className="rounded-xl border-2 border-rose-200 bg-rose-50/75 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-rose-900">
                <Clock className="h-4 w-4 text-rose-600 shrink-0" />
                <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider">
                  {copy.goldenHourTitle}
                </h3>
              </div>
              <a
                href="tel:1930"
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 px-3 py-1.5 text-xs font-bold text-white transition shadow-xs"
              >
                <PhoneCall className="h-3.5 w-3.5" />
                <span>{copy.callNow1930}</span>
              </a>
            </div>
            <ol className="space-y-2">
              {copy.goldenHourSteps.map((step, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-xs sm:text-sm text-rose-950 leading-relaxed"
                >
                  <span className="h-5 w-5 rounded-full bg-rose-700 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </section>

          {/* Official Portals */}
          <section className="space-y-2.5">
            <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-900">
              {copy.portalsTitle}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {copy.portals.map((portal) => (
                <a
                  key={portal.href}
                  href={portal.href}
                  target={portal.external ? "_blank" : undefined}
                  rel={portal.external ? "noopener noreferrer" : undefined}
                  className="group rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-white hover:border-slate-300 hover:shadow-xs p-3.5 transition flex flex-col justify-between gap-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900 group-hover:text-indigo-700 transition">
                      {portal.name}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-bold text-slate-700 shrink-0">
                      {portal.badge}
                      {portal.external && <ExternalLink className="h-2.5 w-2.5" />}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {portal.purpose}
                  </p>
                </a>
              ))}
            </div>
          </section>

          {/* Official Bank Fraud Helplines Directory */}
          <section className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-slate-900">
                <Building2 className="h-4 w-4 text-indigo-700 shrink-0" />
                <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider">
                  {copy.bankHelplinesTitle} ({OFFICIAL_BANK_HELPLINES.length})
                </h3>
              </div>
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={bankQuery}
                  onChange={(e) => setBankQuery(e.target.value)}
                  placeholder="Search bank..."
                  className="rounded-lg border border-slate-300 bg-white pl-8 pr-3 py-1 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none w-44 sm:w-52"
                />
              </div>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {copy.bankHelplinesNote}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto thin-scrollbar pr-1">
              {filteredBanks.map((entry) => (
                <div
                  key={entry.bank}
                  className="rounded-xl border border-slate-200 bg-white p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">
                      {entry.bank}
                    </span>
                    <a
                      href={entry.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 text-[10px] font-mono text-indigo-700 hover:underline shrink-0"
                    >
                      <span>{entry.officialHost}</span>
                      <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    <a
                      href={`tel:${entry.fraudTel}`}
                      className="inline-flex items-center gap-1 font-semibold text-rose-700 hover:underline"
                    >
                      <PhoneCall className="h-3 w-3 shrink-0" />
                      <span>
                        {copy.fraudLineLabel}: {entry.fraudNumber}
                      </span>
                    </a>
                    <a
                      href={`tel:${entry.generalTel}`}
                      className="text-slate-600 hover:text-slate-900 hover:underline"
                    >
                      {copy.generalLineLabel}: {entry.generalNumber}
                    </a>
                  </div>
                </div>
              ))}
              {filteredBanks.length === 0 && (
                <p className="text-xs text-slate-500 col-span-full py-2">
                  No matching bank found — check the back of your debit/credit card or call 1930.
                </p>
              )}
            </div>

            <div className="pt-2 space-y-2">
              <div className="flex items-center gap-2 text-slate-900">
                <Smartphone className="h-4 w-4 text-purple-700 shrink-0" />
                <h4 className="text-xs font-bold uppercase tracking-wider">
                  UPI App Dispute &amp; NPCI DigiSaathi
                </h4>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {OFFICIAL_UPI_DISPUTE_LINKS.map((item) => (
                  <a
                    key={item.url}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg border border-purple-200/80 bg-purple-50/40 hover:bg-purple-50 p-2.5 text-xs transition flex flex-col gap-0.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-purple-950">{item.app}</span>
                      <ExternalLink className="h-3 w-3 text-purple-700 shrink-0" />
                    </div>
                    {item.helpline && (
                      <span className="font-mono text-[11px] font-semibold text-rose-700">
                        {item.helpline}
                      </span>
                    )}
                    <span className="text-[11px] text-slate-600">{item.note}</span>
                  </a>
                ))}
              </div>
            </div>
          </section>

          {/* Evidence Checklist */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-900">
                {copy.checklistTitle}
              </h3>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  readyCount === copy.checklistItems.length
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                {readyCount}/{copy.checklistItems.length} {copy.checklistReady}
              </span>
            </div>
            <ul className="space-y-1.5">
              {copy.checklistItems.map((item, idx) => {
                const done = Boolean(checked[idx]);
                return (
                  <li key={idx}>
                    <button
                      type="button"
                      onClick={() => toggleChecklistItem(idx)}
                      aria-pressed={done}
                      className={`w-full text-left flex items-start gap-2.5 rounded-lg border px-3 py-2 text-xs sm:text-sm transition ${
                        done
                          ? "bg-emerald-50/75 border-emerald-200 text-emerald-900 line-through opacity-80"
                          : "bg-white hover:bg-slate-50 border-slate-200 text-slate-700"
                      }`}
                    >
                      {done ? (
                        <CheckSquare className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                      ) : (
                        <Square className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                      )}
                      <span>{item}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* RBI Zero Liability */}
          <section className="rounded-xl border border-indigo-200 bg-indigo-50/55 p-4 space-y-2">
            <div className="flex items-center gap-2 text-indigo-950">
              <Landmark className="h-4 w-4 text-indigo-700 shrink-0" />
              <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider">
                {copy.rbiTitle}
              </h3>
            </div>
            <ul className="space-y-1.5 list-disc list-inside text-xs sm:text-sm text-indigo-950/90 leading-relaxed">
              {copy.rbiPoints.map((pt, idx) => (
                <li key={idx}>{pt}</li>
              ))}
            </ul>
          </section>

          {/* Recovery Scammers Warning */}
          <section className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-950">
            <AlertTriangle className="h-4 w-4 text-amber-700 mt-0.5 shrink-0" />
            <div>
              <p className="font-bold">{copy.warningTitle}</p>
              <p className="text-xs mt-0.5 leading-relaxed">{copy.warningBody}</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

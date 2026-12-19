import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckSquare,
  Clock,
  ExternalLink,
  Landmark,
  PhoneCall,
  ShieldAlert,
  Square,
  X,
} from "lucide-react";
import { RECOVERY_COPY } from "../data/recoveryGuide";
import type { AppLanguage } from "../i18n";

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
  const [checked, setChecked] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  const readyCount = copy.checklistItems.reduce(
    (acc, _, i) => acc + (checked[i] ? 1 : 0),
    0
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
                <span>Call 1930 Now</span>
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
                      onClick={() =>
                        setChecked((prev) => ({ ...prev, [idx]: !prev[idx] }))
                      }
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

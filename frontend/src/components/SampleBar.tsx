import {
  Sparkles,
  QrCode,
  Link2,
  PhoneIncoming,
  FileSpreadsheet,
  ShieldCheck,
  ArrowUpRight,
} from "lucide-react";
import { SAMPLE_SCENARIOS } from "../data/samples";
import { UI_COPY, type AppLanguage } from "../i18n";
import type { SampleScenario } from "../types";

interface SampleBarProps {
  language: AppLanguage;
  onSelectSample: (sample: SampleScenario) => void;
  disabled: boolean;
  activeSampleId?: string | null;
}

const SCENARIO_META: Record<
  string,
  {
    badgeClasses: string;
    hoverBorder: string;
    activeBorder: string;
    iconClasses: string;
    Icon: typeof QrCode;
  }
> = {
  "upi-pin-receive": {
    badgeClasses: "bg-rose-100 text-rose-800 border-rose-200",
    hoverBorder: "hover:border-rose-300 hover:bg-rose-50/40",
    activeBorder: "border-rose-500 bg-rose-50/60 ring-1 ring-rose-500/30",
    iconClasses: "text-rose-600",
    Icon: QrCode,
  },
  "sbi-kyc-phishing": {
    badgeClasses: "bg-amber-100 text-amber-800 border-amber-200",
    hoverBorder: "hover:border-amber-300 hover:bg-amber-50/40",
    activeBorder: "border-amber-500 bg-amber-50/60 ring-1 ring-amber-500/30",
    iconClasses: "text-amber-600",
    Icon: Link2,
  },
  "digital-arrest-vishing": {
    badgeClasses: "bg-purple-100 text-purple-800 border-purple-200",
    hoverBorder: "hover:border-purple-300 hover:bg-purple-50/40",
    activeBorder: "border-purple-500 bg-purple-50/60 ring-1 ring-purple-500/30",
    iconClasses: "text-purple-600",
    Icon: PhoneIncoming,
  },
  "doctored-invoice": {
    badgeClasses: "bg-indigo-100 text-indigo-800 border-indigo-200",
    hoverBorder: "hover:border-indigo-300 hover:bg-indigo-50/40",
    activeBorder: "border-indigo-500 bg-indigo-50/60 ring-1 ring-indigo-500/30",
    iconClasses: "text-indigo-600",
    Icon: FileSpreadsheet,
  },
  "legit-bank-alert": {
    badgeClasses: "bg-emerald-100 text-emerald-800 border-emerald-200",
    hoverBorder: "hover:border-emerald-300 hover:bg-emerald-50/40",
    activeBorder: "border-emerald-500 bg-emerald-50/60 ring-1 ring-emerald-500/30",
    iconClasses: "text-emerald-600",
    Icon: ShieldCheck,
  },
};

export function SampleBar({
  language,
  onSelectSample,
  disabled,
  activeSampleId = null,
}: SampleBarProps) {
  const copy = UI_COPY[language];
  return (
    <section
      aria-label="Sample fraud triage scenarios"
      className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm"
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-indigo-600" />
          <h2 className="text-sm font-semibold text-slate-900">
            {copy.sampleHeading}
          </h2>
        </div>
        <span className="text-xs text-slate-500 hidden sm:inline">
          {copy.sampleHint}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        {SAMPLE_SCENARIOS.map((sample) => {
          const localized = copy.sampleLabels[sample.id];
          const displayLabel = localized?.label ?? sample.label;
          const displayBadge = localized?.badge ?? sample.badge;
          const meta = SCENARIO_META[sample.id] ?? {
            badgeClasses: "bg-slate-100 text-slate-700 border-slate-200",
            hoverBorder: "hover:border-slate-300 hover:bg-slate-100",
            activeBorder: "border-slate-900 bg-slate-100",
            iconClasses: "text-slate-600",
            Icon: Sparkles,
          };
          const Icon = meta.Icon;
          const isActive = activeSampleId === sample.id;

          return (
            <button
              key={sample.id}
              type="button"
              disabled={disabled}
              onClick={() => onSelectSample(sample)}
              className={`group text-left rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed ${
                isActive
                  ? `${meta.activeBorder} shadow-sm`
                  : `border-slate-200 bg-slate-50/60 hover:-translate-y-0.5 hover:shadow-sm ${meta.hoverBorder}`
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClasses}`}
                >
                  <Icon className={`h-3 w-3 shrink-0 ${meta.iconClasses}`} />
                  {displayBadge}
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-slate-700 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />
              </div>

              <div className="space-y-1">
                <p className="text-xs font-bold text-slate-900 leading-snug">
                  {displayLabel}
                </p>
                <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                  {sample.localizedContent?.[language] ?? sample.content}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

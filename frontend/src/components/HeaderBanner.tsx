import { useEffect, useState } from "react";
import { ShieldCheck, AlertTriangle, PhoneCall, Activity, Languages, LifeBuoy, Sparkles, Type } from "lucide-react";
import { RECOVERY_COPY } from "../data/recoveryGuide";
import { LANGUAGE_OPTIONS, UI_COPY, type AppLanguage } from "../i18n";

export interface HealthLimits {
  maxTextChars?: number;
  maxUploadBytes?: number;
}

interface HeaderBannerProps {
  language: AppLanguage;
  onLanguageChange: (lang: AppLanguage) => void;
  onOpenRecoveryGuide?: () => void;
  onOpenQuickWizard?: () => void;
  elderMode?: boolean;
  onToggleElderMode?: () => void;
  onLimitsLoaded?: (limits: HealthLimits) => void;
}

interface HealthState {
  state: "checking" | "ready" | "degraded" | "offline";
  model?: string;
}

export function HeaderBanner({
  language,
  onLanguageChange,
  onOpenRecoveryGuide,
  onOpenQuickWizard,
  elderMode = false,
  onToggleElderMode,
  onLimitsLoaded,
}: HeaderBannerProps) {
  const copy = UI_COPY[language];
  const rCopy = RECOVERY_COPY[language];
  const [health, setHealth] = useState<HealthState>({ state: "checking" });

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    fetch("/health", { signal: controller.signal })
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) {
          setHealth({ state: "offline" });
          return;
        }
        const data = (await res.json()) as {
          status?: string;
          model?: string;
          api_key_configured?: boolean;
          max_text_chars?: number;
          max_upload_bytes?: number;
        };
        if (!active) return;
        if (
          onLimitsLoaded &&
          (typeof data.max_text_chars === "number" ||
            typeof data.max_upload_bytes === "number")
        ) {
          onLimitsLoaded({
            maxTextChars: data.max_text_chars,
            maxUploadBytes: data.max_upload_bytes,
          });
        }
        if (data.status === "ok" && data.api_key_configured) {
          setHealth({ state: "ready", model: data.model });
        } else {
          setHealth({ state: "degraded", model: data.model });
        }
      })
      .catch(() => {
        if (active) setHealth({ state: "offline" });
      });

    return () => {
      active = false;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <header className="no-print relative overflow-hidden bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 text-white border-b border-slate-800 shadow-sm">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl"
      />
      <div className="relative max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-5 flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-emerald-500/25 to-teal-500/10 border border-emerald-400/30 flex items-center justify-center shrink-0 shadow-inner">
              <ShieldCheck className="h-6 w-6 text-emerald-400" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                  KavachPay AI
                </h1>
                <span
                  title={
                    health.state === "ready"
                      ? `Connected to backend (${health.model ?? "Gemini"})`
                      : health.state === "degraded"
                      ? "Backend reachable, API key not configured"
                      : health.state === "offline"
                      ? "Backend unreachable — start FastAPI on port 8080 for local dev"
                      : "Checking engine status"
                  }
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    health.state === "ready"
                      ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-300"
                      : health.state === "degraded"
                      ? "bg-amber-500/15 border-amber-400/30 text-amber-200"
                      : health.state === "offline"
                      ? "bg-rose-500/15 border-rose-400/30 text-rose-200"
                      : "bg-slate-800 border-slate-700 text-slate-300"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      health.state === "ready"
                        ? "bg-emerald-400 animate-pulse"
                        : health.state === "degraded"
                        ? "bg-amber-400"
                        : health.state === "offline"
                        ? "bg-rose-400"
                        : "bg-slate-400 animate-pulse"
                    }`}
                  />
                  {health.state === "ready" ? (
                    <span>{copy.statusOnline}</span>
                  ) : health.state === "degraded" ? (
                    <span>{copy.statusFallback}</span>
                  ) : health.state === "offline" ? (
                    <span>{copy.statusOffline}</span>
                  ) : (
                    <span className="inline-flex items-center gap-1">
                      <Activity className="h-3 w-3" />
                      {copy.statusChecking}
                    </span>
                  )}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300">
                {copy.subtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-800/90 hover:bg-slate-800 border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-100 transition cursor-pointer"
              title="Switch UI, AI explanation, voice dictation & spoken alert language"
            >
              <Languages className="h-3.5 w-3.5 text-indigo-300 shrink-0" />
              <span className="sr-only">Language</span>
              <select
                aria-label="Select language"
                value={language}
                onChange={(e) => onLanguageChange(e.target.value as AppLanguage)}
                className="bg-transparent text-xs font-semibold text-white focus:outline-none cursor-pointer"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option
                    key={opt.code}
                    value={opt.code}
                    className="bg-slate-900 text-white"
                  >
                    {opt.nativeName} ({opt.englishName})
                  </option>
                ))}
              </select>
            </label>

            {onToggleElderMode && (
              <button
                type="button"
                onClick={onToggleElderMode}
                aria-pressed={elderMode}
                title="Toggle larger text & simplified family view"
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  elderMode
                    ? "bg-emerald-500/25 border-emerald-400/60 text-emerald-200"
                    : "bg-slate-800/90 hover:bg-slate-800 border-slate-700 text-slate-200"
                }`}
              >
                <Type className="h-3.5 w-3.5 shrink-0" />
                <span>{elderMode ? "Simple: ON" : "Simple Mode"}</span>
              </button>
            )}

            {onOpenQuickWizard && (
              <button
                type="button"
                onClick={onOpenQuickWizard}
                className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/40 px-3 py-1.5 text-xs font-semibold text-indigo-100 transition"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>Quick Check</span>
              </button>
            )}

            {onOpenRecoveryGuide && (
              <button
                type="button"
                onClick={onOpenRecoveryGuide}
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 px-3 py-1.5 text-xs font-semibold text-amber-200 transition"
              >
                <LifeBuoy className="h-3.5 w-3.5 shrink-0" />
                <span>{rCopy.triggerLabel}</span>
              </button>
            )}

            <a
              href="tel:1930"
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-600/90 hover:bg-rose-500 border border-rose-400/40 px-3 py-1.5 text-xs font-semibold text-white transition shadow-xs"
            >
              <PhoneCall className="h-3.5 w-3.5 shrink-0" />
              <span>{copy.helplineButton}</span>
            </a>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 rounded-lg bg-slate-800/75 border border-slate-700/80 px-3 py-1.5 text-xs font-medium text-amber-200/95">
          <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0" />
          <span>{copy.safetyBanner}</span>
        </div>
      </div>
    </header>
  );
}

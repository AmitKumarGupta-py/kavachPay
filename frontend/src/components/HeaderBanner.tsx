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
    <header className="no-print kavach-header relative overflow-hidden text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-20 h-72 w-72 rounded-full bg-teal-400/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-8 h-56 w-56 rounded-full bg-sky-400/10 blur-3xl"
      />
      <div className="relative max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-5 flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-teal-400/25 to-emerald-500/15 border border-teal-300/35 flex items-center justify-center shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
              <ShieldCheck className="h-6 w-6 text-teal-300" />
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
              <p className="text-xs sm:text-sm text-sky-100/80">
                {copy.subtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap lg:flex-nowrap items-center gap-1.5 sm:gap-2 shrink-0">
            <label
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 px-2.5 py-1.5 text-xs font-semibold text-white backdrop-blur-xs transition cursor-pointer whitespace-nowrap"
              title="Switch UI, AI explanation, voice dictation & spoken alert language"
            >
              <Languages className="h-3.5 w-3.5 text-teal-300 shrink-0" />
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
                    className="bg-[#082032] text-white"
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
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                  elderMode
                    ? "bg-teal-400/25 border-teal-300/60 text-teal-100"
                    : "bg-white/10 hover:bg-white/15 border-white/15 text-sky-50"
                }`}
              >
                <Type className="h-3.5 w-3.5 shrink-0" />
                <span>{elderMode ? "Simple: ON" : "Simple Mode"}</span>
              </button>
            )}

            {onOpenQuickWizard && !elderMode && (
              <button
                type="button"
                onClick={onOpenQuickWizard}
                className="inline-flex items-center gap-1.5 rounded-full bg-sky-400/20 hover:bg-sky-400/30 border border-sky-300/40 px-2.5 py-1.5 text-xs font-semibold text-sky-50 whitespace-nowrap transition"
              >
                <Sparkles className="h-3.5 w-3.5 text-sky-200 shrink-0" />
                <span>Quick Check</span>
              </button>
            )}

            {onOpenRecoveryGuide && (
              <button
                type="button"
                onClick={onOpenRecoveryGuide}
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/45 px-2.5 py-1.5 text-xs font-semibold text-amber-100 whitespace-nowrap transition"
              >
                <LifeBuoy className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                <span>{rCopy.triggerLabel}</span>
              </button>
            )}

            <a
              href="tel:1930"
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 border border-rose-300/40 px-3 py-1.5 text-xs font-bold text-white whitespace-nowrap transition shadow-[0_4px_14px_-4px_rgba(225,29,72,0.7)]"
            >
              <PhoneCall className="h-3.5 w-3.5 shrink-0" />
              <span>{copy.helplineButton}</span>
            </a>
          </div>
        </div>

        {elderMode ? (
          <div className="inline-flex items-center gap-2 rounded-lg bg-teal-500/20 border border-teal-300/40 px-3.5 py-2 text-xs sm:text-sm font-semibold text-teal-50">
            <ShieldCheck className="h-4 w-4 text-teal-300 shrink-0" />
            <span>Simple Mode is ON — bigger text, easy words, fewer buttons. Never share OTP or UPI PIN.</span>
          </div>
        ) : (
          <div className="inline-flex items-center gap-2 rounded-lg bg-[#04121d]/55 border border-teal-200/15 px-3 py-1.5 text-xs font-medium text-amber-100/95">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-300 shrink-0" />
            <span>{copy.safetyBanner}</span>
          </div>
        )}
      </div>
    </header>
  );
}

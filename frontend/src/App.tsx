import { useEffect, useRef, useState } from "react";
import {
  Brain,
  Clock,
  History,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  Trash2,
  UserPlus,
} from "lucide-react";
import {
  analyzeFile,
  analyzeFileStream,
  analyzeText,
  analyzeTextStream,
  HttpApiError,
} from "./api";
import { HeaderBanner, type HealthLimits } from "./components/HeaderBanner";
import {
  InputPanel,
  type InputTab,
  type VoiceSubMode,
} from "./components/InputPanel";
import { ResultDashboard } from "./components/ResultDashboard";
import { RecoveryGuideModal } from "./components/RecoveryGuideModal";
import { QuickWizardModal } from "./components/QuickWizardModal";
import { CameraQrModal } from "./components/CameraQrModal";
import { SampleBar } from "./components/SampleBar";
import { ThinkingPanel } from "./components/ThinkingPanel";
import { RECOVERY_COPY } from "./data/recoveryGuide";
import { SAMPLE_SCENARIOS } from "./data/samples";
import { UI_COPY, LANGUAGE_OPTIONS, getLanguageMeta, type AppLanguage } from "./i18n";
import type { AnalysisResponse, RiskCategory, SampleScenario } from "./types";
import { redactDigitsForHistory } from "./utils/urlSafety";
import {
  isValidPhoneDigits,
  loadTrustedContact,
  normalizePhoneDigits,
  saveTrustedContact,
  type TrustedFamilyContact,
} from "./utils/trustedContact";

const HISTORY_STORAGE_KEY = "kavachpay_session_history_v1";
const PRIVACY_MODE_KEY = "kavachpay_privacy_mode_v1";
const ELDER_MODE_KEY = "kavachpay_elder_mode_v1";
const LANGUAGE_STORAGE_KEY = "kavachpay_language_v1";
const MAX_HISTORY_ITEMS = 6;

interface ScanHistoryEntry {
  id: string;
  label: string;
  riskCategory: RiskCategory;
  timestamp: string;
  analyzedText: string | null;
  result: AnalysisResponse;
}

function loadSavedLanguage(): AppLanguage {
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved && LANGUAGE_OPTIONS.some((l) => l.code === saved)) {
      return saved as AppLanguage;
    }
  } catch {
    // Ignore storage errors
  }
  return "en";
}

function loadPrivacyMode(): boolean {
  try {
    return localStorage.getItem(PRIVACY_MODE_KEY) === "1";
  } catch {
    return false;
  }
}

function savePrivacyMode(enabled: boolean): void {
  try {
    localStorage.setItem(PRIVACY_MODE_KEY, enabled ? "1" : "0");
  } catch {
    // Ignore storage errors
  }
}

function loadSessionHistory(): ScanHistoryEntry[] {
  try {
    const raw = sessionStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, MAX_HISTORY_ITEMS) as ScanHistoryEntry[];
  } catch {
    return [];
  }
}

function saveSessionHistory(items: ScanHistoryEntry[]): void {
  try {
    sessionStorage.setItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify(items.slice(0, MAX_HISTORY_ITEMS))
    );
  } catch {
    // Ignore storage quota or private mode restrictions
  }
}

const HISTORY_PILL_STYLE: Record<
  RiskCategory,
  { badge: string; Icon: typeof ShieldAlert }
> = {
  HIGH_RISK: {
    badge: "border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100",
    Icon: ShieldAlert,
  },
  VERIFY_INDEPENDENTLY: {
    badge: "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100",
    Icon: ShieldQuestion,
  },
  SAFE_LOOKING: {
    badge: "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100",
    Icon: ShieldCheck,
  },
};

const STAGE_IDS = ["reading", "extracting", "rules_and_grounding"] as const;

export function App() {
  const [language, setLanguage] = useState<AppLanguage>(() => loadSavedLanguage());
  const copy = UI_COPY[language];

  const [activeTab, setActiveTab] = useState<InputTab>("text");
  const [textContent, setTextContent] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileContext, setFileContext] = useState("");
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioContext, setAudioContext] = useState("");
  const [voiceSubMode, setVoiceSubMode] = useState<VoiceSubMode>("dictate");
  const [verificationRequested, setVerificationRequested] = useState(true);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [activeSampleId, setActiveSampleId] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResponse | null>(null);
  const [analyzedText, setAnalyzedText] = useState<string | null>(null);
  const [liveThinking, setLiveThinking] = useState("");
  const [streamStatus, setStreamStatus] = useState<string | null>(null);
  const [streamStage, setStreamStage] = useState<string>("reading");
  const [thinkingOpen, setThinkingOpen] = useState(false);
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [quickWizardOpen, setQuickWizardOpen] = useState(false);
  const [cameraQrOpen, setCameraQrOpen] = useState(false);
  const [globalDragActive, setGlobalDragActive] = useState(false);
  const [elderMode, setElderMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(ELDER_MODE_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [elderToast, setElderToast] = useState<string | null>(null);
  const [trustedContact, setTrustedContact] = useState<TrustedFamilyContact | null>(
    () => loadTrustedContact()
  );
  const [editingFamily, setEditingFamily] = useState(false);
  const [familyNameInput, setFamilyNameInput] = useState(
    () => loadTrustedContact()?.name ?? ""
  );
  const [familyPhoneInput, setFamilyPhoneInput] = useState(
    () => loadTrustedContact()?.phone ?? ""
  );
  const [familyError, setFamilyError] = useState<string | null>(null);
  const [privacyMode, setPrivacyMode] = useState<boolean>(() =>
    loadPrivacyMode()
  );
  const [backendLimits, setBackendLimits] = useState<HealthLimits>({});
  const [history, setHistory] = useState<ScanHistoryEntry[]>(() =>
    loadPrivacyMode() ? [] : loadSessionHistory()
  );

  const abortRef = useRef<AbortController | null>(null);
  const resultSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const meta = getLanguageMeta(language);
    document.documentElement.lang = language;
    document.documentElement.dir = meta.dir ?? "ltr";
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      // Ignore storage errors
    }
  }, [language]);

  // Android PWA share_target prefill (never auto-runs analysis)
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const sharedParts = [
        params.get("shared_title"),
        params.get("shared_text"),
        params.get("shared_url"),
      ].filter((v): v is string => Boolean(v && v.trim()));
      if (sharedParts.length > 0) {
        setActiveTab("text");
        setTextContent(sharedParts.join("\n").slice(0, 12000));
        window.history.replaceState({}, "", window.location.pathname);
      }
    } catch {
      // Ignore URL parsing issues
    }
  }, []);

  // Window-wide drag-and-drop for screenshots/PDFs
  useEffect(() => {
    const onDragOver = (e: DragEvent) => {
      if (e.dataTransfer?.types?.includes("Files")) {
        e.preventDefault();
        setGlobalDragActive(true);
      }
    };
    const onDragLeave = (e: DragEvent) => {
      if (!e.relatedTarget) setGlobalDragActive(false);
    };
    const onDrop = (e: DragEvent) => {
      const file = e.dataTransfer?.files?.[0];
      setGlobalDragActive(false);
      if (!file) return;
      e.preventDefault();
      if (file.type.startsWith("audio/")) {
        setActiveTab("voice");
        setVoiceSubMode("audio");
        setAudioFile(file);
      } else {
        setActiveTab("file");
        setSelectedFile(file);
      }
    };
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, []);

  // Apply real root-level scaling & high-contrast styles on <html> so Tailwind rem units scale properly
  useEffect(() => {
    document.documentElement.classList.toggle("elder-mode", elderMode);
    if (elderMode) {
      setVerificationRequested(true);
    }
    return () => {
      document.documentElement.classList.remove("elder-mode");
    };
  }, [elderMode]);

  const toggleElderMode = () => {
    setElderMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(ELDER_MODE_KEY, next ? "1" : "0");
      } catch {
        // Ignore
      }
      setElderToast(
        next
          ? "Simple Mode ON — bigger text, easy words & fewer buttons."
          : "Simple Mode OFF — full technical view restored."
      );
      window.setTimeout(() => setElderToast(null), 2800);
      return next;
    });
  };

  const handleSaveTrustedContact = () => {
    const cleanName = familyNameInput.trim().slice(0, 40);
    const digits = normalizePhoneDigits(familyPhoneInput);
    if (!cleanName || !isValidPhoneDigits(digits)) {
      setFamilyError("Enter a name and a valid 10–15 digit phone number.");
      return;
    }
    const next: TrustedFamilyContact = { name: cleanName, phone: digits };
    saveTrustedContact(next);
    setTrustedContact(next);
    setFamilyError(null);
    setEditingFamily(false);
  };

  const handleClearTrustedContact = () => {
    saveTrustedContact(null);
    setTrustedContact(null);
    setFamilyNameInput("");
    setFamilyPhoneInput("");
    setFamilyError(null);
    setEditingFamily(false);
  };

  useEffect(() => {
    if (!loading) return undefined;
    const started = performance.now();
    setElapsedMs(0);
    const interval = window.setInterval(() => {
      setElapsedMs(performance.now() - started);
    }, 100);
    return () => window.clearInterval(interval);
  }, [loading]);

  const recordHistory = (
    data: AnalysisResponse,
    label: string,
    sourceText: string | null
  ) => {
    if (privacyMode) return;
    const redacted = redactDigitsForHistory(label);
    const entry: ScanHistoryEntry = {
      id: data.analysis_id,
      label: redacted.length > 36 ? `${redacted.slice(0, 36)}…` : redacted,
      riskCategory: data.risk_category,
      timestamp: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      analyzedText: sourceText,
      result: data,
    };
    setHistory((prev) => {
      const next = [entry, ...prev.filter((item) => item.id !== entry.id)].slice(
        0,
        MAX_HISTORY_ITEMS
      );
      saveSessionHistory(next);
      return next;
    });
  };

  const togglePrivacyMode = () => {
    setPrivacyMode((prev) => {
      const next = !prev;
      savePrivacyMode(next);
      if (next) {
        setHistory([]);
        saveSessionHistory([]);
      }
      return next;
    });
  };

  const beginRequest = (): AbortController => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError(null);
    setResult(null);
    setLiveThinking("");
    setStreamStage("reading");
    setThinkingOpen(false);
    return controller;
  };

  const scrollToResult = () => {
    requestAnimationFrame(() => {
      resultSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  };

  const handleCancel = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
    setStreamStatus(null);
  };

  const runTextAnalysis = async (
    content: string,
    verify: boolean,
    customLabel?: string
  ) => {
    const controller = beginRequest();
    setAnalyzedText(content);
    setStreamStatus(copy.analyzing);
    let streamProgressed = false;
    try {
      let data: AnalysisResponse;
      try {
        data = await analyzeTextStream(
          content,
          elderMode ? true : verify,
          {
            signal: controller.signal,
            onStatus: (stage, msg) => {
              streamProgressed = true;
              setStreamStage(stage);
              setStreamStatus(msg);
            },
            onThinkingDelta: (delta) => {
              streamProgressed = true;
              setLiveThinking((prev) => prev + delta);
            },
          },
          language,
          elderMode
        );
      } catch (streamErr) {
        if (
          controller.signal.aborted ||
          streamErr instanceof HttpApiError ||
          streamProgressed
        ) {
          throw streamErr;
        }
        setStreamStage("extracting");
        setStreamStatus("Retrying via standard response...");
        data = await analyzeText(
          content,
          elderMode ? true : verify,
          controller.signal,
          language,
          elderMode
        );
      }
      if (!controller.signal.aborted) {
        setResult(data);
        if (data.agent_thinking) {
          setLiveThinking((prev) => prev || data.agent_thinking || "");
        }
        recordHistory(
          data,
          customLabel ?? content.trim().split(/\s+/).slice(0, 5).join(" "),
          content
        );
        scrollToResult();
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(
        err instanceof Error ? err.message : "Failed to analyze text input."
      );
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
        setStreamStatus(null);
      }
    }
  };

  const runMediaAnalysis = async (
    targetFile: File,
    targetContext: string,
    statusMessage: string
  ) => {
    const controller = beginRequest();
    setAnalyzedText(null);
    setStreamStatus(statusMessage);
    let streamProgressed = false;
    try {
      let data: AnalysisResponse;
      try {
        data = await analyzeFileStream(
          targetFile,
          elderMode ? true : verificationRequested,
          targetContext,
          {
            signal: controller.signal,
            onStatus: (stage, msg) => {
              streamProgressed = true;
              setStreamStage(stage);
              setStreamStatus(msg);
            },
            onThinkingDelta: (delta) => {
              streamProgressed = true;
              setLiveThinking((prev) => prev + delta);
            },
          },
          language,
          elderMode
        );
      } catch (streamErr) {
        if (
          controller.signal.aborted ||
          streamErr instanceof HttpApiError ||
          streamProgressed
        ) {
          throw streamErr;
        }
        setStreamStage("extracting");
        setStreamStatus("Retrying via standard response...");
        data = await analyzeFile(
          targetFile,
          elderMode ? true : verificationRequested,
          targetContext,
          controller.signal,
          language,
          elderMode
        );
      }
      if (!controller.signal.aborted) {
        setResult(data);
        if (data.agent_thinking) {
          setLiveThinking((prev) => prev || data.agent_thinking || "");
        }
        recordHistory(data, targetFile.name, null);
        scrollToResult();
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(
        err instanceof Error ? err.message : "Failed to analyze uploaded artifact."
      );
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
        setStreamStatus(null);
      }
    }
  };

  const runFileAnalysis = async (qrPayloads?: string[]) => {
    if (!selectedFile) return;
    const qrBlock =
      qrPayloads && qrPayloads.length > 0
        ? `Decoded QR payload(s): ${qrPayloads.join(" | ")}`
        : "";
    const mergedContext = [fileContext.trim(), qrBlock].filter(Boolean).join("\n");
    await runMediaAnalysis(selectedFile, mergedContext, copy.analyzing);
  };

  const runAudioAnalysis = async (overrideFile?: File) => {
    const target = overrideFile ?? audioFile;
    if (!target) return;
    await runMediaAnalysis(
      target,
      audioContext || "Voice call recording / voicemail for vishing check",
      "Transcribing call audio & checking scam patterns..."
    );
  };

  const handleSelectSample = (sample: SampleScenario) => {
    setActiveSampleId(sample.id);
    if (sample.id === "digital-arrest-vishing") {
      setActiveTab("voice");
      setVoiceSubMode("dictate");
    } else {
      setActiveTab("text");
    }
    setTextContent(sample.content);
    setVerificationRequested(sample.verificationRecommended);
    setError(null);
  };

  const handleTextChange = (value: string) => {
    setActiveSampleId(null);
    setTextContent(value);
  };

  const handleSelectHistory = (entry: ScanHistoryEntry) => {
    if (loading) return;
    setError(null);
    setActiveSampleId(null);
    setResult(entry.result);
    setAnalyzedText(entry.analyzedText);
    setLiveThinking(entry.result.agent_thinking ?? "");
    if (entry.analyzedText) {
      setActiveTab("text");
      setTextContent(entry.analyzedText);
    }
    scrollToResult();
  };

  const handleClearHistory = () => {
    setHistory([]);
    saveSessionHistory([]);
  };

  const handleRetry = () => {
    if (
      (activeTab === "text" ||
        (activeTab === "voice" && voiceSubMode === "dictate")) &&
      textContent.trim()
    ) {
      void runTextAnalysis(textContent, verificationRequested);
    } else if (activeTab === "file" && selectedFile) {
      void runFileAnalysis();
    } else if (activeTab === "voice" && voiceSubMode === "audio" && audioFile) {
      void runAudioAnalysis();
    }
  };

  const activeStageIdx = Math.max(
    0,
    STAGE_IDS.findIndex((id) => id === streamStage)
  );
  const progressPercent = Math.round(
    ((activeStageIdx + 0.65) / STAGE_IDS.length) * 100
  );
  const showThinkingPanel = loading || Boolean(result) || Boolean(liveThinking);
  const thinkingText = result?.agent_thinking ?? (liveThinking || null);

  return (
    <div className="min-h-screen flex flex-col kavach-canvas">
      {globalDragActive && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[#061826]/65 backdrop-blur-xs">
          <div className="rounded-2xl border-2 border-dashed border-teal-400 bg-white px-8 py-6 text-center shadow-2xl">
            <p className="text-base font-bold text-[#082032]">Drop screenshot, PDF, or call audio anywhere</p>
            <p className="text-xs text-slate-500 mt-1">Never auto-runs until you click Analyze Risk</p>
          </div>
        </div>
      )}

      <HeaderBanner
        language={language}
        onLanguageChange={setLanguage}
        onOpenRecoveryGuide={() => setRecoveryOpen(true)}
        onOpenQuickWizard={() => setQuickWizardOpen(true)}
        elderMode={elderMode}
        onToggleElderMode={toggleElderMode}
        onLimitsLoaded={setBackendLimits}
      />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        {elderToast && (
          <div
            role="status"
            className="rounded-xl border border-teal-300 bg-teal-50 px-4 py-2.5 text-sm font-semibold text-[#064e3b] shadow-xs animate-fade-slide-up"
          >
            {elderToast}
          </div>
        )}

        {/* Local-Only Trusted Family Contact Setup (shown in Simple Mode) */}
        {elderMode && (
          <section className="kavach-card rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <PhoneCall className="h-5 w-5 text-emerald-700 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-[#082032]">
                    {trustedContact
                      ? `Trusted Family Contact: ${trustedContact.name} (${trustedContact.phone})`
                      : "Add a Trusted Family Contact (Optional)"}
                  </p>
                  <p className="text-xs text-slate-600">
                    Saved only on this phone — gives you a 1-tap Call &amp; WhatsApp button during a scam.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingFamily((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-300 bg-cyan-50 hover:bg-cyan-100 px-3.5 py-2 text-xs font-bold text-cyan-900 transition"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>{trustedContact ? "Edit" : "Add Contact"}</span>
                </button>
                {trustedContact && (
                  <button
                    type="button"
                    onClick={handleClearTrustedContact}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white hover:bg-rose-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:text-rose-700 transition"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>

            {editingFamily && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-200">
                <input
                  type="text"
                  maxLength={40}
                  value={familyNameInput}
                  onChange={(e) => setFamilyNameInput(e.target.value)}
                  placeholder="Name (e.g., Son / Daughter)"
                  className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#082032] focus:border-[#0b6477] focus:outline-none"
                />
                <input
                  type="tel"
                  maxLength={18}
                  value={familyPhoneInput}
                  onChange={(e) => setFamilyPhoneInput(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono text-[#082032] focus:border-[#0b6477] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleSaveTrustedContact}
                  className="rounded-xl kavach-btn-primary px-4 py-2.5 text-sm font-bold text-white transition"
                >
                  Save on This Device
                </button>
                {familyError && (
                  <p className="sm:col-span-3 text-xs font-semibold text-rose-700">
                    {familyError}
                  </p>
                )}
              </div>
            )}
          </section>
        )}

        {!elderMode && (
          <SampleBar
            language={language}
            onSelectSample={handleSelectSample}
            disabled={loading}
            activeSampleId={activeSampleId}
          />
        )}

        <InputPanel
          language={language}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          textContent={textContent}
          onTextChange={handleTextChange}
          selectedFile={selectedFile}
          onFileChange={setSelectedFile}
          fileContext={fileContext}
          onFileContextChange={setFileContext}
          audioFile={audioFile}
          onAudioFileChange={setAudioFile}
          audioContext={audioContext}
          onAudioContextChange={setAudioContext}
          voiceSubMode={voiceSubMode}
          onVoiceSubModeChange={setVoiceSubMode}
          verificationRequested={verificationRequested}
          onVerificationChange={setVerificationRequested}
          autoSpeak={autoSpeak}
          onAutoSpeakChange={setAutoSpeak}
          loading={loading}
          error={error}
          elderMode={elderMode}
          modalOpen={recoveryOpen || quickWizardOpen || cameraQrOpen}
          maxTextChars={backendLimits.maxTextChars}
          maxUploadBytes={backendLimits.maxUploadBytes}
          onLanguageChange={setLanguage}
          onOpenCameraQr={() => setCameraQrOpen(true)}
          onSubmitText={(overrideText) => {
            const payloadText = overrideText ?? textContent;
            const matchedSample = SAMPLE_SCENARIOS.find(
              (s) => s.id === activeSampleId
            );
            void runTextAnalysis(
              payloadText,
              verificationRequested,
              matchedSample
                ? copy.sampleLabels[matchedSample.id]?.label ?? matchedSample.label
                : undefined
            );
          }}
          onSubmitFile={(qrPayloads) => void runFileAnalysis(qrPayloads)}
          onSubmitAudio={(overrideFile) => void runAudioAnalysis(overrideFile)}
          onCancel={handleCancel}
          onRetry={handleRetry}
        />

        {/* Recent Session Scans Bar & Privacy Mode Toggle */}
        {!elderMode && (history.length > 0 || privacyMode) && (
          <section
            aria-label="Recent scans in this session"
            className="kavach-card rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2.5"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                <History className="h-3.5 w-3.5 text-slate-500" />
                {privacyMode ? copy.privacyModeOn : copy.recentScans}
              </span>
              {!privacyMode &&
                history.map((entry) => {
                  const style = HISTORY_PILL_STYLE[entry.riskCategory];
                  const Icon = style.Icon;
                  const isSelected = result?.analysis_id === entry.id;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      disabled={loading}
                      onClick={() => handleSelectHistory(entry)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition disabled:opacity-50 ${
                        style.badge
                      } ${isSelected ? "ring-2 ring-slate-900/20 font-semibold" : ""}`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span className="max-w-[160px] truncate">{entry.label}</span>
                      <span className="text-[10px] opacity-70">{entry.timestamp}</span>
                    </button>
                  );
                })}
            </div>
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={!privacyMode}
                  onChange={togglePrivacyMode}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                />
                <span>{copy.privacyModeLabel}</span>
              </label>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearHistory}
                  disabled={loading}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-rose-600 transition"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>{copy.clear}</span>
                </button>
              )}
            </div>
          </section>
        )}

        {/* Live Animated Pipeline Stepper */}
        {loading && (
          <section
            aria-label="Analysis progress"
            className="kavach-card rounded-2xl border-cyan-300/80 px-4 sm:px-5 py-4 space-y-3 animate-fade-slide-up"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <ol className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs font-semibold">
                {STAGE_IDS.map((stageId, idx) => {
                  const isDone = idx < activeStageIdx;
                  const isCurrent = idx === activeStageIdx;
                  return (
                    <li
                      key={stageId}
                      className={`inline-flex items-center gap-1.5 ${
                        isDone
                          ? "text-emerald-700"
                          : isCurrent
                          ? "text-cyan-900"
                          : "text-slate-400"
                      }`}
                    >
                      <span
                        className={`h-5 w-5 rounded-full inline-flex items-center justify-center text-[10px] font-bold ${
                          isDone
                            ? "bg-emerald-600 text-white"
                            : isCurrent
                            ? "bg-cyan-700 text-white animate-pulse"
                            : "bg-slate-200 text-slate-500"
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <span>{copy.stages[idx]}</span>
                    </li>
                  );
                })}
              </ol>

              <div className="flex items-center gap-2">
                {!elderMode && (
                  <button
                    type="button"
                    onClick={() => setThinkingOpen((prev) => !prev)}
                    className="inline-flex items-center gap-1 rounded-full bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 px-2.5 py-1 text-[11px] font-semibold text-cyan-900 transition"
                  >
                    <Brain className="h-3 w-3" />
                    <span>{thinkingOpen ? copy.hideThinking : copy.watchLiveThinking}</span>
                  </button>
                )}
                <span className="inline-flex items-center gap-1 text-xs font-mono text-slate-500">
                  <Clock className="h-3.5 w-3.5" />
                  {(elapsedMs / 1000).toFixed(1)}s
                </span>
              </div>
            </div>

            <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#084d62] via-[#0e7490] to-emerald-500 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {streamStatus && (
              <p className="text-xs text-slate-600">{streamStatus}</p>
            )}
          </section>
        )}

        {/* Result Cockpit & Thinking Panel */}
        <div ref={resultSectionRef} className="space-y-5 scroll-mt-4">
          {result && (
            <ResultDashboard
              result={result}
              analyzedText={analyzedText}
              autoSpeak={autoSpeak}
              elderMode={elderMode}
              trustedContact={trustedContact}
              language={language}
              onOpenRecoveryGuide={() => setRecoveryOpen(true)}
              onReanalyzeTranscript={(edited) => {
                setActiveTab("text");
                setTextContent(edited);
                void runTextAnalysis(edited, verificationRequested);
              }}
            />
          )}

          {showThinkingPanel && !elderMode && (
            <ThinkingPanel
              thinking={thinkingText}
              isOpen={thinkingOpen}
              onToggle={() => setThinkingOpen((prev) => !prev)}
              isStreaming={loading}
              statusMessage={streamStatus}
              language={language}
            />
          )}
        </div>
      </main>

      <footer className="mt-8 border-t border-[#d5e2eb] bg-white/85 backdrop-blur-xs">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-slate-500">
          <p className="font-medium text-[#082032]/75">
            {copy.footerTagline}
          </p>
          <div className="flex flex-wrap items-center gap-3 font-semibold">
            <button
              type="button"
              onClick={() => setRecoveryOpen(true)}
              className="text-cyan-800 hover:text-cyan-950 transition"
            >
              {RECOVERY_COPY[language].modalTitle}
            </button>
            <a
              href="tel:1930"
              className="text-rose-700 hover:text-rose-800 transition"
            >
              Helpline 1930
            </a>
            <a
              href="https://cybercrime.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-600 hover:text-slate-900 transition"
            >
              cybercrime.gov.in
            </a>
            <a
              href="https://www.npci.org.in"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-600 hover:text-slate-900 transition"
            >
              npci.org.in
            </a>
            <a
              href="https://cms.rbi.org.in"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-600 hover:text-slate-900 transition"
            >
              cms.rbi.org.in
            </a>
            <a
              href="https://sancharsaathi.gov.in/sfc/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-600 hover:text-slate-900 transition"
            >
              Chakshu Portal
            </a>
          </div>
        </div>
      </footer>

      <RecoveryGuideModal
        open={recoveryOpen}
        onClose={() => setRecoveryOpen(false)}
        language={language}
      />

      <QuickWizardModal
        open={quickWizardOpen}
        onClose={() => setQuickWizardOpen(false)}
        onOpenRecoveryGuide={() => setRecoveryOpen(true)}
      />

      <CameraQrModal
        open={cameraQrOpen}
        onClose={() => setCameraQrOpen(false)}
        onDetected={(payload) => {
          setActiveTab("text");
          setTextContent(payload.slice(0, backendLimits.maxTextChars ?? 12000));
        }}
      />
    </div>
  );
}

export default App;

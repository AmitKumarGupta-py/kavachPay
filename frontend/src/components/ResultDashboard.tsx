import { useEffect, useMemo, useRef, useState } from "react";
import {
  ShieldAlert,
  ShieldQuestion,
  ShieldCheck,
  CheckCircle2,
  FileWarning,
  Globe,
  ExternalLink,
  HelpCircle,
  ArrowRight,
  Info,
  PhoneCall,
  AlertTriangle,
  Share2,
  Check,
  Download,
  Highlighter,
  Square,
  CheckSquare,
  Filter,
  Volume2,
  VolumeX,
  AudioLines,
  LifeBuoy,
  Copy,
  ImageDown,
  Printer,
  Edit3,
  Sparkles,
  Ban,
  ChevronDown,
  ChevronUp,
  KeyRound,
  QrCode,
  PhoneOff,
} from "lucide-react";
import { synthesizeSpeechTts } from "../api";
import type {
  AnalysisResponse,
  IndicatorSeverity,
  RiskCategory,
  RuleIndicator,
} from "../types";
import { RECOVERY_COPY } from "../data/recoveryGuide";
import { UI_COPY, getLanguageMeta, type AppLanguage } from "../i18n";
import { downloadAlertPosterPng } from "../utils/alertPoster";
import {
  buildTelHref,
  buildWhatsAppAlertHref,
  type TrustedFamilyContact,
} from "../utils/trustedContact";
import { extractUpiLinks } from "../utils/upiParser";
import {
  defangUrlsInText,
  isOfficialIndianHost,
  parseSafeHttpUrl,
} from "../utils/urlSafety";
import { ReportDraftCard } from "./ReportDraftCard";

interface ResultDashboardProps {
  result: AnalysisResponse;
  analyzedText?: string | null;
  autoSpeak?: boolean;
  elderMode?: boolean;
  trustedContact?: TrustedFamilyContact | null;
  language?: AppLanguage;
  onOpenRecoveryGuide?: () => void;
  onReanalyzeTranscript?: (editedText: string) => void;
}

const CATEGORY_STYLES: Record<
  RiskCategory,
  {
    outer: string;
    topBar: string;
    headline: string;
    actionCallout: string;
    actionText: string;
    chip: string;
    Icon: typeof ShieldAlert;
  }
> = {
  HIGH_RISK: {
    outer: "border-2 border-rose-500/90 bg-gradient-to-b from-rose-50 to-white shadow-[0_12px_30px_-16px_rgba(190,18,60,0.35)]",
    topBar: "bg-gradient-to-r from-[#881337] via-rose-700 to-rose-600 text-white",
    headline: "STOP — LIKELY SCAM (DO NOT PAY OR SHARE)",
    actionCallout: "bg-rose-100/90 border-rose-300 text-rose-950",
    actionText:
      "Do NOT enter UPI PIN, scan QR, share OTP, or click links. If money was sent, call 1930 immediately.",
    chip: "bg-white hover:bg-rose-50 border-rose-300 text-rose-900",
    Icon: ShieldAlert,
  },
  VERIFY_INDEPENDENTLY: {
    outer: "border-2 border-amber-500/90 bg-gradient-to-b from-amber-50 to-white shadow-[0_12px_30px_-16px_rgba(180,83,9,0.28)]",
    topBar: "bg-gradient-to-r from-[#92400e] via-amber-600 to-amber-500 text-white",
    headline: "PAUSE — VERIFY BEFORE ACTING",
    actionCallout: "bg-amber-100/90 border-amber-300 text-amber-950",
    actionText:
      "Do NOT use links or phone numbers from this message. Open your official bank/UPI app directly to check.",
    chip: "bg-white hover:bg-amber-50 border-amber-300 text-amber-900",
    Icon: ShieldQuestion,
  },
  SAFE_LOOKING: {
    outer: "border-2 border-emerald-500/90 bg-gradient-to-b from-emerald-50 to-white shadow-[0_12px_30px_-16px_rgba(4,120,87,0.26)]",
    topBar: "bg-gradient-to-r from-[#065f46] via-emerald-700 to-teal-600 text-white",
    headline: "LOOKS SAFE — NO SCAM SIGNALS FOUND",
    actionCallout: "bg-emerald-100/90 border-emerald-300 text-emerald-950",
    actionText:
      "No known scam triggers detected. Still confirm unrecognized transactions directly inside your official bank app.",
    chip: "bg-white hover:bg-emerald-50 border-emerald-300 text-emerald-900",
    Icon: ShieldCheck,
  },
};

const SEVERITY_BADGE: Record<IndicatorSeverity, string> = {
  high: "bg-rose-100 text-rose-800 border-rose-200",
  medium: "bg-amber-100 text-amber-800 border-amber-200",
  low: "bg-slate-100 text-slate-700 border-slate-200",
};

const SEVERITY_ACCENT: Record<IndicatorSeverity, string> = {
  high: "border-l-4 border-l-rose-500",
  medium: "border-l-4 border-l-amber-500",
  low: "border-l-4 border-l-slate-400",
};

const SEVERITY_HIGHLIGHT: Record<IndicatorSeverity, string> = {
  high: "bg-rose-200/80 text-rose-950 border-b-2 border-rose-500 hover:bg-rose-300/80",
  medium:
    "bg-amber-200/80 text-amber-950 border-b-2 border-amber-500 hover:bg-amber-300/80",
  low: "bg-slate-200/80 text-slate-900 border-b-2 border-slate-400 hover:bg-slate-300/80",
};

const GROUNDING_STATUS_CLASS: Record<string, string> = {
  corroborated: "bg-emerald-100 text-emerald-800 border-emerald-200",
  not_independently_confirmed: "bg-amber-100 text-amber-800 border-amber-200",
  unavailable: "bg-slate-100 text-slate-700 border-slate-200",
  not_requested: "bg-slate-100 text-slate-600 border-slate-200",
};

interface HighlightSegment {
  text: string;
  indicatorIdx: number | null;
  severity?: IndicatorSeverity;
  title?: string;
}

function buildHighlightedSegments(
  sourceText: string,
  indicators: RuleIndicator[]
): { segments: HighlightSegment[]; matchedCount: number } {
  if (!sourceText.trim() || indicators.length === 0) {
    return { segments: [{ text: sourceText, indicatorIdx: null }], matchedCount: 0 };
  }

  const lowerSource = sourceText.toLowerCase();
  const spans: Array<{
    start: number;
    end: number;
    indicatorIdx: number;
    severity: IndicatorSeverity;
    title: string;
  }> = [];

  indicators.forEach((ind, idx) => {
    const ev = ind.evidence?.trim();
    if (!ev || ev.length < 3) return;
    const pos = lowerSource.indexOf(ev.toLowerCase());
    if (pos !== -1) {
      spans.push({
        start: pos,
        end: pos + ev.length,
        indicatorIdx: idx,
        severity: ind.severity,
        title: ind.title,
      });
    }
  });

  if (spans.length === 0) {
    return { segments: [{ text: sourceText, indicatorIdx: null }], matchedCount: 0 };
  }

  // Sort by start offset, preferring higher severity / longer span on ties
  const sevWeight: Record<IndicatorSeverity, number> = { high: 3, medium: 2, low: 1 };
  spans.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (sevWeight[b.severity] !== sevWeight[a.severity]) {
      return sevWeight[b.severity] - sevWeight[a.severity];
    }
    return b.end - a.end;
  });

  const nonOverlapping: typeof spans = [];
  let cursor = 0;
  for (const span of spans) {
    if (span.start >= cursor) {
      nonOverlapping.push(span);
      cursor = span.end;
    }
  }

  const segments: HighlightSegment[] = [];
  let pos = 0;
  for (const span of nonOverlapping) {
    if (span.start > pos) {
      segments.push({ text: sourceText.slice(pos, span.start), indicatorIdx: null });
    }
    segments.push({
      text: sourceText.slice(span.start, span.end),
      indicatorIdx: span.indicatorIdx,
      severity: span.severity,
      title: span.title,
    });
    pos = span.end;
  }
  if (pos < sourceText.length) {
    segments.push({ text: sourceText.slice(pos), indicatorIdx: null });
  }

  return { segments, matchedCount: nonOverlapping.length };
}

export function ResultDashboard({
  result,
  analyzedText = null,
  autoSpeak = false,
  elderMode = false,
  trustedContact = null,
  language = "en",
  onOpenRecoveryGuide,
  onReanalyzeTranscript,
}: ResultDashboardProps) {
  const copy = UI_COPY[language];
  const rCopy = RECOVERY_COPY[language];
  const langMeta = getLanguageMeta(language);
  const theme = CATEGORY_STYLES[result.risk_category];
  const headlineText = copy.verdictHeadline[result.risk_category];
  const actionCalloutText = copy.verdictAction[result.risk_category];
  const CategoryIcon = theme.Icon;
  const groundingLabel =
    copy.groundingStatus[result.verification.status] ??
    copy.groundingStatus.unavailable;

  const [severityFilter, setSeverityFilter] = useState<"all" | IndicatorSeverity>("all");
  const [highlightedIdx, setHighlightedIdx] = useState<number | null>(null);
  const [checkedActions, setCheckedActions] = useState<Record<number, boolean>>({});
  const [sharedCopied, setSharedCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [missingVoiceWarn, setMissingVoiceWarn] = useState(false);
  const [aiVoiceLoading, setAiVoiceLoading] = useState(false);
  const [aiVoiceError, setAiVoiceError] = useState<string | null>(null);
  const aiAudioRef = useRef<HTMLAudioElement | null>(null);
  const aiAudioUrlRef = useRef<string | null>(null);
  const voicesTimerRef = useRef<number | null>(null);
  const [copiedChip, setCopiedChip] = useState<string | null>(null);
  const [editingTranscript, setEditingTranscript] = useState(false);
  const [editedTranscript, setEditedTranscript] = useState(result.transcript_excerpt ?? "");
  const [showTechDetails, setShowTechDetails] = useState(false);

  const ttsSupported =
    typeof window !== "undefined" && "speechSynthesis" in window;
  const nativeShareSupported =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  const releaseAiAudio = () => {
    if (aiAudioRef.current) {
      aiAudioRef.current.pause();
      aiAudioRef.current.currentTime = 0;
      aiAudioRef.current = null;
    }
    if (aiAudioUrlRef.current) {
      URL.revokeObjectURL(aiAudioUrlRef.current);
      aiAudioUrlRef.current = null;
    }
  };

  const stopSpeaking = () => {
    if (voicesTimerRef.current !== null) {
      window.clearTimeout(voicesTimerRef.current);
      voicesTimerRef.current = null;
    }
    if (ttsSupported) {
      window.speechSynthesis.onvoiceschanged = null;
      window.speechSynthesis.cancel();
    }
    releaseAiAudio();
    setIsSpeaking(false);
  };

  const playAiVoiceTts = async () => {
    stopSpeaking();
    setAiVoiceError(null);
    setAiVoiceLoading(true);
    try {
      const topReasons =
        result.indicators.length > 0
          ? result.indicators.slice(0, 2).map((i) => i.title).join(", ")
          : copy.zeroIndicators;
      const script = `${headlineText}. ${result.summary}. ${topReasons}. ${actionCalloutText}`.slice(0, 600);
      const blob = await synthesizeSpeechTts(script, language);
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      aiAudioRef.current = audio;
      aiAudioUrlRef.current = url;
      audio.onplay = () => setIsSpeaking(true);
      audio.onended = () => {
        setIsSpeaking(false);
        releaseAiAudio();
      };
      audio.onerror = () => {
        setIsSpeaking(false);
        releaseAiAudio();
        setAiVoiceError("Audio playback failed in this browser. Try Read Aloud instead.");
      };
      await audio.play();
    } catch (err) {
      releaseAiAudio();
      setAiVoiceError(err instanceof Error ? err.message : "AI voice unavailable.");
    } finally {
      setAiVoiceLoading(false);
    }
  };

  const copySingleArtifact = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedChip(value);
      setTimeout(() => setCopiedChip((prev) => (prev === value ? null : prev)), 1500);
    } catch {
      // Ignore clipboard error
    }
  };

  const speakVerdict = () => {
    if (!ttsSupported) return;
    stopSpeaking();
    setMissingVoiceWarn(false);
    setAiVoiceError(null);
    const topReasons =
      result.indicators.length > 0
        ? `${result.indicators
            .slice(0, 2)
            .map((i) => i.title)
            .join(", ")}.`
        : `${copy.zeroIndicators}.`;
    const script = `${headlineText}. ${result.summary} ${topReasons} ${actionCalloutText}`;
    const utterance = new SpeechSynthesisUtterance(script);
    utterance.lang = langMeta.bcp47;
    utterance.rate = elderMode ? 0.85 : 0.96;
    const pickAndSpeak = () => {
      const voices = window.speechSynthesis.getVoices();
      const exactMatch =
        voices.find((v) => v.lang.toLowerCase() === langMeta.bcp47.toLowerCase()) ??
        voices.find((v) => v.lang.toLowerCase().startsWith(language));
      const preferred =
        exactMatch ??
        voices.find((v) => v.lang.toLowerCase() === "en-in") ??
        voices.find((v) => v.lang.toLowerCase().startsWith("en"));
      if (language !== "en" && voices.length > 0 && !exactMatch) {
        setMissingVoiceWarn(true);
      }
      if (preferred) utterance.voice = preferred;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => {
        setIsSpeaking(false);
        setAiVoiceError("Device voice could not speak here. Click 'AI Voice' for server-generated audio.");
      };
      window.speechSynthesis.speak(utterance);
    };
    if (window.speechSynthesis.getVoices().length === 0) {
      let fired = false;
      voicesTimerRef.current = window.setTimeout(() => {
        voicesTimerRef.current = null;
        if (!fired) {
          fired = true;
          pickAndSpeak();
        }
      }, 250);
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.onvoiceschanged = null;
        if (voicesTimerRef.current !== null) {
          window.clearTimeout(voicesTimerRef.current);
          voicesTimerRef.current = null;
        }
        if (!fired) {
          fired = true;
          pickAndSpeak();
        }
      };
    } else {
      pickAndSpeak();
    }
  };

  // Reset interactive local state when switching to a different analysis result
  useEffect(() => {
    setSeverityFilter("all");
    setHighlightedIdx(null);
    setCheckedActions({});
    setSharedCopied(false);
    setMissingVoiceWarn(false);
    setAiVoiceError(null);
    setEditingTranscript(false);
    setEditedTranscript(result.transcript_excerpt ?? "");
    setShowTechDetails(false);
    stopSpeaking();
    if (autoSpeak && ttsSupported) {
      speakVerdict();
    }
    return () => {
      stopSpeaking();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result.analysis_id]);

  const counts = useMemo(() => {
    let high = 0;
    let medium = 0;
    let low = 0;
    for (const ind of result.indicators) {
      if (ind.severity === "high") high += 1;
      else if (ind.severity === "medium") medium += 1;
      else low += 1;
    }
    return { high, medium, low };
  }, [result.indicators]);

  const filteredIndicators = useMemo(() => {
    return result.indicators
      .map((indicator, originalIdx) => ({ indicator, originalIdx }))
      .filter(({ indicator }) =>
        severityFilter === "all" ? true : indicator.severity === severityFilter
      );
  }, [result.indicators, severityFilter]);

  const highlightedMessage = useMemo(() => {
    if (!analyzedText) return null;
    const built = buildHighlightedSegments(analyzedText, result.indicators);
    return built.matchedCount > 0 ? built : null;
  }, [analyzedText, result.indicators]);

  const highlightedTranscript = useMemo(() => {
    if (!result.transcript_excerpt || !result.transcript_excerpt.trim()) return null;
    return buildHighlightedSegments(result.transcript_excerpt, result.indicators);
  }, [result.transcript_excerpt, result.indicators]);

  const upiLinksFound = useMemo(
    () =>
      extractUpiLinks([
        analyzedText ?? "",
        result.transcript_excerpt ?? "",
        ...(result.extracted_artifacts?.urls ?? []),
      ]),
    [analyzedText, result.transcript_excerpt, result.extracted_artifacts]
  );

  const artifactChips = useMemo(() => {
    const a = result.extracted_artifacts;
    if (!a) return [];
    const items: Array<{ label: string; value: string; copyValue: string; tone: string }> = [];
    a.urls.forEach((u) => {
      const defanged = defangUrlsInText(u);
      items.push({ label: "URL", value: defanged, copyValue: defanged, tone: "bg-amber-50 border-amber-200 text-amber-900" });
    });
    a.upi_ids.forEach((v) =>
      items.push({ label: "UPI", value: v, copyValue: v, tone: "bg-cyan-50 border-cyan-200 text-cyan-900" })
    );
    a.phone_numbers.forEach((v) =>
      items.push({ label: "Phone", value: v, copyValue: v, tone: "bg-rose-50 border-rose-200 text-rose-900" })
    );
    a.gstins.forEach((v) =>
      items.push({ label: "GSTIN", value: v, copyValue: v, tone: "bg-emerald-50 border-emerald-200 text-emerald-900" })
    );
    a.ifsc_codes.forEach((v) =>
      items.push({ label: "IFSC", value: v, copyValue: v, tone: "bg-sky-50 border-sky-200 text-sky-900" })
    );
    a.sms_headers.forEach((v) =>
      items.push({ label: "SMS", value: v, copyValue: v, tone: "bg-slate-100 border-slate-200 text-slate-800" })
    );
    return items.slice(0, 14);
  }, [result.extracted_artifacts]);

  const completedActionCount = useMemo(
    () =>
      result.recommended_actions.reduce(
        (acc, _, idx) => acc + (checkedActions[idx] ? 1 : 0),
        0
      ),
    [result.recommended_actions, checkedActions]
  );

  const jumpToIndicator = (index: number) => {
    setSeverityFilter("all");
    setHighlightedIdx(index);
    requestAnimationFrame(() => {
      const el = document.getElementById(`indicator-card-${index}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    setTimeout(() => {
      setHighlightedIdx((prev) => (prev === index ? null : prev));
    }, 1500);
  };

  const toggleAction = (idx: number) => {
    setCheckedActions((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const groundingClass =
    GROUNDING_STATUS_CLASS[result.verification.status] ??
    GROUNDING_STATUS_CLASS.unavailable;

  const buildShareText = () => {
    const reasons =
      result.indicators.length > 0
        ? result.indicators
            .map((i) => `• [${i.severity.toUpperCase()}] ${i.title}`)
            .join("\n")
        : `• ${copy.zeroIndicators} (${result.safe_signals.length})`;
    return defangUrlsInText(
      [
        `KavachPay AI — ${headlineText}`,
        `${result.risk_category} (${result.heuristic_level_label})`,
        ``,
        `${result.summary}`,
        ``,
        reasons,
        ``,
        `${copy.doRightNow}: ${actionCalloutText}`,
        `1930 | cybercrime.gov.in`,
      ].join("\n")
    );
  };

  const handleCopyShareAlert = async () => {
    try {
      await navigator.clipboard.writeText(buildShareText());
      setSharedCopied(true);
      setTimeout(() => setSharedCopied(false), 2000);
    } catch {
      // Ignore if clipboard unavailable
    }
  };

  const handleNativeShareAlert = async () => {
    if (!nativeShareSupported) return;
    try {
      await navigator.share({
        title: `KavachPay AI — ${result.risk_category}`,
        text: buildShareText(),
      });
    } catch {
      // User dismissed share sheet
    }
  };

  const handleDownloadReport = () => {
    const lines = [
      `KAVACHPAY AI — FRAUD TRIAGE REPORT`,
      `Analysis ID: ${result.analysis_id}`,
      `Language: ${result.language ?? language}`,
      `Verdict: ${result.risk_category} (${result.heuristic_level_label})`,
      `Status: ${result.status}`,
      ``,
      `SUMMARY`,
      result.summary,
      ``,
      ...(result.transcript_excerpt
        ? [`${copy.transcriptHeading.toUpperCase()}`, result.transcript_excerpt, ``]
        : []),
      `${copy.matchedIndicatorsHeading.toUpperCase()} (${result.indicators.length})`,
      ...(result.indicators.length > 0
        ? result.indicators.map(
            (i, idx) =>
              `${idx + 1}. [${i.severity.toUpperCase()}] ${i.title} (${i.code})\n   ${copy.evidenceLabel} "${i.evidence}"\n   ${i.explanation}`
          )
        : ["None"]),
      ``,
      `${copy.checksPassedHeading.toUpperCase()} (${result.safe_signals.length})`,
      ...(result.safe_signals.length > 0
        ? result.safe_signals.map((s) => `- ${s}`)
        : ["None"]),
      ``,
      ...(result.invoice_audit
        ? [
            `${copy.invoiceAuditHeading.toUpperCase()}`,
            `GSTIN Valid: ${
              result.invoice_audit.gstin_valid_format === null
                ? copy.noGstin
                : result.invoice_audit.gstin_valid_format
                ? copy.gstinValid
                : copy.gstinInvalid
            }`,
            `Math Checked: ${result.invoice_audit.math_checked ? "Yes" : "No"}`,
            ...(result.invoice_audit.discrepancies.length > 0
              ? result.invoice_audit.discrepancies.map((d) => `- ${d}`)
              : [copy.noInvoiceErrors]),
            ``,
          ]
        : []),
      ...(result.verification.status !== "not_requested"
        ? [
            `${copy.groundingHeading.toUpperCase()}`,
            `Status: ${groundingLabel}`,
            ...(result.verification.summary ? [result.verification.summary] : []),
            ...result.verification.sources.map((s) => `- ${s.title}: ${s.url}`),
            ``,
          ]
        : []),
      `${copy.checklistHeading.toUpperCase()}`,
      ...result.recommended_actions.map((a, idx) => `${idx + 1}. ${a}`),
      ``,
      ...(result.uncertainties.length > 0
        ? [
            `${copy.uncertaintiesHeading.toUpperCase()}`,
            ...result.uncertainties.map((u) => `- ${u}`),
            ``,
          ]
        : []),
      ...(result.report_draft
        ? [
            `${copy.reportHeading.toUpperCase()} (${result.report_draft.helpline})`,
            `${copy.subjectLabel} ${result.report_draft.subject}`,
            result.report_draft.body,
            ``,
          ]
        : []),
      `DISCLAIMER`,
      result.disclaimer,
    ];

    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `kavachpay-triage-${result.analysis_id.slice(0, 8)}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const trustedTelHref = trustedContact ? buildTelHref(trustedContact.phone) : null;
  const familyShareSummary = `KavachPay AI Alert: ${headlineText}. ${result.summary} ${actionCalloutText} Helpline: 1930`;
  const trustedWaHref = trustedContact
    ? buildWhatsAppAlertHref(trustedContact.phone, familyShareSummary)
    : null;

  if (elderMode && !showTechDetails) {
    return (
      <div className="space-y-4 animate-fade-slide-up">
        <section
          role="status"
          aria-live="polite"
          className={`rounded-2xl overflow-hidden ${theme.outer}`}
        >
          <div className={`px-5 py-4 flex items-center gap-3 ${theme.topBar}`}>
            <CategoryIcon className="h-8 w-8 shrink-0" />
            <h2 className="text-lg sm:text-xl font-extrabold tracking-tight uppercase">
              {headlineText}
            </h2>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {aiVoiceError && (
              <div className="rounded-xl border border-amber-400 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-950">
                {aiVoiceError}
              </div>
            )}

            <div className={`rounded-xl border-2 px-4 py-4 ${theme.actionCallout}`}>
              <p className="text-base sm:text-lg font-extrabold leading-snug">
                {actionCalloutText}
              </p>
              <p className="mt-2 text-sm sm:text-base font-medium leading-relaxed text-[#082032]">
                {result.summary}
              </p>
            </div>

            {upiLinksFound.length > 0 && (
              <div className="rounded-xl border-2 border-rose-400 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-950">
                Warning: This contains a payment link or AutoPay request. Scanning or entering your PIN will TAKE money OUT of your account.
              </div>
            )}

            {/* 3-Icon "Do NOT Do This" Strip */}
            {result.risk_category !== "SAFE_LOOKING" && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-white px-3.5 py-3">
                  <KeyRound className="h-6 w-6 text-rose-700 shrink-0" />
                  <span className="text-sm font-bold text-rose-950">Never share OTP or PIN</span>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-white px-3.5 py-3">
                  <QrCode className="h-6 w-6 text-rose-700 shrink-0" />
                  <span className="text-sm font-bold text-rose-950">Never scan QR to receive</span>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-white px-3.5 py-3">
                  <PhoneOff className="h-6 w-6 text-rose-700 shrink-0" />
                  <span className="text-sm font-bold text-rose-950">Hang up on scare calls</span>
                </div>
              </div>
            )}

            {/* Giant Accessible Action Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {result.risk_category === "HIGH_RISK" && (
                <a
                  href="tel:1930"
                  className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-rose-700 hover:bg-rose-800 px-5 py-3.5 text-base font-extrabold text-white shadow-md transition"
                >
                  <PhoneCall className="h-5 w-5 shrink-0" />
                  <span>{copy.call1930}</span>
                </a>
              )}

              {ttsSupported && (
                <button
                  type="button"
                  onClick={isSpeaking ? stopSpeaking : speakVerdict}
                  className="inline-flex items-center justify-center gap-2.5 rounded-xl kavach-btn-voice px-5 py-3.5 text-base font-bold text-white transition"
                >
                  {isSpeaking ? (
                    <>
                      <VolumeX className="h-5 w-5 shrink-0" />
                      <span>Stop Voice</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-5 w-5 shrink-0" />
                      <span>Listen to Answer (Slow)</span>
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                disabled={aiVoiceLoading}
                onClick={() => void playAiVoiceTts()}
                className="inline-flex items-center justify-center gap-2.5 rounded-xl border-2 border-cyan-700 bg-white hover:bg-cyan-50 disabled:opacity-50 px-5 py-3.5 text-base font-bold text-[#084d62] transition"
              >
                <Sparkles className="h-5 w-5 shrink-0" />
                <span>{aiVoiceLoading ? "Loading AI Voice…" : "Natural AI Voice"}</span>
              </button>

              {trustedContact && trustedTelHref && (
                <a
                  href={trustedTelHref}
                  className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-5 py-3.5 text-base font-bold text-white shadow-md transition"
                >
                  <PhoneCall className="h-5 w-5 shrink-0" />
                  <span>Call {trustedContact.name}</span>
                </a>
              )}

              {trustedContact && trustedWaHref ? (
                <a
                  href={trustedWaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2.5 rounded-xl border-2 border-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-5 py-3.5 text-base font-bold text-emerald-950 transition"
                >
                  <Share2 className="h-5 w-5 shrink-0" />
                  <span>Warn {trustedContact.name} on WhatsApp</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={nativeShareSupported ? handleNativeShareAlert : handleCopyShareAlert}
                  className="inline-flex items-center justify-center gap-2.5 rounded-xl border-2 border-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-5 py-3.5 text-base font-bold text-emerald-950 transition"
                >
                  {sharedCopied ? (
                    <>
                      <Check className="h-5 w-5 shrink-0" />
                      <span>{copy.alertCopied}</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="h-5 w-5 shrink-0" />
                      <span>Warn Family</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Simple Numbered Steps */}
            {result.recommended_actions.length > 0 && (
              <div className="space-y-2.5 pt-2">
                <h3 className="text-base font-extrabold text-[#082032] flex items-center gap-2">
                  <Ban className="h-5 w-5 text-cyan-800 shrink-0" />
                  <span>What To Do Next</span>
                </h3>
                <ol className="space-y-2.5">
                  {result.recommended_actions.slice(0, 5).map((step, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm sm:text-base font-medium text-[#082032]"
                    >
                      <span className="h-7 w-7 rounded-full bg-[#0b6477] text-white text-sm font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="leading-snug">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowTechDetails(true)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 px-4 py-3 text-sm font-bold text-slate-800 transition"
            >
              <ChevronDown className="h-4 w-4" />
              <span>Show technical details (for bank / police / cybercrime report)</span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-slide-up">
      {elderMode && showTechDetails && (
        <button
          type="button"
          onClick={() => setShowTechDetails(false)}
          className="no-print w-full inline-flex items-center justify-center gap-2 rounded-xl border-2 border-[#0b6477] bg-cyan-50 hover:bg-cyan-100 px-4 py-2.5 text-sm font-bold text-[#084d62] transition"
        >
          <ChevronUp className="h-4 w-4" />
          <span>Back to Simple View</span>
        </button>
      )}
      {/* One-Pass Verdict Hero Card */}
      <section
        role="status"
        aria-live="polite"
        className={`rounded-2xl overflow-hidden ${theme.outer}`}
      >
        {/* High-Contrast Top Signal Strip */}
        <div
          className={`px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2 ${theme.topBar}`}
        >
          <div className="flex items-center gap-2.5">
            <CategoryIcon className="h-6 w-6 shrink-0" />
            <span className="text-sm sm:text-base font-extrabold tracking-wide uppercase">
              {headlineText}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {ttsSupported && (
              <button
                type="button"
                onClick={isSpeaking ? stopSpeaking : speakVerdict}
                className="inline-flex items-center gap-1.5 rounded-md bg-white/15 hover:bg-white/25 border border-white/25 px-2.5 py-1 text-xs font-semibold text-white transition"
              >
                {isSpeaking ? (
                  <>
                    <VolumeX className="h-3.5 w-3.5" />
                    <span>{copy.stopVoice}</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>{copy.readAloud}</span>
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={handleCopyShareAlert}
              className="inline-flex items-center gap-1.5 rounded-md bg-white/15 hover:bg-white/25 border border-white/25 px-2.5 py-1 text-xs font-semibold text-white transition"
            >
              {sharedCopied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>{copy.alertCopied}</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" />
                  <span>{copy.copyFamilyAlert}</span>
                </>
              )}
            </button>
            {nativeShareSupported && (
              <button
                type="button"
                onClick={handleNativeShareAlert}
                className="inline-flex items-center gap-1.5 rounded-md bg-white/15 hover:bg-white/25 border border-white/25 px-2.5 py-1 text-xs font-semibold text-white transition"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>{copy.shareAlert}</span>
              </button>
            )}
            <button
              type="button"
              disabled={aiVoiceLoading}
              onClick={() => void playAiVoiceTts()}
              className="no-print inline-flex items-center gap-1.5 rounded-md bg-white/15 hover:bg-white/25 disabled:opacity-50 border border-white/25 px-2.5 py-1 text-xs font-semibold text-white transition"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{aiVoiceLoading ? "..." : "AI Voice"}</span>
            </button>
            <button
              type="button"
              onClick={() => downloadAlertPosterPng(result, headlineText, actionCalloutText)}
              className="no-print inline-flex items-center gap-1.5 rounded-md bg-white/15 hover:bg-white/25 border border-white/25 px-2.5 py-1 text-xs font-semibold text-white transition"
            >
              <ImageDown className="h-3.5 w-3.5" />
              <span>Poster PNG</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print inline-flex items-center gap-1.5 rounded-md bg-white/15 hover:bg-white/25 border border-white/25 px-2.5 py-1 text-xs font-semibold text-white transition"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / PDF</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadReport}
              className="no-print inline-flex items-center gap-1.5 rounded-md bg-white/15 hover:bg-white/25 border border-white/25 px-2.5 py-1 text-xs font-semibold text-white transition"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{copy.exportTxt}</span>
            </button>
            <span className="rounded-md bg-black/25 px-2.5 py-1 text-xs font-mono font-bold tracking-wider">
              {result.risk_category}
            </span>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {aiVoiceError && (
            <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs text-amber-900">
              <div className="flex items-start gap-2">
                <Info className="h-3.5 w-3.5 text-amber-700 mt-0.5 shrink-0" />
                <span>{aiVoiceError}</span>
              </div>
              {ttsSupported && (
                <button
                  type="button"
                  onClick={speakVerdict}
                  className="rounded-md border border-amber-400 bg-white hover:bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-950 shrink-0 transition"
                >
                  Use Browser Voice
                </button>
              )}
            </div>
          )}

          {missingVoiceWarn && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs text-amber-900">
              <Info className="h-3.5 w-3.5 text-amber-700 mt-0.5 shrink-0" />
              <span>{copy.noLocalVoiceWarning}</span>
            </div>
          )}

          {result.status === "partial_fallback" && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-100/90 px-3.5 py-2.5 text-xs font-medium text-amber-950">
              <AlertTriangle className="h-4 w-4 text-amber-700 mt-0.5 shrink-0" />
              <span>{copy.partialFallbackNotice}</span>
            </div>
          )}

          {/* Immediate Action Box — readable in 1 second */}
          <div
            className={`rounded-lg border px-4 py-3 space-y-2.5 ${theme.actionCallout}`}
          >
            <div className="flex items-start gap-2.5">
              <ArrowRight className="h-5 w-5 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider opacity-80">
                  {copy.doRightNow}
                </p>
                <p className="text-sm sm:text-base font-bold leading-snug">
                  {actionCalloutText}
                </p>
              </div>
            </div>

            {result.risk_category === "HIGH_RISK" && (
              <div className="flex flex-wrap gap-2 pl-7">
                <a
                  href="tel:1930"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 px-3 py-1.5 text-xs font-bold text-white transition shadow-xs"
                >
                  <PhoneCall className="h-3.5 w-3.5" />
                  <span>{copy.call1930}</span>
                </a>
                <a
                  href="https://cybercrime.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white hover:bg-rose-50 border border-rose-300 px-3 py-1.5 text-xs font-bold text-rose-900 transition"
                >
                  <span>cybercrime.gov.in</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
                <a
                  href="https://sancharsaathi.gov.in/sfc/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white hover:bg-rose-50 border border-rose-300 px-3 py-1.5 text-xs font-bold text-rose-900 transition"
                >
                  <span>{copy.chakshuReport}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
                {onOpenRecoveryGuide && (
                  <button
                    type="button"
                    onClick={onOpenRecoveryGuide}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white hover:bg-rose-50 border border-rose-300 px-3 py-1.5 text-xs font-bold text-rose-900 transition"
                  >
                    <LifeBuoy className="h-3.5 w-3.5" />
                    <span>{rCopy.openFullGuide}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Signal Breakdown Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div
              className={`rounded-xl border px-3.5 py-2.5 transition ${
                counts.high > 0
                  ? "bg-rose-50/90 border-rose-200/90"
                  : "bg-white/90 border-slate-200/80"
              }`}
            >
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {copy.highFlags}
              </p>
              <p
                className={`text-2xl font-extrabold tabular-nums leading-tight mt-0.5 ${
                  counts.high > 0 ? "text-rose-700" : "text-slate-800"
                }`}
              >
                {counts.high}
              </p>
            </div>
            <div
              className={`rounded-xl border px-3.5 py-2.5 transition ${
                counts.medium + counts.low > 0
                  ? "bg-amber-50/90 border-amber-200/90"
                  : "bg-white/90 border-slate-200/80"
              }`}
            >
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {copy.medLowFlags}
              </p>
              <p
                className={`text-2xl font-extrabold tabular-nums leading-tight mt-0.5 ${
                  counts.medium > 0 ? "text-amber-700" : "text-slate-800"
                }`}
              >
                {counts.medium + counts.low}
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50/85 border border-emerald-200/80 px-3.5 py-2.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700/80">
                {copy.safeChecks}
              </p>
              <p className="text-2xl font-extrabold tabular-nums text-emerald-700 leading-tight mt-0.5">
                {result.safe_signals.length}
              </p>
            </div>
            <div className="rounded-xl bg-white/90 border border-slate-200/80 px-3.5 py-2.5 flex flex-col justify-between">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {copy.webGrounding}
              </p>
              <p className="text-xs font-bold text-slate-800 mt-1 truncate">
                {groundingLabel}
              </p>
            </div>
          </div>

          {/* Clickable At-a-Glance Trigger Chips */}
          {result.indicators.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                {copy.whyInspect}
              </span>
              {result.indicators.map((ind, idx) => (
                <button
                  key={`chip-${ind.code}-${idx}`}
                  type="button"
                  onClick={() => jumpToIndicator(idx)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${theme.chip}`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      ind.severity === "high"
                        ? "bg-rose-600"
                        : ind.severity === "medium"
                        ? "bg-amber-500"
                        : "bg-slate-400"
                    }`}
                  />
                  {ind.title}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                {copy.whySafe}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-300 bg-white px-2.5 py-1 text-xs font-semibold text-emerald-900">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                {copy.zeroIndicators} ({result.safe_signals.length})
              </span>
            </div>
          )}

          {/* Concise summary + ID */}
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 pt-0.5">
            <p className="text-sm text-slate-800 leading-relaxed">
              <span className="font-semibold text-slate-900">
                {result.heuristic_level_label}:{" "}
              </span>
              {result.summary}
            </p>
            <span className="text-[11px] font-mono text-slate-500 shrink-0">
              ID: {result.analysis_id.slice(0, 8)}
            </span>
          </div>

          <div className="flex items-start gap-2 rounded-lg bg-white/80 border border-slate-200/80 px-3 py-2 text-[11px] text-slate-600">
            <Info className="h-3.5 w-3.5 text-slate-500 mt-0.5 shrink-0" />
            <span>{result.disclaimer}</span>
          </div>
        </div>
      </section>

      {/* UPI Payment / AutoPay Preview Card */}
      {upiLinksFound.length > 0 && (
        <section className="bg-white rounded-xl border-2 border-amber-300 p-4 sm:p-5 shadow-sm space-y-2.5">
          <h3 className="text-sm font-bold text-amber-950 uppercase tracking-wider">
            Decoded UPI Payment / Mandate Preview
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {upiLinksFound.map((upi, idx) => (
              <div
                key={idx}
                className={`rounded-lg border p-3 space-y-1 text-xs ${
                  upi.kind === "mandate" || upi.deceptive
                    ? "border-rose-300 bg-rose-50 text-rose-950"
                    : "border-amber-200 bg-amber-50/70 text-slate-900"
                }`}
              >
                <p className="font-bold uppercase tracking-wide">
                  {upi.kind === "mandate"
                    ? "⚠ AutoPay Mandate (Recurring Debit)"
                    : "⚠ Outgoing Payment Link (Never Receives Money)"}
                </p>
                <p className="font-mono break-all">Payee: <strong>{upi.payee}</strong></p>
                {upi.payeeName && <p>Name: <strong>{upi.payeeName}</strong></p>}
                {upi.amount && <p className="font-mono">Amount: <strong>₹{upi.amount}</strong></p>}
                {upi.note && <p>Note: {upi.note}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* One-Click Copyable Extracted Artifacts Bar */}
      {artifactChips.length > 0 && (
        <section className="bg-white rounded-xl border border-slate-200 px-4 py-3 shadow-sm space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Extracted Identifiers (Click to Copy for 1930 / Chakshu)
          </p>
          <div className="flex flex-wrap gap-1.5">
            {artifactChips.map((chip, idx) => {
              const isCopied = copiedChip === chip.copyValue;
              return (
                <button
                  key={`${chip.label}-${idx}`}
                  type="button"
                  onClick={() => void copySingleArtifact(chip.copyValue)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-mono transition ${chip.tone}`}
                >
                  <span className="font-sans font-bold uppercase text-[10px] opacity-75">
                    {chip.label}:
                  </span>
                  <span className="max-w-[210px] truncate">{chip.value}</span>
                  {isCopied ? (
                    <Check className="h-3 w-3 text-emerald-700 shrink-0" />
                  ) : (
                    <Copy className="h-3 w-3 opacity-60 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Extracted Call Audio Transcript (editable + speaker labels) */}
      {highlightedTranscript && (
        <section className="kavach-card rounded-2xl border-blue-200 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AudioLines className="h-4 w-4 text-blue-700" />
              <h3 className="text-sm font-bold text-[#082032] uppercase tracking-wider">
                {copy.transcriptHeading}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              {highlightedTranscript.matchedCount > 0 && !editingTranscript && (
                <span className="text-xs text-slate-500 hidden sm:inline">
                  {copy.clickToJump}
                </span>
              )}
              {onReanalyzeTranscript && (
                <button
                  type="button"
                  onClick={() => setEditingTranscript((prev) => !prev)}
                  className="no-print inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-800 transition"
                >
                  <Edit3 className="h-3 w-3" />
                  <span>{editingTranscript ? copy.cancel : "Edit & Re-Check"}</span>
                </button>
              )}
            </div>
          </div>

          {editingTranscript && onReanalyzeTranscript ? (
            <div className="space-y-2">
              <textarea
                rows={4}
                value={editedTranscript}
                onChange={(e) => setEditedTranscript(e.target.value)}
                className="w-full rounded-lg border border-blue-300 bg-white p-3 text-sm font-mono text-[#082032] focus:border-blue-600 focus:outline-none"
              />
              <button
                type="button"
                disabled={!editedTranscript.trim()}
                onClick={() => {
                  setEditingTranscript(false);
                  onReanalyzeTranscript(editedTranscript);
                }}
                className="rounded-lg kavach-btn-voice disabled:bg-slate-300 disabled:shadow-none px-4 py-1.5 text-xs font-bold text-white transition"
              >
                Re-Analyze Edited Transcript
              </button>
            </div>
          ) : (
            <div className="rounded-lg bg-blue-50/45 border border-blue-200/80 p-3.5 text-sm text-[#082032] leading-relaxed whitespace-pre-wrap break-words font-mono">
              {highlightedTranscript.segments.map((seg, idx) =>
                seg.indicatorIdx !== null && seg.severity ? (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => jumpToIndicator(seg.indicatorIdx!)}
                    title={`${seg.title} — ${copy.clickToJump}`}
                    className={`inline rounded px-1 py-0.5 mx-0.5 font-semibold transition cursor-pointer ${SEVERITY_HIGHLIGHT[seg.severity]}`}
                  >
                    {seg.text}
                  </button>
                ) : (
                  <span key={idx}>
                    {seg.text.split(/((?:^|\n)(?:Speaker \d+|Caller|Victim):)/g).map((part, pIdx) =>
                      /^(?:\n)?(?:Speaker \d+|Caller|Victim):$/.test(part) ? (
                        <span key={pIdx} className="font-bold text-blue-800">
                          {part}
                        </span>
                      ) : (
                        part
                      )
                    )}
                  </span>
                )
              )}
            </div>
          )}
        </section>
      )}

      {/* Interactive Inline Highlighted Evidence View (for text scans with matches) */}
      {highlightedMessage && (
        <section className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Highlighter className="h-4 w-4 text-cyan-700" />
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                {copy.highlightHeading}
              </h3>
            </div>
            <span className="text-xs text-slate-500">
              {copy.clickToJump}
            </span>
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 text-sm text-slate-800 leading-relaxed whitespace-pre-wrap break-words font-mono">
            {highlightedMessage.segments.map((seg, idx) =>
              seg.indicatorIdx !== null && seg.severity ? (
                <button
                  key={idx}
                  type="button"
                  onClick={() => jumpToIndicator(seg.indicatorIdx!)}
                  title={`${seg.title} — ${copy.clickToJump}`}
                  className={`inline rounded px-1 py-0.5 mx-0.5 font-semibold transition cursor-pointer ${SEVERITY_HIGHLIGHT[seg.severity]}`}
                >
                  {seg.text}
                </button>
              ) : (
                <span key={idx}>{seg.text}</span>
              )
            )}
          </div>
        </section>
      )}

      {/* Matched Risk Indicators with Interactive Severity Filters */}
      {result.indicators.length > 0 && (
        <section className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-slate-600" />
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                {copy.matchedIndicatorsHeading} ({result.indicators.length})
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {(
                [
                  { id: "all", label: `${copy.filterAll} (${result.indicators.length})` },
                  { id: "high", label: `${copy.filterHigh} (${counts.high})` },
                  { id: "medium", label: `${copy.filterMedium} (${counts.medium})` },
                  { id: "low", label: `${copy.filterLow} (${counts.low})` },
                ] as const
              ).map((tab) => {
                if (tab.id !== "all" && counts[tab.id] === 0) return null;
                const active = severityFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSeverityFilter(tab.id)}
                    className={`rounded-full px-3 py-1 font-semibold border transition ${
                      active
                        ? "bg-[#0b6477] text-white border-[#0b6477]"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            {filteredIndicators.map(({ indicator: ind, originalIdx }) => (
              <div
                key={`${ind.code}-${originalIdx}`}
                id={`indicator-card-${originalIdx}`}
                className={`rounded-xl border ${SEVERITY_ACCENT[ind.severity]} p-4 space-y-2.5 transition-all ${
                  highlightedIdx === originalIdx
                    ? "border-cyan-500 bg-cyan-50/50 shadow-sm animate-indicator-flash"
                    : "border-slate-200/90 bg-white hover:border-slate-300 hover:shadow-xs"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${SEVERITY_BADGE[ind.severity]}`}
                    >
                      {ind.severity}
                    </span>
                    <span className="text-sm font-bold text-slate-900">
                      {ind.title}
                    </span>
                  </div>
                  {!elderMode && (
                    <span className="text-[11px] font-mono text-slate-400">
                      {ind.code}
                    </span>
                  )}
                </div>

                <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-3 py-2 text-xs font-mono text-slate-800 break-words">
                  <span className="text-slate-500 font-semibold">{copy.evidenceLabel}</span>{" "}
                  &ldquo;{ind.evidence}&rdquo;
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">
                  {ind.explanation}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Safe Signals */}
      {result.safe_signals.length > 0 && (
        <section className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-2.5">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
            {copy.checksPassedHeading}
          </h3>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {result.safe_signals.map((signal, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 rounded-lg bg-emerald-50/60 border border-emerald-200/80 px-3 py-2 text-xs sm:text-sm text-emerald-950"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                <span>{signal}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Invoice GSTIN & Arithmetic Audit */}
      {result.invoice_audit && (
        <section className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileWarning className="h-4 w-4 text-slate-700" />
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                {copy.invoiceAuditHeading}
              </h3>
            </div>

            <div className="flex flex-wrap gap-2 text-xs font-semibold">
              {result.invoice_audit.gstin_valid_format === true && (
                <span className="rounded-md bg-emerald-100 text-emerald-800 px-2.5 py-0.5">
                  {copy.gstinValid}
                </span>
              )}
              {result.invoice_audit.gstin_valid_format === false && (
                <span className="rounded-md bg-rose-100 text-rose-800 px-2.5 py-0.5">
                  {copy.gstinInvalid}
                </span>
              )}
              {result.invoice_audit.gstin_valid_format === null && (
                <span className="rounded-md bg-slate-100 text-slate-700 px-2.5 py-0.5">
                  {copy.noGstin}
                </span>
              )}
              <span className="rounded-md bg-slate-100 text-slate-700 px-2.5 py-0.5">
                {result.invoice_audit.math_checked
                  ? copy.mathChecked
                  : copy.mathSkipped}
              </span>
            </div>
          </div>

          {result.invoice_audit.discrepancies.length > 0 ? (
            <ul className="space-y-1.5">
              {result.invoice_audit.discrepancies.map((item, idx) => (
                <li
                  key={idx}
                  className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2 text-xs sm:text-sm text-rose-900"
                >
                  {item}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2">
              {copy.noInvoiceErrors}
            </p>
          )}
        </section>
      )}

      {/* Google Search Grounding Card */}
      {result.verification.status !== "not_requested" && (
        <section className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-slate-700" />
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                {copy.groundingHeading}
              </h3>
            </div>
            <span
              className={`rounded-md border px-2.5 py-0.5 text-xs font-semibold ${groundingClass}`}
            >
              {groundingLabel}
            </span>
          </div>

          <p className="text-sm text-slate-700">
            {result.verification.summary ?? "Verification completed."}
          </p>

          {result.verification.sources.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {result.verification.sources
                .map((src) => ({ src, parsed: parseSafeHttpUrl(src.url) }))
                .filter(({ parsed }) => parsed.safe)
                .map(({ src, parsed }, idx) => {
                  const official = isOfficialIndianHost(parsed.hostname);
                  return (
                    <a
                      key={`${src.url}-${idx}`}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-800 transition"
                    >
                      <span className="truncate max-w-[180px]">{src.title}</span>
                      <span className="font-mono text-[10px] text-slate-500">
                        ({parsed.hostname})
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          official
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {official ? copy.officialDomainBadge : copy.externalDomainBadge}
                      </span>
                      <ExternalLink className="h-3 w-3 text-slate-500 shrink-0" />
                    </a>
                  );
                })}
            </div>
          )}
        </section>
      )}

      {/* Interactive Checklist & Uncertainties Side-by-Side */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              {copy.checklistHeading}
            </h3>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                completedActionCount === result.recommended_actions.length &&
                result.recommended_actions.length > 0
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {completedActionCount}/{result.recommended_actions.length} {copy.doneLabel}
            </span>
          </div>

          <ul className="space-y-2">
            {result.recommended_actions.map((action, idx) => {
              const done = Boolean(checkedActions[idx]);
              return (
                <li key={idx}>
                  <button
                    type="button"
                    onClick={() => toggleAction(idx)}
                    aria-pressed={done}
                    className={`w-full text-left flex items-start gap-2.5 rounded-lg border px-3 py-2 text-sm leading-relaxed transition ${
                      done
                        ? "bg-emerald-50/70 border-emerald-200 text-emerald-900 line-through opacity-80"
                        : "bg-slate-50/50 hover:bg-slate-100/70 border-slate-200/80 text-slate-700"
                    }`}
                  >
                    {done ? (
                      <CheckSquare className="h-4 w-4 text-emerald-600 mt-1 shrink-0" />
                    ) : (
                      <Square className="h-4 w-4 text-slate-400 mt-1 shrink-0" />
                    )}
                    <span>{action}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-slate-600" />
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              {copy.uncertaintiesHeading}
            </h3>
          </div>
          {result.uncertainties.length > 0 ? (
            <ul className="space-y-2 list-disc list-inside text-sm text-slate-700 leading-relaxed">
              {result.uncertainties.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">
              {copy.noUncertainties}
            </p>
          )}
        </section>
      </div>

      {/* 1930 Report Draft */}
      {result.report_draft && (
        <ReportDraftCard
          draft={result.report_draft}
          analysisId={result.analysis_id}
          hasInvoice={Boolean(result.invoice_audit)}
          language={language}
          onOpenRecoveryGuide={onOpenRecoveryGuide}
        />
      )}
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  LifeBuoy,
  Loader2,
  MessageCircleHeart,
  Mic,
  MicOff,
  PhoneCall,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { sendAssistantChat, synthesizeSpeechTts } from "../api";
import { getLanguageMeta, type AppLanguage } from "../i18n";
import type {
  AssistantAction,
  AssistantMessage,
  AssistantStage,
  IncidentReportDraft,
} from "../types";
import { parseSafeHttpUrl } from "../utils/urlSafety";

interface VoiceAssistantDrawerProps {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  language: AppLanguage;
  elderMode: boolean;
  caseContext?: string | null;
  onOpenRecoveryGuide: () => void;
}

interface ChatTurn {
  id: string;
  role: "user" | "assistant";
  content: string;
  quickReplies?: string[];
  actions?: AssistantAction[];
  complaintDraft?: IncidentReportDraft | null;
  fallbackUsed?: boolean;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives?: number;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

const DEFAULT_ACTIONS: AssistantAction[] = [
  { id: "call_1930", label: "Call 1930 (24×7 Helpline)", href: "tel:1930", kind: "tel" },
  { id: "cybercrime_portal", label: "Open cybercrime.gov.in", href: "https://cybercrime.gov.in", kind: "url" },
  { id: "bank_helplines", label: "Bank Fraud Helplines", href: "#recovery-guide", kind: "internal" },
];

function buildInitialGreeting(lang: AppLanguage): ChatTurn {
  if (lang === "hi") {
    return {
      id: "welcome",
      role: "assistant",
      content:
        "नमस्ते! मैं KavachPay सहायक हूँ।\n" +
        "आप माइक दबाकर बोल सकते हैं या नीचे बटन चुन सकते हैं:\n" +
        "1. पैसे भेजने से पहले जांच करें।\n" +
        "2. पैसे कट गए हों तो 1930 और cybercrime.gov.in की शिकायत में मदद लें।",
      quickReplies: [
        "पैसे कट चुके हैं",
        "संदिग्ध कॉल/मैसेज जांचना है",
        "शिकायत लिखने में मदद करो",
      ],
      actions: DEFAULT_ACTIONS,
    };
  }
  if (lang === "hinglish") {
    return {
      id: "welcome",
      role: "assistant",
      content:
        "Namaste! Main KavachPay Sahayak hoon.\n" +
        "Aap mic dabakar bol sakte hain ya niche button tap karein:\n" +
        "1. Paise bhejne se pehle check karein.\n" +
        "2. Paise kat gaye hon to 1930 aur cybercrime.gov.in complaint mein help lein.",
      quickReplies: [
        "Maine paise bhej diye",
        "Digital Arrest call aayi hai",
        "Complaint draft likho",
      ],
      actions: DEFAULT_ACTIONS,
    };
  }
  return {
    id: "welcome",
    role: "assistant",
    content:
      "Namaste! I am KavachPay Sahayak — your voice-guided safety helper.\n" +
      "Tap the microphone to speak or choose a quick option below:\n" +
      "1. Before paying: check if a call, link, or QR looks safe.\n" +
      "2. After fraud: step-by-step help to call 1930 and file your complaint.",
    quickReplies: [
      "I already sent money",
      "Threatening Digital Arrest call",
      "Help me file on cybercrime.gov.in",
    ],
    actions: DEFAULT_ACTIONS,
  };
}

function buildOfflineEmergencyTurn(stage: AssistantStage): ChatTurn {
  if (stage === "before") {
    return {
      id: `offline-${Date.now()}`,
      role: "assistant",
      fallbackUsed: true,
      content:
        "Offline emergency checklist (before paying):\n" +
        "1. Never enter a UPI PIN or scan a QR code to receive money or a refund.\n" +
        "2. Real Police, CBI, TRAI, or banks never ask for OTPs or threaten Digital Arrest on a call.\n" +
        "3. Hang up and check directly inside your official bank or UPI app.",
      actions: DEFAULT_ACTIONS,
      quickReplies: ["I already sent money", "Open bank helplines"],
    };
  }
  return {
    id: `offline-${Date.now()}`,
    role: "assistant",
    fallbackUsed: true,
    content:
      "Connection unavailable — follow these urgent official steps right now:\n" +
      "1. Hang up and disconnect from the caller. Remove AnyDesk/TeamViewer if installed.\n" +
      "2. Call 1930 immediately (first 1–2 hours give the best chance to freeze stolen money).\n" +
      "3. Call your bank's official 24×7 fraud helpline and file on cybercrime.gov.in.",
    actions: DEFAULT_ACTIONS,
    quickReplies: ["Open bank helplines", "Before paying tips"],
  };
}

export function VoiceAssistantDrawer({
  open,
  onOpen,
  onClose,
  language,
  elderMode,
  caseContext = null,
  onOpenRecoveryGuide,
}: VoiceAssistantDrawerProps) {
  const langMeta = getLanguageMeta(language);
  const speechSupported = useMemo(() => Boolean(getSpeechCtor()), []);
  const ttsSupported = typeof window !== "undefined" && "speechSynthesis" in window;

  const [stage, setStage] = useState<AssistantStage>("auto");
  const [turns, setTurns] = useState<ChatTurn[]>(() => [buildInitialGreeting(language)]);
  const [draftInput, setDraftInput] = useState("");
  const [sending, setSending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Voice Input state
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [autoSpeakReply, setAutoSpeakReply] = useState(true);

  // Voice Output state
  const [speakingTurnId, setSpeakingTurnId] = useState<string | null>(null);
  const [loadingTtsId, setLoadingTtsId] = useState<string | null>(null);

  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const wantListenRef = useRef(false);
  const restartTimerRef = useRef<number | null>(null);
  const lastFinalRef = useRef("");
  const interimRef = useRef("");
  const draftRef = useRef("");
  draftRef.current = draftInput;
  const aiAudioRef = useRef<HTMLAudioElement | null>(null);
  const aiAudioUrlRef = useRef<string | null>(null);
  const voicesTimerRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const turnsRef = useRef(turns);
  turnsRef.current = turns;

  // Sync welcome greeting only if user hasn't started chatting yet
  useEffect(() => {
    setTurns((prev) =>
      prev.length === 1 && prev[0].id === "welcome"
        ? [buildInitialGreeting(language)]
        : prev
    );
  }, [language]);

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() =>
        bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })
      );
    }
  }, [turns, open, sending]);

  const stopVoiceOutput = () => {
    if (voicesTimerRef.current !== null) {
      window.clearTimeout(voicesTimerRef.current);
      voicesTimerRef.current = null;
    }
    if (ttsSupported) {
      window.speechSynthesis.onvoiceschanged = null;
      window.speechSynthesis.cancel();
    }
    if (aiAudioRef.current) {
      aiAudioRef.current.pause();
      aiAudioRef.current.currentTime = 0;
      aiAudioRef.current = null;
    }
    if (aiAudioUrlRef.current) {
      URL.revokeObjectURL(aiAudioUrlRef.current);
      aiAudioUrlRef.current = null;
    }
    setSpeakingTurnId(null);
  };

  const stopListening = (flushInterim = true): string => {
    wantListenRef.current = false;
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    let merged = draftRef.current;
    if (flushInterim && interimRef.current.trim()) {
      const existing = draftRef.current.trim();
      const extra = interimRef.current.trim();
      merged = (existing ? `${existing} ${extra}` : extra).slice(0, 1200);
      setDraftInput(merged);
    }
    try {
      recRef.current?.stop();
    } catch {
      // Ignore
    }
    recRef.current = null;
    interimRef.current = "";
    setInterimText("");
    setIsListening(false);
    return merged;
  };

  useEffect(() => {
    if (!open) {
      stopListening(false);
      stopVoiceOutput();
      return undefined;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, onClose]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      stopListening(false);
      stopVoiceOutput();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const speakText = (turnId: string, text: string) => {
    if (!ttsSupported) return;
    stopVoiceOutput();
    const clean = text.replace(/\n+/g, ". ").slice(0, 900);
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = langMeta.bcp47;
    utterance.rate = elderMode ? 0.85 : 0.93;

    const runSpeak = () => {
      const voices = window.speechSynthesis.getVoices();
      const exact =
        voices.find((v) => v.lang.toLowerCase() === langMeta.bcp47.toLowerCase()) ??
        voices.find((v) => v.lang.toLowerCase().startsWith(language));
      const fallback =
        exact ??
        voices.find((v) => v.lang.toLowerCase() === "en-in") ??
        voices.find((v) => v.lang.toLowerCase().startsWith("en"));
      if (fallback) utterance.voice = fallback;
      utterance.onstart = () => setSpeakingTurnId(turnId);
      utterance.onend = () => setSpeakingTurnId(null);
      utterance.onerror = () => {
        setSpeakingTurnId(null);
        setVoiceError("Device voice unavailable here — try the AI Voice button on the reply.");
      };
      window.speechSynthesis.speak(utterance);
    };

    if (window.speechSynthesis.getVoices().length === 0) {
      let fired = false;
      voicesTimerRef.current = window.setTimeout(() => {
        voicesTimerRef.current = null;
        if (!fired) {
          fired = true;
          runSpeak();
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
          runSpeak();
        }
      };
    } else {
      runSpeak();
    }
  };

  const playServerAiVoice = async (turnId: string, text: string) => {
    stopVoiceOutput();
    setVoiceError(null);
    setLoadingTtsId(turnId);
    try {
      const blob = await synthesizeSpeechTts(text.slice(0, 600), language);
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      aiAudioRef.current = audio;
      aiAudioUrlRef.current = url;
      audio.onplay = () => setSpeakingTurnId(turnId);
      audio.onended = () => stopVoiceOutput();
      audio.onerror = () => {
        stopVoiceOutput();
        setVoiceError("Could not play AI Voice audio. Tap Listen for device voice.");
      };
      await audio.play();
    } catch {
      stopVoiceOutput();
      setVoiceError("AI Voice is temporarily unavailable. Tap Listen for device voice.");
    } finally {
      setLoadingTtsId(null);
    }
  };

  const sendMessage = async (
    rawText: string,
    options?: { spoken?: boolean; overrideStage?: AssistantStage }
  ) => {
    const cleaned = rawText.trim();
    if (!cleaned || sending) return;
    setVoiceError(null);
    stopVoiceOutput();

    const activeStage = options?.overrideStage ?? stage;
    const userTurn: ChatTurn = {
      id: `user-${Date.now()}`,
      role: "user",
      content: cleaned,
    };
    const nextTurns = [...turnsRef.current, userTurn];
    setTurns(nextTurns);
    setDraftInput("");
    setSending(true);

    const apiMessages: AssistantMessage[] = nextTurns
      .filter((t) => t.id !== "welcome")
      .slice(-10)
      .map((t) => ({ role: t.role, content: t.content }));

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const data = await sendAssistantChat({
        messages: apiMessages,
        language,
        simpleMode: true,
        stage: activeStage,
        caseContext,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      const replyTurn: ChatTurn = {
        id: `bot-${Date.now()}`,
        role: "assistant",
        content: data.reply,
        quickReplies: data.quick_replies,
        actions: data.actions,
        complaintDraft: data.complaint_draft,
        fallbackUsed: data.fallback_used,
      };
      setTurns((prev) => [...prev, replyTurn]);
      if (autoSpeakReply && options?.spoken && ttsSupported) {
        speakText(replyTurn.id, replyTurn.content);
      }
    } catch {
      if (controller.signal.aborted) return;
      const fallbackTurn = buildOfflineEmergencyTurn(activeStage);
      setTurns((prev) => [...prev, fallbackTurn]);
      if (autoSpeakReply && options?.spoken && ttsSupported) {
        speakText(fallbackTurn.id, fallbackTurn.content);
      }
    } finally {
      if (abortRef.current === controller) {
        setSending(false);
      }
    }
  };

  const startListeningSession = () => {
    const Ctor = getSpeechCtor();
    if (!Ctor) {
      setVoiceError(
        "Voice typing is unavailable in this browser. Type below or tap a quick button."
      );
      wantListenRef.current = false;
      setIsListening(false);
      return;
    }

    try {
      const rec = new Ctor();
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.lang = langMeta.bcp47;

      rec.onresult = (event: SpeechRecognitionEventLike) => {
        let finalChunk = "";
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const item = event.results[i];
          const text = (item?.[0]?.transcript ?? "").trim();
          if (!text) continue;
          if (item.isFinal) {
            if (text === lastFinalRef.current) continue;
            lastFinalRef.current = text;
            finalChunk = finalChunk ? `${finalChunk} ${text}` : text;
          } else {
            interim = interim ? `${interim} ${text}` : text;
          }
        }
        interimRef.current = interim;
        setInterimText(interim);
        if (finalChunk) {
          const prev = draftRef.current.trim();
          setDraftInput((prev ? `${prev} ${finalChunk}` : finalChunk).slice(0, 1200));
        }
      };

      rec.onerror = (event: SpeechRecognitionErrorEventLike) => {
        if (event.error === "no-speech" || event.error === "aborted") {
          return;
        }
        wantListenRef.current = false;
        setIsListening(false);
        setInterimText("");
        interimRef.current = "";
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setVoiceError("Allow microphone permission in your browser to speak.");
        } else {
          setVoiceError(`Voice input stopped (${event.error}). You can type or tap a button.`);
        }
      };

      rec.onend = () => {
        recRef.current = null;
        if (wantListenRef.current) {
          restartTimerRef.current = window.setTimeout(() => {
            restartTimerRef.current = null;
            if (wantListenRef.current) startListeningSession();
          }, 250);
          return;
        }
        setIsListening(false);
        setInterimText("");
        interimRef.current = "";
      };

      recRef.current = rec;
      rec.start();
      setIsListening(true);
    } catch {
      wantListenRef.current = false;
      setIsListening(false);
      setVoiceError("Could not start microphone. You can type or tap a quick button.");
    }
  };

  const handleToggleMic = () => {
    setVoiceError(null);
    stopVoiceOutput();
    if (isListening || wantListenRef.current) {
      const spokenText = stopListening(true);
      if (spokenText.trim()) {
        void sendMessage(spokenText, { spoken: true });
      }
      return;
    }
    lastFinalRef.current = "";
    interimRef.current = "";
    wantListenRef.current = true;
    startListeningSession();
  };

  const handleCopyDraft = async (id: string, draft: IncidentReportDraft) => {
    const content = `Helpline: ${draft.helpline}\nSubject: ${draft.subject}\n\n${draft.body}`;
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((p) => (p === id ? null : p)), 2000);
    } catch {
      setVoiceError("Clipboard blocked — please select and copy the complaint text manually.");
    }
  };

  const handleStageSelect = (nextStage: AssistantStage) => {
    setStage(nextStage);
    if (nextStage === "after") {
      void sendMessage("I already sent money or got scammed. Tell me the exact steps to freeze and file a complaint.", {
        overrideStage: "after",
      });
    } else if (nextStage === "before") {
      void sendMessage("Before I pay or share anything, tell me what to check so I stay safe.", {
        overrideStage: "before",
      });
    }
  };

  const renderAction = (action: AssistantAction) => {
    if (action.kind === "internal") {
      return (
        <button
          key={action.id}
          type="button"
          onClick={() => {
            onClose();
            onOpenRecoveryGuide();
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-950 transition"
        >
          <LifeBuoy className="h-3.5 w-3.5 shrink-0" />
          <span>{action.label}</span>
        </button>
      );
    }
    if (action.kind === "tel") {
      return (
        <a
          key={action.id}
          href={action.href}
          className="inline-flex items-center gap-1.5 rounded-xl bg-rose-700 hover:bg-rose-800 px-3 py-1.5 text-xs font-bold text-white transition"
        >
          <PhoneCall className="h-3.5 w-3.5 shrink-0" />
          <span>{action.label}</span>
        </a>
      );
    }
    const parsed = parseSafeHttpUrl(action.href);
    if (!parsed.safe) return null;
    return (
      <a
        key={action.id}
        href={action.href}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-300 bg-cyan-50 hover:bg-cyan-100 px-3 py-1.5 text-xs font-bold text-cyan-950 transition"
      >
        <span>{action.label}</span>
        <ExternalLink className="h-3 w-3 shrink-0" />
      </a>
    );
  };

  return (
    <>
      {/* Floating Launcher Button */}
      {!open && (
        <button
          type="button"
          onClick={onOpen}
          aria-label="Open KavachPay Sahayak voice assistant"
          className="no-print fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 rounded-full kavach-btn-voice border border-white/25 px-4 py-3.5 text-sm font-bold text-white shadow-[0_12px_30px_-10px_rgba(30,64,175,0.65)] hover:scale-[1.02] active:scale-[0.98] transition"
        >
          <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-white/15">
            <Mic className="h-3.5 w-3.5" />
            <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-teal-300 animate-pulse" />
          </span>
          <span>Ask Sahayak</span>
        </button>
      )}

      {/* Drawer / Mobile Sheet */}
      {open && (
        <div
          className="no-print fixed inset-0 z-50 flex justify-end bg-[#061826]/55 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="KavachPay Sahayak voice-enabled fraud assistant"
          onClick={onClose}
        >
          <aside
            className="flex flex-col w-full sm:max-w-lg h-full bg-[#f4f8fb] shadow-2xl border-l border-[#d5e2eb] animate-fade-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="kavach-modal-header text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-10 w-10 rounded-xl bg-teal-400/20 border border-teal-300/35 flex items-center justify-center shrink-0">
                  <MessageCircleHeart className="h-5 w-5 text-teal-300" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-extrabold leading-tight truncate">
                    KavachPay Sahayak
                  </h2>
                  <p className="text-xs text-sky-100/80 truncate">
                    Voice guide — before or after fraud ({langMeta.nativeName})
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    stopVoiceOutput();
                    stopListening(false);
                    setStage("auto");
                    setTurns([buildInitialGreeting(language)]);
                  }}
                  title="Clear chat"
                  className="rounded-lg bg-white/10 hover:bg-white/20 p-2 text-sky-100 transition"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Sahayak"
                  className="rounded-lg bg-white/10 hover:bg-white/20 p-2 text-white transition"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Stage Selector & Privacy Notice */}
            <div className="bg-white border-b border-[#d5e2eb] px-4 py-2.5 space-y-2 shrink-0">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: "before", label: "Before Paying" },
                    { id: "after", label: "Already Scammed" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    disabled={sending}
                    onClick={() => handleStageSelect(item.id)}
                    className={`rounded-full px-3 py-1.5 text-xs font-bold border transition ${
                      stage === item.id
                        ? item.id === "after"
                          ? "bg-rose-700 border-rose-700 text-white"
                          : "bg-[#0b6477] border-[#0b6477] text-white"
                        : "bg-slate-50 border-slate-300 text-slate-800 hover:bg-slate-100"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
                <label className="ml-auto inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={autoSpeakReply}
                    onChange={(e) => setAutoSpeakReply(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-blue-700"
                  />
                  <span>Speak reply</span>
                </label>
              </div>
              <p className="flex items-center gap-1.5 text-[11px] text-slate-600">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                <span>Never share OTP, UPI PIN, CVV, or password here.</span>
              </p>
            </div>

            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto thin-scrollbar px-4 py-4 space-y-4">
              {turns.map((turn, idx) => {
                const isBot = turn.role === "assistant";
                const isLatestBot = isBot && idx === turns.length - 1;
                return (
                  <div
                    key={turn.id}
                    className={`flex flex-col gap-2 ${isBot ? "items-start" : "items-end"}`}
                  >
                    <div
                      className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap shadow-xs ${
                        isBot
                          ? "bg-white border border-[#d5e2eb] text-[#082032]"
                          : "kavach-btn-primary text-white"
                      }`}
                    >
                      {turn.content}
                    </div>

                    {isBot && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {ttsSupported && (
                          <button
                            type="button"
                            onClick={() =>
                              speakingTurnId === turn.id
                                ? stopVoiceOutput()
                                : speakText(turn.id, turn.content)
                            }
                            className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 text-[11px] font-bold text-blue-900 transition"
                          >
                            {speakingTurnId === turn.id ? (
                              <>
                                <VolumeX className="h-3.5 w-3.5" />
                                <span>Stop</span>
                              </>
                            ) : (
                              <>
                                <Volume2 className="h-3.5 w-3.5" />
                                <span>Listen</span>
                              </>
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={loadingTtsId === turn.id}
                          onClick={() => void playServerAiVoice(turn.id, turn.content)}
                          className="inline-flex items-center gap-1 rounded-full border border-cyan-200 bg-cyan-50 hover:bg-cyan-100 disabled:opacity-50 px-2.5 py-1 text-[11px] font-bold text-cyan-900 transition"
                        >
                          <Sparkles className="h-3 w-3" />
                          <span>{loadingTtsId === turn.id ? "Loading…" : "AI Voice"}</span>
                        </button>
                        {turn.fallbackUsed && (
                          <span className="text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5">
                            Offline safe guide
                          </span>
                        )}
                      </div>
                    )}

                    {isBot && turn.actions && turn.actions.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {turn.actions.map(renderAction)}
                      </div>
                    )}

                    {isBot && turn.complaintDraft && (
                      <div className="w-full rounded-xl border border-rose-200 bg-rose-50/70 p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-rose-950">
                            Ready Complaint Draft ({turn.complaintDraft.helpline})
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleCopyDraft(turn.id, turn.complaintDraft!)}
                            className="inline-flex items-center gap-1 rounded-lg bg-white border border-rose-300 hover:bg-rose-100 px-2.5 py-1 text-[11px] font-bold text-rose-900 transition"
                          >
                            {copiedId === turn.id ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-700" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                <span>Copy Draft</span>
                              </>
                            )}
                          </button>
                        </div>
                        <p className="text-xs font-bold text-[#082032]">
                          {turn.complaintDraft.subject}
                        </p>
                        <pre className="whitespace-pre-wrap text-[11px] font-mono text-slate-800 bg-white border border-rose-200/80 rounded-lg p-2.5 max-h-48 overflow-y-auto thin-scrollbar">
                          {turn.complaintDraft.body}
                        </pre>
                      </div>
                    )}

                    {isLatestBot && turn.quickReplies && turn.quickReplies.length > 0 && !sending && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {turn.quickReplies.map((qr) => (
                          <button
                            key={qr}
                            type="button"
                            onClick={() => void sendMessage(qr)}
                            className="rounded-full border border-[#0b6477]/35 bg-white hover:bg-cyan-50 px-3 py-1.5 text-xs font-semibold text-[#084d62] transition"
                          >
                            {qr}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {sending && (
                <div className="inline-flex items-center gap-2 rounded-2xl bg-white border border-[#d5e2eb] px-4 py-3 text-sm font-medium text-slate-700">
                  <Loader2 className="h-4 w-4 animate-spin text-cyan-700" />
                  <span>Preparing simple steps…</span>
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {/* Bottom Voice + Text Composer */}
            <div className="bg-white border-t border-[#d5e2eb] p-3.5 space-y-2.5 shrink-0">
              {voiceError && (
                <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-950">
                  {voiceError}
                </p>
              )}

              {isListening && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-900">
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-600 animate-ping shrink-0" />
                    <span className="truncate">
                      Listening ({langMeta.bcp47})… {interimText ? `"${interimText}"` : "Speak now"}
                    </span>
                  </span>
                </div>
              )}

              <div className="flex items-end gap-2">
                {speechSupported && (
                  <button
                    type="button"
                    disabled={sending}
                    onClick={handleToggleMic}
                    aria-label={isListening ? "Stop and send voice message" : "Speak to Sahayak"}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-3 text-xs font-bold text-white shrink-0 transition disabled:opacity-50 ${
                      isListening
                        ? "bg-rose-600 hover:bg-rose-700 animate-pulse"
                        : "kavach-btn-voice"
                    }`}
                  >
                    {isListening ? (
                      <>
                        <MicOff className="h-4 w-4" />
                        <span>Send</span>
                      </>
                    ) : (
                      <>
                        <Mic className="h-4 w-4" />
                        <span className="hidden sm:inline">Speak</span>
                      </>
                    )}
                  </button>
                )}

                <textarea
                  rows={2}
                  maxLength={1200}
                  value={draftInput}
                  onChange={(e) => setDraftInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      const flushed = isListening ? stopListening(true) : draftInput;
                      void sendMessage(flushed, { spoken: isListening });
                    }
                  }}
                  placeholder={
                    speechSupported
                      ? "Tap Speak or type what happened…"
                      : "Type what happened…"
                  }
                  className="flex-1 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white px-3 py-2 text-sm text-[#082032] placeholder:text-slate-400 focus:border-[#0b6477] focus:outline-none focus:ring-2 focus:ring-cyan-700/15 resize-none"
                />

                <button
                  type="button"
                  disabled={sending || (!draftInput.trim() && !interimText.trim())}
                  onClick={() => {
                    const flushed = isListening ? stopListening(true) : draftInput;
                    void sendMessage(flushed, { spoken: isListening });
                  }}
                  aria-label="Send message"
                  className="inline-flex items-center justify-center rounded-xl kavach-btn-primary disabled:bg-slate-300 disabled:shadow-none px-3.5 py-3 text-white shrink-0 transition"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}

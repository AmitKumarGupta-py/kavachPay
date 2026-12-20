import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  FileText,
  Upload,
  SearchCheck,
  Loader2,
  AlertCircle,
  RotateCcw,
  Trash2,
  X,
  ClipboardPaste,
  Radar,
  FileCheck2,
  StopCircle,
  Mic,
  MicOff,
  PhoneIncoming,
  Volume2,
  Square,
  AudioLines,
  Camera,
  Languages,
} from "lucide-react";
import {
  LANGUAGE_OPTIONS,
  UI_COPY,
  getLanguageMeta,
  type AppLanguage,
} from "../i18n";
import { detectInputLanguage } from "../utils/languageDetect";
import { decodeQrFromImageFile } from "../utils/qrDecoder";
import { extractUpiLinks } from "../utils/upiParser";
import { defangUrlsInText } from "../utils/urlSafety";

const DEFAULT_MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const DEFAULT_MAX_TEXT_CHARS = 12000;
const MAX_RECORDING_SECONDS = 90;

const ALLOWED_DOC_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/pdf",
]);
const ALLOWED_DOC_EXTENSIONS = /\.(png|jpe?g|webp|pdf)$/i;

const ALLOWED_AUDIO_TYPES = new Set([
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/wave",
  "audio/webm",
  "video/webm",
  "audio/ogg",
  "audio/opus",
  "audio/x-opus+ogg",
  "audio/mp4",
  "audio/m4a",
  "audio/x-m4a",
]);
const UNSUPPORTED_AMR_TYPES = new Set([
  "audio/amr",
  "audio/amr-wb",
  "audio/3gpp",
]);
const ALLOWED_AUDIO_EXTENSIONS = /\.(mp3|wav|webm|ogg|opus|m4a|mp4)$/i;
const AMR_EXTENSION = /\.amr$/i;

export type InputTab = "text" | "file" | "voice";
export type VoiceSubMode = "dictate" | "audio";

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

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

interface InputPanelProps {
  language: AppLanguage;
  activeTab: InputTab;
  onTabChange: (tab: InputTab) => void;
  textContent: string;
  onTextChange: (value: string) => void;
  selectedFile: File | null;
  onFileChange: (file: File | null) => void;
  fileContext: string;
  onFileContextChange: (value: string) => void;
  audioFile: File | null;
  onAudioFileChange: (file: File | null) => void;
  audioContext: string;
  onAudioContextChange: (value: string) => void;
  voiceSubMode: VoiceSubMode;
  onVoiceSubModeChange: (mode: VoiceSubMode) => void;
  verificationRequested: boolean;
  onVerificationChange: (checked: boolean) => void;
  autoSpeak: boolean;
  onAutoSpeakChange: (checked: boolean) => void;
  loading: boolean;
  error: string | null;
  elderMode?: boolean;
  modalOpen?: boolean;
  maxTextChars?: number;
  maxUploadBytes?: number;
  onLanguageChange?: (lang: AppLanguage) => void;
  onOpenCameraQr?: () => void;
  onSubmitText: (overrideText?: string) => void;
  onSubmitFile: (qrPayloads?: string[]) => void;
  onSubmitAudio: (overrideFile?: File) => void;
  onCancel?: () => void;
  onRetry: () => void;
}

interface QuickPreScan {
  urls: string[];
  upiHandles: string[];
  gstins: string[];
  urgentCues: string[];
}

function runClientPreScan(text: string): QuickPreScan {
  if (!text.trim()) {
    return { urls: [], upiHandles: [], gstins: [], urgentCues: [] };
  }
  const urlMatches =
    text.match(/https?:\/\/[^\s"'<>]+|\bwww\.[^\s"'<>]+|\bupi:\/\/(?:pay|collect|mandate)\?[^\s"'<>]+/gi) ?? [];
  const upiMatches =
    text.match(
      /\b[a-z0-9._-]{2,}@(?:ok[a-z]+|ybl|ibl|axl|paytm|upi|sbi|hdfcbank|icici|axisbank|kotak)\b/gi
    ) ?? [];
  const gstinMatches =
    text.match(/\b\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b/gi) ?? [];

  const cues: string[] = [];
  if (/\b(digital\s+arrest|cbi|mumbai\s+police|cyber\s+police|trai|customs\s+officer)\b|डिजिटल\s*अरेस्ट|டிஜிட்டல்\s*அரெஸ்ட்|డిజిటల్\s*అరెస్ట్|ডিজিটাল\s*অ্যারেস্ট/i.test(text)) {
    cues.push("Vishing / Authority impersonation");
  }
  if (/\b(do\s+not\s+disconnect|don't\s+hang\s*up|stay\s+on\s+(?:the\s+)?(?:call|video)|safe\s+account|verification\s+account)\b|मत\s+काट|कट\s+करू\s+नका/i.test(text)) {
    cues.push("Call coercion / Safe-account trap");
  }
  if (/\b(upi\s*pin|enter\s+pin|mpin)\b|यूपीआई\s*पिन|पिन\s+(?:डालो|टाका)/i.test(text)) cues.push("PIN prompt");
  if (/\b(otp|cvv|password)\b|ओटीपी|पासवर्ड|ஓடிபி|ఓటీపీ|ওটিপি/i.test(text)) cues.push("OTP/Credential");
  if (/\b(anydesk|teamviewer|quicksupport|rustdesk|screen\s*share)\b/i.test(text)) {
    cues.push("Remote access app");
  }
  if (/\b(qr\s*code|scan\s+.*qr)\b/i.test(text)) cues.push("QR scan request");
  if (/\b(urgent|immediately|blocked|frozen|suspend|expires|disconnect|guaranteed\s+return|prepaid\s+task)\b|खाता\s+(?:बंद|ब्लॉक)|तुरंत/i.test(text)) {
    cues.push("Urgency / scam pressure");
  }

  return {
    urls: Array.from(new Set(urlMatches)).slice(0, 3),
    upiHandles: Array.from(new Set(upiMatches)).slice(0, 3),
    gstins: Array.from(new Set(gstinMatches)).slice(0, 2),
    urgentCues: cues,
  };
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function InputPanel({
  language,
  activeTab,
  onTabChange,
  textContent,
  onTextChange,
  selectedFile,
  onFileChange,
  fileContext,
  onFileContextChange,
  audioFile,
  onAudioFileChange,
  audioContext,
  onAudioContextChange,
  voiceSubMode,
  onVoiceSubModeChange,
  verificationRequested,
  onVerificationChange,
  autoSpeak,
  onAutoSpeakChange,
  loading,
  error,
  elderMode = false,
  modalOpen = false,
  maxTextChars = DEFAULT_MAX_TEXT_CHARS,
  maxUploadBytes = DEFAULT_MAX_UPLOAD_BYTES,
  onLanguageChange,
  onOpenCameraQr,
  onSubmitText,
  onSubmitFile,
  onSubmitAudio,
  onCancel,
  onRetry,
}: InputPanelProps) {
  const copy = UI_COPY[language];
  const activeLangMeta = getLanguageMeta(language);
  const maxMbLabel = Math.max(1, Math.round(maxUploadBytes / (1024 * 1024)));
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  const [dragActive, setDragActive] = useState(false);
  const [audioDragActive, setAudioDragActive] = useState(false);
  const [clientFileError, setClientFileError] = useState<string | null>(null);
  const [clientAudioError, setClientAudioError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [decodedQrValues, setDecodedQrValues] = useState<string[]>([]);
  const [pasteHint, setPasteHint] = useState<string | null>(null);

  // Live Speech-to-Text dictation state (auto-synced with app language, overridable per call)
  const [speechLang, setSpeechLang] = useState<string>(activeLangMeta.bcp47);
  const [isDictating, setIsDictating] = useState(false);

  useEffect(() => {
    setSpeechLang(activeLangMeta.bcp47);
  }, [activeLangMeta.bcp47]);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [speechHint, setSpeechHint] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const wantDictatingRef = useRef(false);
  const dictationFatalErrorRef = useRef(false);
  const dictationErrorCountRef = useRef(0);
  const dictationRestartTimerRef = useRef<number | null>(null);
  const lastFinalChunkRef = useRef("");
  const interimRef = useRef("");
  const speechLangRef = useRef(speechLang);
  speechLangRef.current = speechLang;
  const textContentRef = useRef(textContent);
  textContentRef.current = textContent;
  const onTextChangeRef = useRef(onTextChange);
  onTextChangeRef.current = onTextChange;
  const onAudioFileChangeRef = useRef(onAudioFileChange);
  onAudioFileChangeRef.current = onAudioFileChange;
  const onSubmitAudioRef = useRef(onSubmitAudio);
  onSubmitAudioRef.current = onSubmitAudio;
  const maxTextCharsRef = useRef(maxTextChars);
  maxTextCharsRef.current = maxTextChars;

  // Live Audio Recording (MediaRecorder) + live mic volume meter state
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [isFinalizingAudio, setIsFinalizingAudio] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [speakerphonePreset, setSpeakerphonePreset] = useState(true);
  const [micLevel, setMicLevel] = useState(0);
  const [audioInfoNote, setAudioInfoNote] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const meterRafRef = useRef<number | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const pendingAutoSubmitRef = useRef(false);
  const recordingLimitHitRef = useRef(false);

  const detectedTextLang = useMemo(() => detectInputLanguage(textContent), [textContent]);
  const showLangSuggestion = Boolean(
    onLanguageChange &&
      detectedTextLang &&
      detectedTextLang !== language &&
      !(language === "hinglish" && detectedTextLang === "hi")
  );
  const qrUpiLinks = useMemo(() => extractUpiLinks(decodedQrValues), [decodedQrValues]);

  const speechSupported = useMemo(() => Boolean(getSpeechRecognitionCtor()), []);
  const recorderSupported =
    typeof window !== "undefined" &&
    typeof navigator !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== "undefined";

  const preScan = useMemo(() => runClientPreScan(textContent), [textContent]);
  const hasPreScanSignals =
    preScan.urls.length > 0 ||
    preScan.upiHandles.length > 0 ||
    preScan.gstins.length > 0 ||
    preScan.urgentCues.length > 0;

  useEffect(() => {
    let active = true;
    if (selectedFile && selectedFile.type.startsWith("image/")) {
      const url = URL.createObjectURL(selectedFile);
      setPreviewUrl(url);
      void decodeQrFromImageFile(selectedFile).then((values) => {
        if (active) setDecodedQrValues(values);
      });
      return () => {
        active = false;
        URL.revokeObjectURL(url);
      };
    }
    setPreviewUrl(null);
    setDecodedQrValues([]);
    return undefined;
  }, [selectedFile]);

  useEffect(() => {
    if (audioFile) {
      const url = URL.createObjectURL(audioFile);
      setAudioPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    }
    setAudioPreviewUrl(null);
    return undefined;
  }, [audioFile]);

  // Clean up mic / speech recognition on unmount
  useEffect(() => {
    return () => {
      wantDictatingRef.current = false;
      pendingAutoSubmitRef.current = false;
      if (dictationRestartTimerRef.current !== null) {
        window.clearTimeout(dictationRestartTimerRef.current);
        dictationRestartTimerRef.current = null;
      }
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore stop errors
      }
      if (recordTimerRef.current !== null) {
        window.clearInterval(recordTimerRef.current);
      }
      if (meterRafRef.current !== null) {
        cancelAnimationFrame(meterRafRef.current);
      }
      void audioCtxRef.current?.close();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // Stop active dictation or audio capture cleanly if user switches tab/submode
  useEffect(() => {
    if (activeTab !== "voice" || voiceSubMode !== "dictate") {
      if (wantDictatingRef.current || recognitionRef.current) {
        stopDictation(true);
      }
    }
    if (activeTab !== "voice" || voiceSubMode !== "audio") {
      if (isRecordingAudio) {
        pendingAutoSubmitRef.current = false;
        stopAudioRecording();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, voiceSubMode]);

  const stopDictation = (flushInterim = true): string => {
    wantDictatingRef.current = false;
    dictationFatalErrorRef.current = false;
    if (dictationRestartTimerRef.current !== null) {
      window.clearTimeout(dictationRestartTimerRef.current);
      dictationRestartTimerRef.current = null;
    }
    let merged = textContentRef.current;
    if (flushInterim && interimRef.current.trim()) {
      const existing = textContentRef.current.trim();
      const extra = interimRef.current.trim();
      merged = (existing ? `${existing} ${extra}` : extra).slice(0, maxTextCharsRef.current);
      onTextChangeRef.current(merged);
    }
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore
    }
    recognitionRef.current = null;
    interimRef.current = "";
    setIsDictating(false);
    setInterimTranscript("");
    setSpeechHint(null);
    return merged;
  };

  const startRecognitionSession = () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      wantDictatingRef.current = false;
      setSpeechError(
        "Live browser dictation is not supported here. Click 'Record Call Audio' below for better accuracy in all browsers."
      );
      setIsDictating(false);
      return;
    }

    try {
      const rec = new Ctor();
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.lang = speechLangRef.current;

      rec.onresult = (event: SpeechRecognitionEventLike) => {
        let finalAdded = "";
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const resultItem = event.results[i];
          const chunk = (resultItem?.[0]?.transcript ?? "").trim();
          if (!chunk) continue;
          if (resultItem.isFinal) {
            // Android Chrome can emit duplicate finalized chunks across restarts
            if (chunk === lastFinalChunkRef.current) continue;
            lastFinalChunkRef.current = chunk;
            finalAdded = finalAdded ? `${finalAdded} ${chunk}` : chunk;
          } else {
            interim = interim ? `${interim} ${chunk}` : chunk;
          }
        }
        interimRef.current = interim;
        setInterimTranscript(interim);
        if (finalAdded) {
          dictationErrorCountRef.current = 0;
          setSpeechHint(null);
          const existing = textContentRef.current.trim();
          const joined = existing ? `${existing} ${finalAdded}` : finalAdded;
          onTextChangeRef.current(joined.slice(0, maxTextCharsRef.current));
        }
      };

      rec.onerror = (event: SpeechRecognitionErrorEventLike) => {
        const errCode = event.error || "unknown";
        if (errCode === "no-speech" || errCode === "aborted") {
          // Browsers emit no-speech/aborted on brief pauses; keep session alive via onend auto-restart.
          if (errCode === "no-speech" && wantDictatingRef.current) {
            setSpeechHint(
              "Still listening… speak closer to the mic, or switch to 'Record Call Audio' for speakerphone calls."
            );
          }
          return;
        }
        if (
          errCode === "not-allowed" ||
          errCode === "service-not-allowed" ||
          errCode === "audio-capture" ||
          errCode === "network"
        ) {
          dictationFatalErrorRef.current = true;
          wantDictatingRef.current = false;
          if (errCode === "not-allowed" || errCode === "service-not-allowed") {
            setSpeechError(
              "Microphone or browser speech service permission denied. Allow mic access, or switch to 'Record Call Audio'."
            );
          } else if (errCode === "audio-capture") {
            setSpeechError(
              "No working microphone detected (or another call app holds it). Check your mic or upload a recording."
            );
          } else {
            setSpeechError(
              "Browser speech service hit a network error. Switch to 'Record Call Audio' to transcribe via Gemini AI directly."
            );
          }
          setIsDictating(false);
          setInterimTranscript("");
          interimRef.current = "";
          return;
        }
        dictationErrorCountRef.current += 1;
        if (dictationErrorCountRef.current >= 3) {
          dictationFatalErrorRef.current = true;
          wantDictatingRef.current = false;
          setSpeechError(
            `Voice recognition stopped (${errCode}). Try 'Record Call Audio' for reliable speakerphone transcription.`
          );
          setIsDictating(false);
          setInterimTranscript("");
          interimRef.current = "";
        }
      };

      rec.onend = () => {
        recognitionRef.current = null;
        if (wantDictatingRef.current && !dictationFatalErrorRef.current) {
          // Auto-restart after browser silence timeouts so dictation never dies mid-call
          if (dictationRestartTimerRef.current !== null) {
            window.clearTimeout(dictationRestartTimerRef.current);
          }
          dictationRestartTimerRef.current = window.setTimeout(() => {
            dictationRestartTimerRef.current = null;
            if (wantDictatingRef.current && !dictationFatalErrorRef.current) {
              startRecognitionSession();
            }
          }, 250);
          return;
        }
        setIsDictating(false);
        setInterimTranscript("");
        interimRef.current = "";
      };

      recognitionRef.current = rec;
      rec.start();
      setIsDictating(true);
    } catch {
      wantDictatingRef.current = false;
      setSpeechError(
        "Could not start live dictation. Try 'Record Call Audio' instead."
      );
      setIsDictating(false);
    }
  };

  const toggleDictation = () => {
    setSpeechError(null);
    setSpeechHint(null);
    if (isDictating || wantDictatingRef.current) {
      stopDictation(true);
      return;
    }
    dictationFatalErrorRef.current = false;
    dictationErrorCountRef.current = 0;
    lastFinalChunkRef.current = "";
    interimRef.current = "";
    wantDictatingRef.current = true;
    startRecognitionSession();
  };

  const teardownAudioCaptureUI = () => {
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (meterRafRef.current !== null) {
      cancelAnimationFrame(meterRafRef.current);
      meterRafRef.current = null;
    }
    void audioCtxRef.current?.close();
    audioCtxRef.current = null;
    setMicLevel(0);
  };

  const stopAudioRecording = (autoAnalyzeAfterStop = false) => {
    pendingAutoSubmitRef.current = autoAnalyzeAfterStop;
    teardownAudioCaptureUI();
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      setIsFinalizingAudio(true);
      try {
        recorder.requestData();
      } catch {
        // Some browsers disallow requestData right before stop
      }
      try {
        recorder.stop();
      } catch {
        mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
        setIsFinalizingAudio(false);
        pendingAutoSubmitRef.current = false;
      }
    } else {
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
      pendingAutoSubmitRef.current = false;
    }
    setIsRecordingAudio(false);
  };

  const startAudioRecording = async () => {
    setClientAudioError(null);
    setAudioInfoNote(null);
    pendingAutoSubmitRef.current = false;
    recordingLimitHitRef.current = false;
    if (!recorderSupported) {
      setClientAudioError(
        "Live audio recording is unavailable in this browser. You can still upload an MP3, WAV, M4A, WEBM, OGG, or OPUS recording."
      );
      return;
    }

    try {
      const preferredConstraints: MediaTrackConstraints = speakerphonePreset
        ? { echoCancellation: false, noiseSuppression: false, autoGainControl: true }
        : { echoCancellation: true, noiseSuppression: true, autoGainControl: true };

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: preferredConstraints });
      } catch (constraintErr) {
        const errName =
          constraintErr instanceof DOMException ? constraintErr.name : "";
        if (errName === "NotAllowedError" || errName === "SecurityError") {
          throw constraintErr;
        }
        // Fallback if headset/browser rejects disabled echoCancellation/noiseSuppression
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }

      const audioTracks = stream.getAudioTracks();
      if (audioTracks.length === 0 || audioTracks[0].readyState !== "live") {
        stream.getTracks().forEach((t) => t.stop());
        setClientAudioError(
          "Microphone opened without an active audio stream. Check your input device and retry."
        );
        return;
      }
      mediaStreamRef.current = stream;

      audioTracks[0].onended = () => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
          setAudioInfoNote(
            "Microphone stopped by your device or another app. Saving the audio recorded so far."
          );
          stopAudioRecording(false);
        }
      };

      // Live volume meter via Web Audio API AnalyserNode (resume suspended AudioContext!)
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          if (ctx.state === "suspended") {
            void ctx.resume();
          }
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          audioCtxRef.current = ctx;
          const bins = new Uint8Array(analyser.frequencyBinCount);
          const updateMeter = () => {
            if (!audioCtxRef.current) return;
            if (audioCtxRef.current.state === "suspended") {
              void audioCtxRef.current.resume();
            }
            analyser.getByteFrequencyData(bins);
            let sum = 0;
            for (let i = 0; i < bins.length; i += 1) sum += bins[i];
            const avg = sum / bins.length;
            setMicLevel(Math.min(100, Math.round((avg / 110) * 100)));
            meterRafRef.current = requestAnimationFrame(updateMeter);
          };
          meterRafRef.current = requestAnimationFrame(updateMeter);
        }
      } catch {
        // Non-fatal if AudioContext unavailable
      }

      const preferredMimes = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/ogg;codecs=opus",
        "audio/mp4",
      ];
      const chosenMime =
        preferredMimes.find((m) =>
          typeof MediaRecorder.isTypeSupported === "function"
            ? MediaRecorder.isTypeSupported(m)
            : false
        ) ?? "";

      let recorder: MediaRecorder;
      try {
        recorder = chosenMime
          ? new MediaRecorder(stream, { mimeType: chosenMime })
          : new MediaRecorder(stream);
      } catch {
        recorder = new MediaRecorder(stream);
      }

      audioChunksRef.current = [];
      recorder.ondataavailable = (ev: BlobEvent) => {
        if (ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onerror = () => {
        pendingAutoSubmitRef.current = false;
        teardownAudioCaptureUI();
        stream.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
        setIsRecordingAudio(false);
        setIsFinalizingAudio(false);
        setClientAudioError(
          "Audio recording was interrupted by the browser. Please retry or upload an audio clip."
        );
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
        setIsFinalizingAudio(false);
        const shouldAutoSubmit = pendingAutoSubmitRef.current;
        pendingAutoSubmitRef.current = false;

        const baseMime = (recorder.mimeType || chosenMime || "audio/webm")
          .split(";")[0]
          .toLowerCase();
        const normalizedMime =
          baseMime === "audio/mp4" || baseMime === "video/mp4"
            ? "audio/m4a"
            : baseMime === "video/webm"
            ? "audio/webm"
            : baseMime;
        const ext = normalizedMime.includes("ogg")
          ? "ogg"
          : normalizedMime.includes("m4a")
          ? "m4a"
          : "webm";
        const blob = new Blob(audioChunksRef.current, { type: normalizedMime });
        if (blob.size === 0) {
          setClientAudioError(
            "No audio captured. Check microphone permission and speak closer to the mic."
          );
          return;
        }
        if (blob.size > maxUploadBytesRef.current) {
          setClientAudioError(
            `Recording exceeded ${maxMbLabel} MB (${formatBytes(blob.size)}). Please record a shorter clip.`
          );
          return;
        }
        const recordedFile = new File([blob], `call-recording.${ext}`, {
          type: normalizedMime,
        });
        onAudioFileChangeRef.current(recordedFile);
        if (recordingLimitHitRef.current) {
          setAudioInfoNote(
            "Maximum 90-second clip captured. Review it below or click Analyze Risk."
          );
          recordingLimitHitRef.current = false;
        }
        if (shouldAutoSubmit) {
          onSubmitAudioRef.current(recordedFile);
        }
      };

      mediaRecorderRef.current = recorder;
      setRecordingSeconds(0);
      try {
        recorder.start(250);
      } catch {
        recorder.start();
      }
      setIsRecordingAudio(true);

      recordTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      teardownAudioCaptureUI();
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
      const errName = err instanceof DOMException ? err.name : "";
      if (errName === "NotAllowedError" || errName === "SecurityError") {
        setClientAudioError(
          "Microphone permission denied. Allow microphone access in your browser address bar and retry."
        );
      } else if (errName === "NotFoundError") {
        setClientAudioError(
          "No microphone found. Connect a mic or upload an audio recording instead."
        );
      } else if (errName === "NotReadableError") {
        setClientAudioError(
          "Microphone is currently busy in another app/call. Close the other recorder or upload the saved clip."
        );
      } else {
        setClientAudioError(
          "Could not start audio recording. Please allow microphone permission or upload a recording below."
        );
      }
      setIsRecordingAudio(false);
    }
  };

  useEffect(() => {
    if (isRecordingAudio && recordingSeconds >= MAX_RECORDING_SECONDS) {
      recordingLimitHitRef.current = true;
      stopAudioRecording(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRecordingAudio, recordingSeconds]);

  const validateAndSetFile = (file: File | null) => {
    setClientFileError(null);
    if (!file) {
      onFileChange(null);
      return;
    }
    const typeAllowed =
      ALLOWED_DOC_TYPES.has(file.type) ||
      ((!file.type || file.type === "application/octet-stream") &&
        ALLOWED_DOC_EXTENSIONS.test(file.name));
    if (!typeAllowed) {
      setClientFileError(
        "Unsupported file format. Please upload PNG, JPEG, WEBP, or PDF."
      );
      return;
    }
    if (file.size > maxUploadBytes) {
      setClientFileError(
        `File exceeds ${maxMbLabel} MB limit (${formatBytes(file.size)}). Please choose a smaller file.`
      );
      return;
    }
    onFileChange(file);
  };

  const validateAndSetAudio = (file: File | null) => {
    setClientAudioError(null);
    setAudioInfoNote(null);
    if (!file) {
      onAudioFileChange(null);
      return;
    }
    const baseMime = (file.type || "").split(";")[0].toLowerCase();
    if (UNSUPPORTED_AMR_TYPES.has(baseMime) || AMR_EXTENSION.test(file.name)) {
      setClientAudioError(
        "AMR (.amr) files are not supported by the voice AI engine yet. Please convert to MP3, WAV, M4A, WEBM, OGG, or OPUS, or use 'Record Call Audio' on speakerphone."
      );
      return;
    }
    const typeAllowed =
      ALLOWED_AUDIO_TYPES.has(baseMime) ||
      ((!baseMime || baseMime === "application/octet-stream") &&
        ALLOWED_AUDIO_EXTENSIONS.test(file.name));
    if (!typeAllowed) {
      setClientAudioError(
        "Unsupported audio format. Please upload MP3, WAV, M4A, WEBM, OGG, or OPUS."
      );
      return;
    }
    if (file.size > maxUploadBytes) {
      setClientAudioError(
        `Audio file exceeds ${maxMbLabel} MB limit (${formatBytes(file.size)}). Please trim or upload a shorter clip.`
      );
      return;
    }
    onAudioFileChange(file);
  };

  const onFileChangeRef = useRef(onFileChange);
  const onTabChangeRef = useRef(onTabChange);
  const modalOpenRef = useRef(modalOpen);
  const maxUploadBytesRef = useRef(maxUploadBytes);
  onFileChangeRef.current = onFileChange;
  onTabChangeRef.current = onTabChange;
  modalOpenRef.current = modalOpen;
  maxUploadBytesRef.current = maxUploadBytes;

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (modalOpenRef.current) return;
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith("image/") && ALLOWED_DOC_TYPES.has(item.type)) {
          const blob = item.getAsFile();
          if (blob) {
            e.preventDefault();
            const ext = item.type.split("/")[1] || "png";
            const file = new File([blob], `pasted-screenshot.${ext}`, {
              type: item.type,
            });
            setClientFileError(null);
            if (file.size > maxUploadBytesRef.current) {
              setClientFileError(
                `File exceeds ${Math.max(1, Math.round(maxUploadBytesRef.current / (1024 * 1024)))} MB limit (${formatBytes(file.size)}). Please choose a smaller file.`
              );
              return;
            }
            onTabChangeRef.current("file");
            onFileChangeRef.current(file);
            return;
          }
        }
      }
    };
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, []);

  const handlePasteTextClick = async () => {
    setPasteHint(null);
    try {
      const clip = await navigator.clipboard.readText();
      if (clip && clip.trim()) {
        onTextChange(clip.slice(0, maxTextChars));
      } else {
        setPasteHint("Clipboard is empty.");
        setTimeout(() => setPasteHint(null), 2000);
      }
    } catch {
      setPasteHint("Press Ctrl+V inside the box to paste.");
      setTimeout(() => setPasteHint(null), 2500);
    }
  };

  const handleTextareaKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !loading && (textContent.trim() || interimTranscript.trim())) {
      e.preventDefault();
      const flushed = isDictating ? stopDictation(true) : textContent;
      onSubmitText(flushed);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const dropped = e.dataTransfer.files?.[0] ?? null;
    validateAndSetFile(dropped);
  };

  const handleAudioDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setAudioDragActive(false);
    const dropped = e.dataTransfer.files?.[0] ?? null;
    validateAndSetAudio(dropped);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isRecordingAudio) {
      stopAudioRecording(true);
      return;
    }

    if (activeTab === "text") {
      onSubmitText();
    } else if (activeTab === "file") {
      onSubmitFile(decodedQrValues.length > 0 ? decodedQrValues : undefined);
    } else if (voiceSubMode === "dictate") {
      const flushed = isDictating ? stopDictation(true) : textContent;
      if (flushed.trim()) {
        onSubmitText(flushed);
      }
    } else {
      onSubmitAudio();
    }
  };

  const canSubmit =
    !loading &&
    !isFinalizingAudio &&
    (activeTab === "text"
      ? textContent.trim().length > 0
      : activeTab === "file"
      ? selectedFile !== null && clientFileError === null
      : voiceSubMode === "dictate"
      ? textContent.trim().length > 0 || interimTranscript.trim().length > 0
      : isRecordingAudio || (audioFile !== null && clientAudioError === null));

  return (
    <section className="kavach-card rounded-2xl overflow-hidden">
      {/* 3-Tab Input Navigation */}
      <div className="grid grid-cols-3 border-b border-[#d5e2eb] bg-[#f4f8fb]">
        <button
          type="button"
          onClick={() => onTabChange("text")}
          className={`flex items-center justify-center gap-1.5 sm:gap-2 py-3.5 px-2 sm:px-4 text-xs sm:text-sm font-semibold transition border-b-2 ${
            activeTab === "text"
              ? "border-[#0b6477] text-[#084d62] bg-white"
              : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/60"
          }`}
        >
          <FileText className="h-4 w-4 shrink-0" />
          <span className="truncate">{copy.tabText}</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange("file")}
          className={`flex items-center justify-center gap-1.5 sm:gap-2 py-3.5 px-2 sm:px-4 text-xs sm:text-sm font-semibold transition border-b-2 ${
            activeTab === "file"
              ? "border-[#0b6477] text-[#084d62] bg-white"
              : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/60"
          }`}
        >
          <Upload className="h-4 w-4 shrink-0" />
          <span className="truncate">{copy.tabFile}</span>
          {selectedFile && (
            <span className="hidden sm:inline-block rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[10px] font-bold">
              1
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => onTabChange("voice")}
          className={`flex items-center justify-center gap-1.5 sm:gap-2 py-3.5 px-2 sm:px-4 text-xs sm:text-sm font-semibold transition border-b-2 ${
            activeTab === "voice"
              ? "border-blue-700 text-blue-900 bg-white"
              : "border-transparent text-slate-500 hover:text-blue-800 hover:bg-blue-50/40"
          }`}
        >
          <PhoneIncoming className="h-4 w-4 shrink-0 text-blue-600" />
          <span className="truncate">{copy.tabVoice}</span>
          {(isDictating || isRecordingAudio) && (
            <span className="h-2 w-2 rounded-full bg-rose-500 animate-ping shrink-0" />
          )}
          {audioFile && !isRecordingAudio && (
            <span className="hidden sm:inline-block rounded-full bg-blue-100 text-blue-800 px-2 py-0.5 text-[10px] font-bold">
              Audio
            </span>
          )}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4">
        {/* TAB 1: TEXT / URL / UPI */}
        {activeTab === "text" && (
          <div className="space-y-2.5">
            {elderMode && (
              <p className="rounded-xl bg-cyan-50 border border-cyan-200 px-3.5 py-2.5 text-sm font-medium text-[#082032]">
                Paste or type any suspicious SMS or WhatsApp message below, then tap <strong>Check if This Is Safe</strong>.
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="triage-text"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                {copy.textLabel}
              </label>
              <div className="flex items-center gap-2">
                {pasteHint && (
                  <span className="text-[11px] font-medium text-amber-700">
                    {pasteHint}
                  </span>
                )}
                {speechSupported && (
                  <button
                    type="button"
                    onClick={toggleDictation}
                    disabled={loading}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-semibold transition disabled:opacity-50 ${
                      isDictating
                        ? "border-rose-300 bg-rose-50 text-rose-700 animate-pulse"
                        : "border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800"
                    }`}
                  >
                    {isDictating ? (
                      <>
                        <MicOff className="h-3.5 w-3.5" />
                        <span>{copy.stopMic}</span>
                      </>
                    ) : (
                      <>
                        <Mic className="h-3.5 w-3.5" />
                        <span>{copy.speak}</span>
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handlePasteTextClick}
                  disabled={loading}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 transition disabled:opacity-50"
                >
                  <ClipboardPaste className="h-3.5 w-3.5" />
                  <span>{copy.paste}</span>
                </button>
                {textContent && (
                  <button
                    type="button"
                    onClick={() => onTextChange("")}
                    disabled={loading}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 px-2 py-1 text-xs font-medium text-slate-500 transition disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{copy.clear}</span>
                  </button>
                )}
              </div>
            </div>

            <textarea
              id="triage-text"
              rows={5}
              maxLength={maxTextChars}
              value={textContent}
              onChange={(e) => onTextChange(e.target.value)}
              onKeyDown={handleTextareaKeyDown}
              placeholder={copy.textPlaceholder}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0b6477] focus:outline-none focus:ring-2 focus:ring-cyan-700/15 transition"
            />

            {showLangSuggestion && detectedTextLang && onLanguageChange && (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-cyan-200 bg-cyan-50/80 px-3 py-1.5 text-xs text-cyan-950">
                <span className="inline-flex items-center gap-1.5">
                  <Languages className="h-3.5 w-3.5 text-cyan-800 shrink-0" />
                  <span>
                    Detected{" "}
                    <strong>
                      {getLanguageMeta(detectedTextLang).nativeName} (
                      {getLanguageMeta(detectedTextLang).englishName})
                    </strong>{" "}
                    script
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => onLanguageChange(detectedTextLang)}
                  className="rounded-md bg-[#0b6477] hover:bg-[#084d62] px-2.5 py-1 text-[11px] font-bold text-white transition"
                >
                  Switch
                </button>
              </div>
            )}

            {isDictating && interimTranscript && (
              <p className="rounded-lg bg-blue-50 border border-blue-200 px-3 py-1.5 text-xs text-blue-900 italic">
                Listening: &ldquo;{interimTranscript}&rdquo;
              </p>
            )}

            {speechError && (
              <p className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs text-amber-800">
                {speechError}
              </p>
            )}

            {hasPreScanSignals && !elderMode && (
              <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-50 border border-slate-200/90 px-3 py-2 text-[11px] animate-fade-slide-up">
                <span className="inline-flex items-center gap-1 font-bold uppercase tracking-wider text-slate-600 mr-1">
                  <Radar className="h-3.5 w-3.5 text-cyan-700" />
                  {copy.preScan}
                </span>
                {preScan.urgentCues.map((cue) => (
                  <span
                    key={cue}
                    className="rounded-md bg-rose-50 border border-rose-200 px-2 py-0.5 font-semibold text-rose-800"
                  >
                    {cue}
                  </span>
                ))}
                {preScan.urls.map((url) => (
                  <span
                    key={url}
                    className="rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 font-mono text-amber-900 truncate max-w-[220px]"
                    title="Displayed as plain text only (never fetched)"
                  >
                    URL: {url}
                  </span>
                ))}
                {preScan.upiHandles.map((upi) => (
                  <span
                    key={upi}
                    className="rounded-md bg-cyan-50 border border-cyan-200 px-2 py-0.5 font-mono text-cyan-900"
                  >
                    UPI: {upi}
                  </span>
                ))}
                {preScan.gstins.map((gstin) => (
                  <span
                    key={gstin}
                    className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 font-mono text-emerald-900"
                  >
                    GSTIN: {gstin}
                  </span>
                ))}
              </div>
            )}

            {!elderMode && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <span>{copy.ctrlEnterHint}</span>
                <span className="font-mono">
                  {textContent.length.toLocaleString()} / {maxTextChars.toLocaleString()}
                </span>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: SCREENSHOT / PDF */}
        {activeTab === "file" && (
          <div className="space-y-3">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  fileInputRef.current?.click();
                }
              }}
              className={`cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition-all ${
                dragActive
                  ? "border-[#0b6477] bg-cyan-50/55 scale-[1.005]"
                  : "border-slate-300 bg-slate-50/50 hover:border-slate-400 hover:bg-slate-50"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,application/pdf"
                className="hidden"
                onChange={(e) => validateAndSetFile(e.target.files?.[0] ?? null)}
              />
              {selectedFile ? (
                <div className="flex flex-col items-center gap-3">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Uploaded screenshot preview"
                      className="max-h-48 rounded-lg border border-slate-200 object-contain bg-white shadow-xs"
                    />
                  ) : (
                    <div className="h-14 w-14 rounded-xl bg-cyan-50 border border-cyan-200 flex items-center justify-center">
                      <FileCheck2 className="h-7 w-7 text-cyan-700" />
                    </div>
                  )}
                  <div className="inline-flex items-center gap-2 rounded-lg bg-white border border-slate-200 px-3 py-1.5 text-sm text-slate-800 shadow-xs">
                    <span className="font-medium truncate max-w-[220px] sm:max-w-xs">
                      {selectedFile.name}
                    </span>
                    <span className="text-xs text-slate-500">
                      ({formatBytes(selectedFile.size)})
                    </span>
                    <button
                      type="button"
                      aria-label="Remove file"
                      onClick={(e) => {
                        e.stopPropagation();
                        validateAndSetFile(null);
                        if (fileInputRef.current) fileInputRef.current.value = "";
                      }}
                      className="text-slate-400 hover:text-rose-600 transition"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="h-11 w-11 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto mb-2.5">
                    <Upload className="h-5 w-5 text-slate-500" />
                  </div>
                  <p className="text-sm font-semibold text-slate-800">
                    {copy.fileDropTitle}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {copy.fileDropSubtitle}
                  </p>
                </>
              )}
            </div>

            {decodedQrValues.length > 0 && (
              <div className="rounded-lg border border-amber-300 bg-amber-50/90 px-3.5 py-2.5 space-y-2 text-xs">
                <p className="font-bold text-amber-950 flex items-center gap-1.5">
                  <Radar className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                  <span>{copy.qrDetectedLabel} ({decodedQrValues.length})</span>
                </p>
                {qrUpiLinks.map((upi, idx) => (
                  <div
                    key={`upi-${idx}`}
                    className={`rounded-lg border p-2.5 space-y-1 ${
                      upi.kind === "mandate" || upi.deceptive
                        ? "border-rose-300 bg-rose-50 text-rose-950"
                        : "border-amber-200 bg-white text-slate-900"
                    }`}
                  >
                    <p className="font-bold text-[11px] uppercase tracking-wider">
                      {upi.kind === "mandate"
                        ? "⚠ UPI AutoPay Mandate (Recurring Debit!)"
                        : "⚠ Outgoing UPI Payment (Never Receives Money!)"}
                    </p>
                    <div className="flex flex-wrap gap-x-4 gap-y-0.5 font-mono text-[11px]">
                      <span>Payee: <strong>{upi.payee}</strong></span>
                      {upi.payeeName && <span>Name: <strong>{upi.payeeName}</strong></span>}
                      {upi.amount && <span>Amount: <strong>₹{upi.amount}</strong></span>}
                      {upi.note && <span>Note: {upi.note}</span>}
                    </div>
                  </div>
                ))}
                {decodedQrValues.map((qr, idx) => (
                  <p
                    key={idx}
                    className="font-mono text-[11px] text-amber-900 break-all bg-white/80 rounded border border-amber-200 px-2 py-1"
                  >
                    {defangUrlsInText(qr)}
                  </p>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-slate-500">
                {copy.privacyUploadHint}
              </p>
              {onOpenCameraQr && (
                <button
                  type="button"
                  onClick={onOpenCameraQr}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-200 bg-cyan-50 hover:bg-cyan-100 px-2.5 py-1 text-[11px] font-bold text-cyan-900 transition shrink-0"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>Scan QR with Camera</span>
                </button>
              )}
            </div>

            {clientFileError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
                {clientFileError}
              </div>
            )}

            {!elderMode && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="file-context"
                    className="block text-xs font-medium text-slate-600"
                  >
                    {copy.fileContextLabel}
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {copy.contextChips.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => onFileContextChange(chip)}
                        className="rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 transition"
                      >
                        + {chip}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  id="file-context"
                  type="text"
                  maxLength={500}
                  value={fileContext}
                  onChange={(e) => onFileContextChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                    }
                  }}
                  placeholder={copy.fileContextPlaceholder}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0b6477] focus:outline-none focus:ring-2 focus:ring-cyan-700/15 transition"
                />
              </div>
            )}
          </div>
        )}

        {/* TAB 3: VOICE / CALL SHIELD (VISHING) */}
        {activeTab === "voice" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl bg-blue-50/70 border border-blue-200/80 px-4 py-3">
              <div className="flex items-start gap-2.5">
                <PhoneIncoming className="h-5 w-5 text-blue-700 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs sm:text-sm font-bold text-blue-950">
                    {copy.voiceBannerTitle}
                  </p>
                  <p className="text-xs text-blue-800/90">
                    {copy.voiceBannerDesc}
                  </p>
                </div>
              </div>

              <div className="inline-flex rounded-lg bg-white border border-blue-200 p-0.5 shrink-0 self-start sm:self-center">
                <button
                  type="button"
                  onClick={() => onVoiceSubModeChange("dictate")}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                    voiceSubMode === "dictate"
                      ? "bg-blue-700 text-white"
                      : "text-blue-800 hover:bg-blue-50"
                  }`}
                >
                  {copy.voiceModeDictate}
                </button>
                <button
                  type="button"
                  onClick={() => onVoiceSubModeChange("audio")}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                    voiceSubMode === "audio"
                      ? "bg-blue-700 text-white"
                      : "text-blue-800 hover:bg-blue-50"
                  }`}
                >
                  {copy.voiceModeAudio}
                </button>
              </div>
            </div>

            {voiceSubMode === "dictate" ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={toggleDictation}
                      disabled={loading}
                      className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition shadow-xs disabled:opacity-50 ${
                        isDictating
                          ? "bg-rose-600 hover:bg-rose-700 text-white"
                          : "kavach-btn-voice text-white"
                      }`}
                    >
                      {isDictating ? (
                        <>
                          <MicOff className="h-4 w-4 animate-pulse" />
                          <span>{copy.stopDictating}</span>
                        </>
                      ) : (
                        <>
                          <Mic className="h-4 w-4" />
                          <span>{copy.startSpeaking}</span>
                        </>
                      )}
                    </button>

                    <select
                      aria-label="Speech recognition language"
                      disabled={isDictating}
                      value={speechLang}
                      onChange={(e) => setSpeechLang(e.target.value)}
                      className="rounded-lg border border-blue-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800 focus:border-blue-600 focus:outline-none disabled:opacity-50 cursor-pointer"
                    >
                      {LANGUAGE_OPTIONS.map((opt) => (
                        <option key={opt.bcp47} value={opt.bcp47}>
                          {opt.nativeName} ({opt.englishName})
                        </option>
                      ))}
                    </select>
                  </div>

                  {textContent && (
                    <button
                      type="button"
                      onClick={() => onTextChange("")}
                      disabled={loading}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 px-2.5 py-1 text-xs font-medium text-slate-500 transition"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{copy.clearTranscript}</span>
                    </button>
                  )}
                </div>

                {isDictating && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-medium text-rose-800">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="h-2.5 w-2.5 rounded-full bg-rose-600 animate-ping shrink-0" />
                      <span className="break-words">
                        Listening ({speechLang}, stays active through pauses)…{" "}
                        {interimTranscript ? `"${interimTranscript}"` : ""}
                      </span>
                    </div>
                    {(textContent.trim() || interimTranscript.trim()) && (
                      <button
                        type="button"
                        onClick={() => {
                          const flushed = stopDictation(true);
                          if (flushed.trim()) onSubmitText(flushed);
                        }}
                        className="rounded-md bg-rose-700 hover:bg-rose-800 px-2.5 py-1 text-[11px] font-bold text-white shrink-0 transition"
                      >
                        Stop &amp; Check Risk
                      </button>
                    )}
                  </div>
                )}

                {speechHint && isDictating && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs text-blue-900">
                    <span>{speechHint}</span>
                    <button
                      type="button"
                      onClick={() => {
                        stopDictation(true);
                        onVoiceSubModeChange("audio");
                      }}
                      className="rounded-md bg-blue-700 hover:bg-blue-800 px-2.5 py-1 text-[11px] font-bold text-white shrink-0 transition"
                    >
                      Switch to Record Call Audio
                    </button>
                  </div>
                )}

                {!speechSupported && !speechError && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-900">
                    <span>
                      Live browser dictation is unavailable here. Use Gemini AI audio recording for accurate speakerphone transcription in any browser.
                    </span>
                    <button
                      type="button"
                      onClick={() => onVoiceSubModeChange("audio")}
                      className="rounded-md bg-blue-700 hover:bg-blue-800 px-2.5 py-1 text-[11px] font-bold text-white shrink-0 transition"
                    >
                      Switch to Record Call Audio
                    </button>
                  </div>
                )}

                {speechError && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-900">
                    <span>{speechError}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSpeechError(null);
                        onVoiceSubModeChange("audio");
                      }}
                      className="rounded-md bg-blue-700 hover:bg-blue-800 px-2.5 py-1 text-[11px] font-bold text-white shrink-0 transition"
                    >
                      Switch to Record Call Audio
                    </button>
                  </div>
                )}

                <textarea
                  rows={4}
                  maxLength={maxTextChars}
                  value={textContent}
                  onChange={(e) => onTextChange(e.target.value)}
                  onKeyDown={handleTextareaKeyDown}
                  placeholder={copy.voicePlaceholder}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15 transition"
                />

                {hasPreScanSignals && !elderMode && (
                  <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-50 border border-slate-200/90 px-3 py-2 text-[11px] animate-fade-slide-up">
                    <span className="inline-flex items-center gap-1 font-bold uppercase tracking-wider text-slate-600 mr-1">
                      <Radar className="h-3.5 w-3.5 text-blue-600" />
                      {copy.preScan}
                    </span>
                    {preScan.urgentCues.map((cue) => (
                      <span
                        key={cue}
                        className="rounded-md bg-rose-50 border border-rose-200 px-2 py-0.5 font-semibold text-rose-800"
                      >
                        {cue}
                      </span>
                    ))}
                    {preScan.urls.map((url) => (
                      <span
                        key={url}
                        className="rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 font-mono text-amber-900 truncate max-w-[220px]"
                      >
                        URL: {url}
                      </span>
                    ))}
                    {preScan.upiHandles.map((upi) => (
                      <span
                        key={upi}
                        className="rounded-md bg-cyan-50 border border-cyan-200 px-2 py-0.5 font-mono text-cyan-900"
                      >
                        UPI: {upi}
                      </span>
                    ))}
                    {preScan.gstins.map((gstin) => (
                      <span
                        key={gstin}
                        className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 font-mono text-emerald-900"
                      >
                        GSTIN: {gstin}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {/* Live Recorder + Audio Upload */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 flex flex-col justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-xs font-bold uppercase tracking-wider text-blue-900">
                        {copy.recordTitle}
                      </p>
                      <p className="text-xs text-slate-600">
                        {copy.recordDesc}
                      </p>
                    </div>

                    <div className="space-y-2">
                      {!elderMode && (
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <button
                            type="button"
                            disabled={isRecordingAudio}
                            onClick={() => setSpeakerphonePreset(true)}
                            className={`rounded-md border px-2 py-0.5 font-semibold transition ${
                              speakerphonePreset
                                ? "border-blue-600 bg-blue-700 text-white"
                                : "border-blue-200 bg-white text-blue-800"
                            }`}
                          >
                            Speakerphone Call
                          </button>
                          <button
                            type="button"
                            disabled={isRecordingAudio}
                            onClick={() => setSpeakerphonePreset(false)}
                            className={`rounded-md border px-2 py-0.5 font-semibold transition ${
                              !speakerphonePreset
                                ? "border-blue-600 bg-blue-700 text-white"
                                : "border-blue-200 bg-white text-blue-800"
                            }`}
                          >
                            Speaking Myself
                          </button>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2">
                        {isRecordingAudio ? (
                          <>
                            <button
                              type="button"
                              onClick={() => stopAudioRecording(false)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 px-3 py-2 text-xs font-bold text-white transition"
                            >
                              <Square className="h-3.5 w-3.5 fill-current" />
                              <span>Stop ({formatDuration(recordingSeconds)})</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => stopAudioRecording(true)}
                              className="inline-flex items-center gap-1.5 rounded-lg kavach-btn-primary px-3 py-2 text-xs font-bold text-white transition"
                            >
                              <span>Stop &amp; Analyze</span>
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void startAudioRecording()}
                            disabled={loading || isFinalizingAudio}
                            className="inline-flex items-center gap-2 rounded-lg kavach-btn-voice disabled:opacity-50 px-3.5 py-2 text-xs font-bold text-white transition"
                          >
                            <Mic className="h-3.5 w-3.5" />
                            <span>
                              {isFinalizingAudio ? "Processing audio…" : copy.startRecording}
                            </span>
                          </button>
                        )}
                        {isRecordingAudio && (
                          <div className="flex-1 flex items-center gap-2 min-w-[100px]">
                            <div className="flex-1 h-2 rounded-full bg-blue-100 overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-emerald-500 via-amber-500 to-rose-600 transition-all duration-75"
                                style={{ width: `${Math.max(4, micLevel)}%` }}
                              />
                            </div>
                            <span className="text-[10px] font-mono text-rose-700 shrink-0">
                              {micLevel}%
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setAudioDragActive(true);
                    }}
                    onDragLeave={() => setAudioDragActive(false)}
                    onDrop={handleAudioDrop}
                    onClick={() => audioInputRef.current?.click()}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        audioInputRef.current?.click();
                      }
                    }}
                    className={`cursor-pointer rounded-xl border-2 border-dashed p-4 flex flex-col items-center justify-center text-center transition ${
                      audioDragActive
                        ? "border-blue-600 bg-blue-50"
                        : "border-slate-300 bg-slate-50/50 hover:border-blue-400 hover:bg-blue-50/30"
                    }`}
                  >
                    <input
                      ref={audioInputRef}
                      type="file"
                      accept="audio/mpeg,audio/wav,audio/webm,audio/ogg,audio/opus,audio/mp4,audio/m4a,.mp3,.wav,.m4a,.webm,.ogg,.opus"
                      className="hidden"
                      onChange={(e) =>
                        validateAndSetAudio(e.target.files?.[0] ?? null)
                      }
                    />
                    <AudioLines className="h-6 w-6 text-blue-600 mb-1.5" />
                    <p className="text-xs font-bold text-slate-800">
                      {copy.uploadAudioTitle}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {copy.uploadAudioSubtitle}
                    </p>
                  </div>
                </div>

                {audioFile && audioPreviewUrl && (
                  <div className="rounded-xl border border-blue-200 bg-white p-3.5 space-y-2.5 shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <AudioLines className="h-4 w-4 text-blue-700 shrink-0" />
                        <span className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                          {audioFile.name}
                        </span>
                        <span className="text-xs text-slate-500 shrink-0">
                          ({formatBytes(audioFile.size)})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          validateAndSetAudio(null);
                          if (audioInputRef.current) audioInputRef.current.value = "";
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-rose-600 transition shrink-0"
                      >
                        <X className="h-4 w-4" />
                        <span>{copy.removeLabel}</span>
                      </button>
                    </div>
                    <audio controls src={audioPreviewUrl} className="w-full h-9" />
                  </div>
                )}

                <p className="text-[11px] text-slate-500">
                  {copy.recordingConsentNote}
                </p>

                {audioInfoNote && (
                  <div className="rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-medium text-blue-900">
                    {audioInfoNote}
                  </div>
                )}

                {clientAudioError && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
                    {clientAudioError}
                  </div>
                )}

                {!elderMode && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor="audio-context"
                        className="block text-xs font-medium text-slate-600"
                      >
                        {copy.audioContextLabel}
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {copy.vishingChips.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => onAudioContextChange(chip)}
                            className="rounded-full border border-blue-200 bg-blue-50/70 hover:bg-blue-100 px-2.5 py-0.5 text-[11px] font-medium text-blue-800 transition"
                          >
                            + {chip}
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      id="audio-context"
                      type="text"
                      maxLength={500}
                      value={audioContext}
                      onChange={(e) => onAudioContextChange(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                        }
                      }}
                      placeholder={copy.audioContextPlaceholder}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15 transition"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Bottom Controls Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-slate-100">
          {!elderMode ? (
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4">
              <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={verificationRequested}
                  onChange={(e) => onVerificationChange(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#0b6477] focus:ring-cyan-700"
                />
                <SearchCheck className="h-4 w-4 text-cyan-700 shrink-0" />
                <span>{copy.groundingToggle}</span>
              </label>

              <label
                className="inline-flex items-center gap-2 text-xs sm:text-sm text-slate-700 cursor-pointer select-none"
                title={copy.autoSpeakWarning}
              >
                <input
                  type="checkbox"
                  checked={autoSpeak}
                  onChange={(e) => onAutoSpeakChange(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
                />
                <Volume2 className="h-4 w-4 text-blue-600 shrink-0" />
                <span>{copy.autoSpeakToggle}</span>
              </label>
            </div>
          ) : (
            <p className="text-xs font-medium text-slate-600">
              Web safety check runs automatically. Nothing is paid or clicked.
            </p>
          )}

          <div className="flex items-center gap-2">
            {loading && onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-rose-50 hover:border-rose-300 hover:text-rose-700 text-slate-700 font-semibold text-sm px-3.5 py-2.5 transition"
              >
                <StopCircle className="h-4 w-4" />
                <span>{copy.cancel}</span>
              </button>
            )}
            <button
              type="submit"
              disabled={!canSubmit}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl kavach-btn-primary active:scale-[0.99] disabled:bg-slate-300 disabled:shadow-none disabled:cursor-not-allowed text-white font-bold text-sm px-6 py-2.5 transition shadow-xs"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{copy.analyzing}</span>
                </>
              ) : (
                <span>{elderMode ? "Check if This Is Safe" : copy.analyzeRisk}</span>
              )}
            </button>
          </div>
        </div>

        {autoSpeak && !elderMode && (
          <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200/80 rounded-lg px-3 py-1.5">
            {copy.autoSpeakWarning}
          </p>
        )}

        {error && (
          <div
            role="alert"
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 animate-fade-slide-up"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 text-rose-600 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 self-start sm:self-center rounded-md border border-rose-300 bg-white px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 shrink-0 transition"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{copy.retry}</span>
            </button>
          </div>
        )}
      </form>
    </section>
  );
}

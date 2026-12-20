import { useEffect, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  PhoneCall,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { SCAM_FLASHCARDS } from "../data/scamFlashcards";

interface QuickWizardModalProps {
  open: boolean;
  onClose: () => void;
  onOpenRecoveryGuide: () => void;
}

const QUESTIONS = [
  {
    id: "pin",
    label: "Did they ask for your UPI PIN, OTP, CVV, or password?",
    risk: "high" as const,
    why: "No bank, government office, or buyer ever needs your OTP or PIN.",
  },
  {
    id: "qr",
    label: "Did they send a QR code or link claiming you will RECEIVE money or a refund?",
    risk: "high" as const,
    why: "Scanning a QR code or entering a UPI PIN always sends money OUT.",
  },
  {
    id: "call",
    label: "Did a Police / CBI / TRAI caller say 'do not hang up' or 'transfer to safe account'?",
    risk: "high" as const,
    why: "Real authorities never conduct 'Digital Arrest' over phone or video calls.",
  },
  {
    id: "apk",
    label: "Did they ask you to install AnyDesk, TeamViewer, QuickSupport, or a WhatsApp `.apk` file?",
    risk: "high" as const,
    why: "These tools let scammers view your OTPs and hijack your bank account.",
  },
];

export function QuickWizardModal({
  open,
  onClose,
  onOpenRecoveryGuide,
}: QuickWizardModalProps) {
  const [tab, setTab] = useState<"wizard" | "cards">("wizard");
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const yesItems = QUESTIONS.filter((q) => answers[q.id] === true);
  const answeredCount = Object.keys(answers).length;
  const allNo = answeredCount === QUESTIONS.length && yesItems.length === 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#061826]/65 backdrop-blur-xs p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Offline Quick Scam Check & Flashcards"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto thin-scrollbar rounded-2xl bg-white shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 kavach-modal-header text-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-teal-300 shrink-0" />
            <div>
              <h2 className="text-base font-bold">Offline Quick Check &amp; Scam Guide</h2>
              <p className="text-xs text-sky-100/80">Works with zero internet — instant answer in 10 seconds</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg bg-white/10 hover:bg-white/20 p-1.5 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setTab("wizard")}
            className={`py-3 flex items-center justify-center gap-1.5 border-b-2 transition ${
              tab === "wizard"
                ? "border-[#0b6477] text-[#084d62] bg-white"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <ShieldAlert className="h-4 w-4" />
            <span>4-Question Check</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("cards")}
            className={`py-3 flex items-center justify-center gap-1.5 border-b-2 transition ${
              tab === "cards"
                ? "border-[#0b6477] text-[#084d62] bg-white"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span>60s Scam Flashcards</span>
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {tab === "wizard" ? (
            <>
              <div className="space-y-2.5">
                {QUESTIONS.map((q, idx) => {
                  const val = answers[q.id];
                  return (
                    <div
                      key={q.id}
                      className={`rounded-xl border p-3.5 space-y-2 transition ${
                        val === true
                          ? "border-rose-300 bg-rose-50/75"
                          : val === false
                          ? "border-emerald-200 bg-emerald-50/40"
                          : "border-slate-200 bg-white"
                      }`}
                    >
                      <p className="text-sm font-semibold text-slate-900">
                        {idx + 1}. {q.label}
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setAnswers((p) => ({ ...p, [q.id]: true }))}
                          className={`rounded-lg px-4 py-1.5 text-xs font-bold border transition ${
                            val === true
                              ? "bg-rose-700 text-white border-rose-700"
                              : "bg-white hover:bg-rose-50 text-rose-800 border-rose-200"
                          }`}
                        >
                          Yes
                        </button>
                        <button
                          type="button"
                          onClick={() => setAnswers((p) => ({ ...p, [q.id]: false }))}
                          className={`rounded-lg px-4 py-1.5 text-xs font-bold border transition ${
                            val === false
                              ? "bg-emerald-700 text-white border-emerald-700"
                              : "bg-white hover:bg-emerald-50 text-emerald-800 border-emerald-200"
                          }`}
                        >
                          No
                        </button>
                      </div>
                      {val === true && (
                        <p className="text-xs text-rose-900 font-medium">{q.why}</p>
                      )}
                    </div>
                  );
                })}
              </div>

              {yesItems.length > 0 && (
                <div className="rounded-xl border-2 border-rose-500 bg-rose-50 p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-rose-900 font-extrabold text-sm">
                    <ShieldAlert className="h-5 w-5 text-rose-700 shrink-0" />
                    <span>STOP — This is almost certainly a SCAM ({yesItems.length} red flag{yesItems.length > 1 ? "s" : ""})</span>
                  </div>
                  <p className="text-xs sm:text-sm text-rose-950">
                    Hang up, do NOT pay or share anything. If you already sent money or installed an app, act inside the Golden Hour.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href="tel:1930"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 px-3 py-1.5 text-xs font-bold text-white"
                    >
                      <PhoneCall className="h-3.5 w-3.5" />
                      <span>Call 1930 Now</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenRecoveryGuide();
                      }}
                      className="rounded-lg border border-rose-300 bg-white hover:bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-900"
                    >
                      Open Recovery Guide
                    </button>
                  </div>
                </div>
              )}

              {allNo && (
                <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 flex items-start gap-2.5 text-emerald-950">
                  <ShieldCheck className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
                  <div className="text-xs sm:text-sm space-y-1">
                    <p className="font-bold">None of the top 4 emergency red flags matched.</p>
                    <p>Still paste the full message, URL, or screenshot into KavachPay AI for a deeper check — and verify payment requests inside your official bank app.</p>
                  </div>
                </div>
              )}

              {answeredCount > 0 && (
                <button
                  type="button"
                  onClick={() => setAnswers({})}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset answers</span>
                </button>
              )}
            </>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SCAM_FLASHCARDS.map((card) => {
                const isFlipped = Boolean(flipped[card.id]);
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setFlipped((p) => ({ ...p, [card.id]: !p[card.id] }))}
                    className={`text-left rounded-xl border p-4 space-y-2 transition ${
                      isFlipped
                        ? "border-emerald-300 bg-emerald-50/75"
                        : "border-slate-200 bg-slate-50/60 hover:bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                        {card.badge}
                      </span>
                      <span className="text-[10px] font-semibold text-cyan-800">
                        {isFlipped ? "Tap for trick" : "Tap for golden rule"}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{card.title}</h3>
                    {isFlipped ? (
                      <p className="text-xs text-emerald-950 leading-relaxed flex items-start gap-1.5">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{card.goldenRule}</span>
                      </p>
                    ) : (
                      <p className="text-xs text-slate-600 leading-relaxed">{card.hook}</p>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

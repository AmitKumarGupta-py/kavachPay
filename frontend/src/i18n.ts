export type AppLanguage =
  | "en"
  | "hinglish"
  | "hi"
  | "mr"
  | "ta"
  | "te"
  | "bn"
  | "gu"
  | "kn"
  | "ml"
  | "pa"
  | "or"
  | "as"
  | "ur";

export interface LanguageOption {
  code: AppLanguage;
  nativeName: string;
  englishName: string;
  bcp47: string;
  dir?: "ltr" | "rtl";
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: "en", nativeName: "English", englishName: "English", bcp47: "en-IN" },
  { code: "hinglish", nativeName: "Hinglish", englishName: "Simple Hindi+Eng", bcp47: "en-IN" },
  { code: "hi", nativeName: "हिन्दी", englishName: "Hindi", bcp47: "hi-IN" },
  { code: "mr", nativeName: "मराठी", englishName: "Marathi", bcp47: "mr-IN" },
  { code: "ta", nativeName: "தமிழ்", englishName: "Tamil", bcp47: "ta-IN" },
  { code: "te", nativeName: "తెలుగు", englishName: "Telugu", bcp47: "te-IN" },
  { code: "bn", nativeName: "বাংলা", englishName: "Bengali", bcp47: "bn-IN" },
  { code: "gu", nativeName: "ગુજરાતી", englishName: "Gujarati", bcp47: "gu-IN" },
  { code: "kn", nativeName: "ಕನ್ನಡ", englishName: "Kannada", bcp47: "kn-IN" },
  { code: "ml", nativeName: "മലയാളം", englishName: "Malayalam", bcp47: "ml-IN" },
  { code: "pa", nativeName: "ਪੰਜਾਬੀ", englishName: "Punjabi", bcp47: "pa-IN" },
  { code: "or", nativeName: "ଓଡ଼ିଆ", englishName: "Odia", bcp47: "or-IN" },
  { code: "as", nativeName: "অসমীয়া", englishName: "Assamese", bcp47: "as-IN" },
  { code: "ur", nativeName: "اردو", englishName: "Urdu", bcp47: "ur-IN", dir: "rtl" },
];

export function getLanguageMeta(code: AppLanguage): LanguageOption {
  return LANGUAGE_OPTIONS.find((l) => l.code === code) ?? LANGUAGE_OPTIONS[0];
}

export interface UiCopy {
  subtitle: string;
  helplineButton: string;
  safetyBanner: string;
  statusOnline: string;
  statusFallback: string;
  statusOffline: string;
  statusChecking: string;
  sampleHeading: string;
  sampleHint: string;
  sampleLabels: Record<string, { label: string; badge: string }>;
  tabText: string;
  tabFile: string;
  tabVoice: string;
  textLabel: string;
  textPlaceholder: string;
  paste: string;
  clear: string;
  speak: string;
  stopMic: string;
  preScan: string;
  ctrlEnterHint: string;
  fileDropTitle: string;
  fileDropSubtitle: string;
  fileContextLabel: string;
  voiceBannerTitle: string;
  voiceBannerDesc: string;
  voiceModeDictate: string;
  voiceModeAudio: string;
  startSpeaking: string;
  stopDictating: string;
  clearTranscript: string;
  voicePlaceholder: string;
  recordTitle: string;
  recordDesc: string;
  startRecording: string;
  uploadAudioTitle: string;
  uploadAudioSubtitle: string;
  audioContextLabel: string;
  groundingToggle: string;
  autoSpeakToggle: string;
  analyzeRisk: string;
  analyzing: string;
  cancel: string;
  retry: string;
  recentScans: string;
  stages: [string, string, string];
  watchLiveThinking: string;
  hideThinking: string;
  verdictHeadline: {
    HIGH_RISK: string;
    VERIFY_INDEPENDENTLY: string;
    SAFE_LOOKING: string;
  };
  verdictAction: {
    HIGH_RISK: string;
    VERIFY_INDEPENDENTLY: string;
    SAFE_LOOKING: string;
  };
  doRightNow: string;
  call1930: string;
  chakshuReport: string;
  readAloud: string;
  stopVoice: string;
  copyFamilyAlert: string;
  alertCopied: string;
  exportTxt: string;
  highFlags: string;
  medLowFlags: string;
  safeChecks: string;
  webGrounding: string;
  whyInspect: string;
  whySafe: string;
  zeroIndicators: string;
  transcriptHeading: string;
  highlightHeading: string;
  clickToJump: string;
  matchedIndicatorsHeading: string;
  filterAll: string;
  filterHigh: string;
  filterMedium: string;
  filterLow: string;
  evidenceLabel: string;
  checksPassedHeading: string;
  invoiceAuditHeading: string;
  gstinValid: string;
  gstinInvalid: string;
  noGstin: string;
  mathChecked: string;
  mathSkipped: string;
  noInvoiceErrors: string;
  groundingHeading: string;
  groundingStatus: Record<string, string>;
  checklistHeading: string;
  doneLabel: string;
  uncertaintiesHeading: string;
  noUncertainties: string;
  partialFallbackNotice: string;
  reportHeading: string;
  reportSub: string;
  copyDraft: string;
  copied: string;
  traceHeading: string;
  copyTrace: string;
  copiedTrace: string;
  thinkHeading: string;
  thinkLiveBadge: string;
  thinkShow: string;
  thinkExpand: string;
  thinkHide: string;
  thinkCopy: string;
  footerTagline: string;
  privacyModeLabel: string;
  privacyModeOn: string;
  shareAlert: string;
  privacyUploadHint: string;
  autoSpeakWarning: string;
  recordingConsentNote: string;
  noLocalVoiceWarning: string;
  defangLinksToggle: string;
  clearDetails: string;
  utrHint: string;
  qrDetectedLabel: string;
  officialDomainBadge: string;
  externalDomainBadge: string;
  subjectLabel: string;
  clipboardBlockedMsg: string;
  removeLabel: string;
  contextChips: string[];
  vishingChips: string[];
  fileContextPlaceholder: string;
  audioContextPlaceholder: string;
}

export const UI_COPY: Record<AppLanguage, UiCopy> = new Proxy(
  {} as Record<AppLanguage, UiCopy>,
  {
    get(_target, prop: string) {
      return BASE_UI_COPY[prop as AppLanguage] ?? BASE_UI_COPY.en;
    },
  }
);

const BASE_UI_COPY: Partial<Record<AppLanguage, UiCopy>> & { en: UiCopy } = {
  en: {
    subtitle: "UPI, Phishing & Invoice Scam Triage Shield",
    helplineButton: "1930 Cyber Helpline",
    safetyBanner:
      "Decision-support triage only — never share OTPs or enter UPI PIN to receive money. Submitted links are analyzed offline and never fetched.",
    statusOnline: "AI Shield Online",
    statusFallback: "Fallback Rules Only",
    statusOffline: "Backend Offline",
    statusChecking: "Checking",
    sampleHeading: "1-Click Indian Scam, Vishing & Safe Control Scenarios",
    sampleHint: "Click any card to load — then press Analyze Risk",
    sampleLabels: {
      "upi-pin-receive": { label: "UPI PIN / QR Receive Trap", badge: "UPI Scam" },
      "sbi-kyc-phishing": { label: "Fake Bank KYC Phishing SMS", badge: "Phishing" },
      "digital-arrest-vishing": {
        label: "TRAI / CBI 'Digital Arrest' Call",
        badge: "Voice Phishing",
      },
      "doctored-invoice": { label: "Doctored Vendor Invoice", badge: "Invoice Fraud" },
      "legit-bank-alert": {
        label: "Legitimate Bank Alert (Safe)",
        badge: "Safe Control",
      },
    },
    tabText: "Text / URL / UPI",
    tabFile: "Screenshot / PDF",
    tabVoice: "Voice / Call Shield",
    textLabel: "Suspicious SMS, WhatsApp message, URL, UPI collect note, or invoice text",
    textPlaceholder:
      "Paste the message, link, UPI handle, or invoice text here (or click Speak to dictate what a caller said)...",
    paste: "Paste",
    clear: "Clear",
    speak: "Speak",
    stopMic: "Stop Mic",
    preScan: "Pre-Scan:",
    ctrlEnterHint: "Treated strictly as untrusted data • Press Ctrl+Enter or click Analyze Risk",
    fileDropTitle: "Drag & drop, paste screenshot (Ctrl+V), or click to upload",
    fileDropSubtitle: "PNG, JPEG, WEBP, or PDF up to 5 MB (magic-byte verified)",
    fileContextLabel: "Optional context (where did you receive this?)",
    voiceBannerTitle: "Voice Phishing (Vishing) & Live Call Shield",
    voiceBannerDesc:
      "Speak what a suspicious caller said, record speakerphone audio live, or upload a call recording (MP3/WAV/M4A/WEBM) to detect Digital Arrest, CBI/TRAI/Bank impersonation, and OTP traps.",
    voiceModeDictate: "Live Dictate",
    voiceModeAudio: "Record / Upload Audio",
    startSpeaking: "Start Speaking",
    stopDictating: "Stop Dictating",
    clearTranscript: "Clear Transcript",
    voicePlaceholder:
      "Your spoken words appear here (you can edit before clicking Analyze Risk)...",
    recordTitle: "1. Record Live Call / Voice",
    recordDesc:
      "Record a suspicious speakerphone call or explain what happened (up to 90 sec). Gemini analyzes the audio directly.",
    startRecording: "Start Recording",
    uploadAudioTitle: "2. Or Upload Call Recording",
    uploadAudioSubtitle: "MP3, WAV, M4A, WEBM, or OGG (max 5 MB)",
    audioContextLabel: "Optional call context (who is claiming to call?)",
    groundingToggle: "Google Search grounding",
    autoSpeakToggle: "Speak verdict aloud",
    analyzeRisk: "Analyze Risk",
    analyzing: "Analyzing...",
    cancel: "Cancel",
    retry: "Retry",
    recentScans: "Recent Scans:",
    stages: ["Reading Input", "AI Extraction", "Rules & Verification"],
    watchLiveThinking: "Watch Live Thinking",
    hideThinking: "Hide Thinking",
    verdictHeadline: {
      HIGH_RISK: "STOP — LIKELY SCAM (DO NOT PAY OR SHARE)",
      VERIFY_INDEPENDENTLY: "PAUSE — VERIFY BEFORE ACTING",
      SAFE_LOOKING: "LOOKS SAFE — NO SCAM SIGNALS FOUND",
    },
    verdictAction: {
      HIGH_RISK:
        "Do NOT enter UPI PIN, scan QR, share OTP, or click links. If money was sent, call 1930 immediately.",
      VERIFY_INDEPENDENTLY:
        "Do NOT use links or phone numbers from this message. Open your official bank/UPI app directly to check.",
      SAFE_LOOKING:
        "No known scam triggers detected. Still confirm unrecognized transactions directly inside your official bank app.",
    },
    doRightNow: "What to do right now",
    call1930: "Call 1930 Helpline",
    chakshuReport: "Chakshu Report",
    readAloud: "Read Aloud",
    stopVoice: "Stop Voice",
    copyFamilyAlert: "Copy Family Alert",
    alertCopied: "Alert Copied",
    exportTxt: "Export .txt",
    highFlags: "High-Severity Flags",
    medLowFlags: "Medium / Low Flags",
    safeChecks: "Safe Checks Passed",
    webGrounding: "Web Grounding",
    whyInspect: "Why (click to inspect):",
    whySafe: "Why:",
    zeroIndicators: "0 fraud indicators triggered",
    transcriptHeading: "Call Audio Transcript (Extracted by Gemini)",
    highlightHeading: "Suspicious Phrases Highlighted in Your Message",
    clickToJump: "Click any highlighted phrase to jump to its explanation",
    matchedIndicatorsHeading: "Matched Risk Indicators",
    filterAll: "All",
    filterHigh: "High",
    filterMedium: "Medium",
    filterLow: "Low",
    evidenceLabel: "Evidence:",
    checksPassedHeading: "Checks Passed (Safe Signals)",
    invoiceAuditHeading: "Deterministic Invoice & GSTIN Audit",
    gstinValid: "GSTIN Checksum Valid",
    gstinInvalid: "GSTIN Invalid",
    noGstin: "No GSTIN Provided",
    mathChecked: "Arithmetic Audited",
    mathSkipped: "Insufficient Totals for Math Check",
    noInvoiceErrors: "No GSTIN checksum, slab, or arithmetic discrepancies detected.",
    groundingHeading: "Google Search Grounding Verification",
    groundingStatus: {
      corroborated: "Corroborated via Search",
      not_independently_confirmed: "Not Independently Confirmed",
      unavailable: "Search Check Unavailable",
      not_requested: "Not Requested",
    },
    checklistHeading: "Interactive Safety Checklist",
    doneLabel: "done",
    uncertaintiesHeading: "Uncertainties & Limits",
    noUncertainties:
      "No major extraction ambiguities noted, though sender identity outside official channels remains unverified.",
    partialFallbackNotice:
      "Gemini AI extraction was temporarily unavailable, so this result is based on instant deterministic safety rules, URL parsing, and GSTIN checks. Retry shortly for full AI analysis.",
    reportHeading: "Incident Reporting Draft",
    reportSub: "Use this structured summary for National Cybercrime Helpline 1930 or bank dispute",
    copyDraft: "Copy Draft",
    copied: "Copied",
    traceHeading: "Decision Trace (Gemini Evidence vs. Deterministic Rules)",
    copyTrace: "Copy Trace",
    copiedTrace: "Copied Trace",
    thinkHeading: "Agent Think Mode",
    thinkLiveBadge: "Live Thinking",
    thinkShow: "Showing",
    thinkExpand: "Click to expand",
    thinkHide: "Hide Thinking",
    thinkCopy: "Copy Thinking",
    footerTagline:
      "KavachPay AI — Decision-support triage only • Never share OTPs or enter UPI PIN to receive money",
    privacyModeLabel: "Save History",
    privacyModeOn: "Private Mode (No History)",
    shareAlert: "Share Alert",
    privacyUploadHint:
      "Privacy tip: Blur OTPs, full card numbers, or Aadhaar digits before uploading screenshots.",
    autoSpeakWarning:
      "Avoid auto-speak in public or while a suspicious caller is still on the line.",
    recordingConsentNote:
      "Use recordings only to review suspicious calls; never share raw call audio publicly.",
    noLocalVoiceWarning:
      "Your browser may lack an installed voice for this language and could read text with a fallback accent.",
    defangLinksToggle: "Defang links (hxxps://...[.]...)",
    clearDetails: "Clear fields",
    utrHint: "UPI UTR numbers are usually 12 digits — double-check before submitting.",
    qrDetectedLabel: "QR Code Detected (offline scan)",
    officialDomainBadge: "Official",
    externalDomainBadge: "External",
    subjectLabel: "Subject:",
    clipboardBlockedMsg:
      "Clipboard access was blocked by your browser — please select and copy the text below manually.",
    removeLabel: "Remove",
    contextChips: [
      "WhatsApp message",
      "SMS / KYC link",
      "UPI QR or collect request",
      "Vendor PDF invoice",
    ],
    vishingChips: [
      "Caller claiming Police / CBI / TRAI",
      "Caller claiming Bank KYC / Fraud Dept",
      "Automated IVR 'Press 1' call",
      "Urgent relative emergency call",
    ],
    fileContextPlaceholder: "e.g., Received on WhatsApp claiming electricity disconnection notice",
    audioContextPlaceholder:
      "e.g., Unknown +91 number claiming Mumbai Police digital arrest on WhatsApp call",
  },
  hinglish: {
    subtitle: "UPI, Phishing aur Invoice Scam Suraksha Kavach",
    helplineButton: "1930 Cyber Helpline",
    safetyBanner:
      "Sirf shuruati scam check tool — paise milne ke liye kabhi OTP mat batao aur UPI PIN mat daalo.",
    statusOnline: "AI Shield Online",
    statusFallback: "Sirf Rules Mode",
    statusOffline: "Backend Offline",
    statusChecking: "Check ho raha hai",
    sampleHeading: "1-Click Indian Scam & Safe Examples",
    sampleHint: "Card par click karein — phir Analyze Risk dabayein",
    sampleLabels: {
      "upi-pin-receive": { label: "UPI PIN / QR Receive Trap", badge: "UPI Scam" },
      "sbi-kyc-phishing": { label: "Fake Bank KYC SMS", badge: "Phishing" },
      "digital-arrest-vishing": { label: "TRAI / CBI 'Digital Arrest' Call", badge: "Voice Call" },
      "doctored-invoice": { label: "Fake Vendor Bill", badge: "Invoice Fraud" },
      "legit-bank-alert": { label: "Asli Bank Alert (Safe)", badge: "Safe" },
    },
    tabText: "Text / Link / UPI",
    tabFile: "Screenshot / PDF",
    tabVoice: "Voice / Call Shield",
    textLabel: "Sandigdh SMS, WhatsApp, link, UPI ya bill text",
    textPlaceholder: "Message, link ya UPI ID yahan paste karein (ya bol kar likhein)...",
    paste: "Paste",
    clear: "Saaf karein",
    speak: "Bolein",
    stopMic: "Mic band",
    preScan: "Quick Scan:",
    ctrlEnterHint: "Ctrl+Enter dabayein ya Analyze Risk click karein",
    fileDropTitle: "Screenshot/PDF yahan chhodein ya upload karein",
    fileDropSubtitle: "PNG, JPEG, WEBP ya PDF (max 5 MB)",
    fileContextLabel: "Extra detail (ye kahan mila?)",
    voiceBannerTitle: "Voice Call Scam (Vishing) Shield",
    voiceBannerDesc:
      "Caller ne jo kaha bolein, speakerphone call record karein, ya WhatsApp voice note (.opus/.mp3/.wav) upload karein.",
    voiceModeDictate: "Bol kar likhein",
    voiceModeAudio: "Audio Record / Upload",
    startSpeaking: "Bolna shuru karein",
    stopDictating: "Rokein",
    clearTranscript: "Saaf karein",
    voicePlaceholder: "Aapki boli hui baat yahan dikhegi...",
    recordTitle: "1. Live Call / Voice Record",
    recordDesc: "Speakerphone call record karein (90 sec tak).",
    startRecording: "Recording shuru",
    uploadAudioTitle: "2. Ya Call / WhatsApp Audio Upload",
    uploadAudioSubtitle: "MP3, WAV, OPUS, M4A, WEBM, OGG, AMR (max 5 MB)",
    audioContextLabel: "Call context (kiske naam se call aaya?)",
    groundingToggle: "Google Search verify",
    autoSpeakToggle: "Natija bol kar sunao",
    analyzeRisk: "Risk Check Karein",
    analyzing: "Check ho raha hai...",
    cancel: "Cancel",
    retry: "Dobara try",
    recentScans: "Haal ke scans:",
    stages: ["Input padh rahe hain", "AI check", "Rules & verify"],
    watchLiveThinking: "AI Soch Dekhein",
    hideThinking: "Chhupayein",
    verdictHeadline: {
      HIGH_RISK: "RUKO — LIKELY SCAM (PAISE YA OTP MAT DO)",
      VERIFY_INDEPENDENTLY: "THAHRO — PEHLE KHUD CHECK KARO",
      SAFE_LOOKING: "SAFE LAG RAHA HAI — KOI SCAM SIGNAL NAHI",
    },
    verdictAction: {
      HIGH_RISK:
        "UPI PIN mat daalo, QR scan mat karo, OTP mat batao. Agar paise kat gaye hain to turant 1930 call karo.",
      VERIFY_INDEPENDENTLY:
        "Is message ke link ya number par mat jao. Apna official bank/UPI app khol kar check karo.",
      SAFE_LOOKING:
        "Koi scam signal nahi mila. Phir bhi anjaan transaction official bank app mein confirm karein.",
    },
    doRightNow: "Abhi kya karein",
    call1930: "1930 Call Karein",
    chakshuReport: "Chakshu Report",
    readAloud: "Bol kar sunao",
    stopVoice: "Awaaz band",
    copyFamilyAlert: "Family Alert Copy",
    alertCopied: "Copy ho gaya",
    exportTxt: ".txt Download",
    highFlags: "Bade Khatre",
    medLowFlags: "Medium / Low",
    safeChecks: "Safe Checks",
    webGrounding: "Web Check",
    whyInspect: "Kyun (click karein):",
    whySafe: "Kyun:",
    zeroIndicators: "0 scam signals mile",
    transcriptHeading: "Call Audio Transcript (Edit kar sakte hain)",
    highlightHeading: "Message mein sandigdh hisse",
    clickToJump: "Samajhne ke liye highlighted line par click karein",
    matchedIndicatorsHeading: "Pakde gaye Risk Signals",
    filterAll: "Sab",
    filterHigh: "High",
    filterMedium: "Medium",
    filterLow: "Low",
    evidenceLabel: "Saboot:",
    checksPassedHeading: "Safe Checks Pass Hue",
    invoiceAuditHeading: "Invoice aur GSTIN Check",
    gstinValid: "GSTIN sahi hai",
    gstinInvalid: "GSTIN galat hai",
    noGstin: "GSTIN nahi diya",
    mathChecked: "Hisaab check hua",
    mathSkipped: "Poora total nahi mila",
    noInvoiceErrors: "GSTIN, IFSC ya hisaab mein koi galti nahi mili.",
    groundingHeading: "Google Search Verification",
    groundingStatus: {
      corroborated: "Search se confirm",
      not_independently_confirmed: "Confirm nahi hua",
      unavailable: "Available nahi",
      not_requested: "Skip kiya",
    },
    checklistHeading: "Safety Checklist",
    doneLabel: "done",
    uncertaintiesHeading: "Limitations",
    noUncertainties: "Koi badi kami nahi mili.",
    partialFallbackNotice:
      "Gemini AI abhi busy hai — ye result turant Python safety rules par based hai.",
    reportHeading: "1930 Complaint Draft",
    reportSub: "National Cyber Helpline 1930 ya bank dispute ke liye ready summary",
    copyDraft: "Draft Copy",
    copied: "Copy ho gaya",
    traceHeading: "Decision Trace",
    copyTrace: "Copy Trace",
    copiedTrace: "Copy ho gaya",
    thinkHeading: "Agent Think Mode",
    thinkLiveBadge: "Live Thinking",
    thinkShow: "Khula hai",
    thinkExpand: "Click karke dekhein",
    thinkHide: "Chhupayein",
    thinkCopy: "Copy",
    footerTagline:
      "KavachPay AI — Sirf madad ke liye • OTP mat batao aur paise lene ke liye UPI PIN mat daalo",
    privacyModeLabel: "History save karo",
    privacyModeOn: "Private Mode (No History)",
    shareAlert: "Alert Share",
    privacyUploadHint:
      "Privacy tip: Upload se pehle OTP, card number ya Aadhaar blur kar dein.",
    autoSpeakWarning:
      "Public jagah ya call ke beech auto-speak band rakhein.",
    recordingConsentNote:
      "Call recording sirf check ke liye rakhein; public share na karein.",
    noLocalVoiceWarning:
      "Browser mein is language ki voice nahi mili — AI Voice button try kar sakte hain.",
    defangLinksToggle: "Links safe (defang) karo",
    clearDetails: "Saaf karein",
    utrHint: "UPI UTR aam taur par 12 digit ka hota hai — ek baar check karein.",
    qrDetectedLabel: "QR Code padha gaya (offline)",
    officialDomainBadge: "Official",
    externalDomainBadge: "Bahri link",
    subjectLabel: "Subject:",
    clipboardBlockedMsg: "Clipboard block hai — neeche se manual copy kar lein.",
    removeLabel: "Hatayein",
    contextChips: ["WhatsApp message", "SMS / KYC link", "UPI QR request", "Vendor PDF bill"],
    vishingChips: [
      "Police / CBI / TRAI ban kar call",
      "Bank KYC / Fraud dept call",
      "IVR 'Press 1' call",
      "Relative emergency call",
    ],
    fileContextPlaceholder: "jaise: WhatsApp par bijli bill katne ka notice aaya",
    audioContextPlaceholder: "jaise: Unknown +91 number se Digital Arrest call",
  },
  hi: {
    subtitle: "UPI, फ़िशिंग और इनवॉइस धोखाधड़ी सुरक्षा कवच",
    helplineButton: "1930 साइबर हेल्पलाइन",
    safetyBanner:
      "केवल प्रारंभिक जांच सहायक — पैसे पाने के लिए कभी OTP साझा न करें या UPI PIN न डालें। लिंक ऑफ़लाइन जांचे जाते हैं।",
    statusOnline: "AI कवच ऑनलाइन",
    statusFallback: "केवल नियम मोड",
    statusOffline: "बैकएंड ऑफ़लाइन",
    statusChecking: "जांच जारी",
    sampleHeading: "1-क्लिक भारतीय ठगी, कॉल फ्रॉड और सुरक्षित उदाहरण",
    sampleHint: "लोड करने के लिए क्लिक करें — फिर 'जोखिम जांचें' दबाएं",
    sampleLabels: {
      "upi-pin-receive": { label: "UPI PIN / QR रिसीव जाल", badge: "UPI ठगी" },
      "sbi-kyc-phishing": { label: "नकली बैंक KYC फ़िशिंग SMS", badge: "फ़िशिंग" },
      "digital-arrest-vishing": {
        label: "TRAI / CBI 'डिजिटल अरेस्ट' कॉल",
        badge: "वॉयस फ़िशिंग",
      },
      "doctored-invoice": { label: "बदला हुआ वेंडर इनवॉइस", badge: "बिल धोखाधड़ी" },
      "legit-bank-alert": { label: "असली बैंक अलर्ट (सुरक्षित)", badge: "सुरक्षित" },
    },
    tabText: "टेक्स्ट / लिंक / UPI",
    tabFile: "स्क्रीनशॉट / PDF",
    tabVoice: "वॉयस / कॉल शील्ड",
    textLabel: "संदिग्ध SMS, WhatsApp संदेश, लिंक, UPI या इनवॉइस टेक्स्ट",
    textPlaceholder: "संदेश, लिंक, UPI ID या बिल टेक्स्ट यहां पेस्ट करें (या 'बोलें' दबाकर कॉलर की बात दर्ज करें)...",
    paste: "पेस्ट",
    clear: "साफ़ करें",
    speak: "बोलें",
    stopMic: "माइक बंद करें",
    preScan: "प्रारंभिक जांच:",
    ctrlEnterHint: "सुरक्षा के लिए केवल टेक्स्ट के रूप में जांच • Ctrl+Enter दबाएं या 'जोखिम जांचें' क्लिक करें",
    fileDropTitle: "स्क्रीनशॉट/PDF यहां छोड़ें, पेस्ट करें (Ctrl+V) या अपलोड करें",
    fileDropSubtitle: "PNG, JPEG, WEBP या PDF अधिकतम 5 MB",
    fileContextLabel: "अतिरिक्त जानकारी (यह कहां मिला?)",
    voiceBannerTitle: "वॉयस फ़िशिंग (विशिंग) और लाइव कॉल शील्ड",
    voiceBannerDesc:
      "कॉलर ने क्या कहा उसे बोलकर बताएं, लाइव कॉल रिकॉर्ड करें या MP3/WAV/M4A कॉल रिकॉर्डिंग अपलोड करें — डिजिटल अरेस्ट, CBI/TRAI और OTP ठगी तुरंत जांचें।",
    voiceModeDictate: "बोलकर लिखें",
    voiceModeAudio: "ऑडियो रिकॉर्ड / अपलोड",
    startSpeaking: "बोलना शुरू करें",
    stopDictating: "रोकें",
    clearTranscript: "साफ़ करें",
    voicePlaceholder: "आपकी बोली हुई बात यहां दिखेगी (जांच से पहले संपादित कर सकते हैं)...",
    recordTitle: "1. लाइव कॉल / आवाज़ रिकॉर्ड करें",
    recordDesc: "संदिग्ध स्पीकरफोन कॉल रिकॉर्ड करें (90 सेकंड तक)। Gemini सीधे ऑडियो की जांच करेगा।",
    startRecording: "रिकॉर्डिंग शुरू करें",
    uploadAudioTitle: "2. या कॉल रिकॉर्डिंग अपलोड करें",
    uploadAudioSubtitle: "MP3, WAV, M4A, WEBM या OGG (अधिकतम 5 MB)",
    audioContextLabel: "कॉल का संदर्भ (कॉलर किसके नाम से बोल रहा था?)",
    groundingToggle: "Google Search सत्यापन",
    autoSpeakToggle: "परिणाम बोलकर सुनाएं",
    analyzeRisk: "जोखिम जांचें",
    analyzing: "जांच हो रही है...",
    cancel: "रद्द करें",
    retry: "पुनः प्रयास",
    recentScans: "हाल की जांच:",
    stages: ["इनपुट पढ़ना", "AI विश्लेषण", "नियम और सत्यापन"],
    watchLiveThinking: "AI की सोच लाइव देखें",
    hideThinking: "सोच छिपाएं",
    verdictHeadline: {
      HIGH_RISK: "रुकें — संभावित ठगी (पैसे या OTP न दें)",
      VERIFY_INDEPENDENTLY: "थोड़ा रुकें — पहले अलग से पुष्टि करें",
      SAFE_LOOKING: "सुरक्षित दिखता है — कोई ठगी संकेत नहीं मिला",
    },
    verdictAction: {
      HIGH_RISK:
        "UPI PIN न डालें, QR स्कैन न करें, OTP साझा न करें और लिंक न खोलें। यदि पैसे कट गए हैं तो तुरंत 1930 पर कॉल करें।",
      VERIFY_INDEPENDENTLY:
        "इस संदेश के लिंक या नंबर का उपयोग न करें। अपना आधिकारिक बैंक/UPI ऐप सीधे खोलकर जांचें।",
      SAFE_LOOKING:
        "कोई ज्ञात ठगी संकेत नहीं मिला। फिर भी अपरिचित लेन-देन की पुष्टि अपने आधिकारिक बैंक ऐप में करें।",
    },
    doRightNow: "अभी क्या करें",
    call1930: "1930 हेल्पलाइन कॉल करें",
    chakshuReport: "Chakshu रिपोर्ट",
    readAloud: "बोलकर सुनाएं",
    stopVoice: "आवाज़ रोकें",
    copyFamilyAlert: "परिवार अलर्ट कॉपी करें",
    alertCopied: "अलर्ट कॉपी हुआ",
    exportTxt: ".txt डाउनलोड",
    highFlags: "उच्च-जोखिम संकेत",
    medLowFlags: "मध्यम / निम्न संकेत",
    safeChecks: "सुरक्षित जांच पास",
    webGrounding: "वेब सत्यापन",
    whyInspect: "क्यों (विस्तार देखें):",
    whySafe: "क्यों:",
    zeroIndicators: "0 धोखाधड़ी संकेत मिले",
    transcriptHeading: "कॉल ऑडियो ट्रांसक्रिप्ट (Gemini द्वारा)",
    highlightHeading: "आपके संदेश में मिले संदिग्ध हिस्से",
    clickToJump: "विस्तार जानने के लिए किसी भी हाइलाइट किए गए हिस्से पर क्लिक करें",
    matchedIndicatorsHeading: "मिले जोखिम संकेत",
    filterAll: "सभी",
    filterHigh: "उच्च",
    filterMedium: "मध्यम",
    filterLow: "निम्न",
    evidenceLabel: "सबूत:",
    checksPassedHeading: "पास हुई सुरक्षा जांच (सुरक्षित संकेत)",
    invoiceAuditHeading: "इनवॉइस एवं GSTIN गणितीय जांच",
    gstinValid: "GSTIN सही है",
    gstinInvalid: "GSTIN अमान्य",
    noGstin: "GSTIN नहीं मिला",
    mathChecked: "गणित जांचा गया",
    mathSkipped: "गणित के लिए डेटा अपर्याप्त",
    noInvoiceErrors: "GSTIN चेकसम, टैक्स स्लैब या योग में कोई गड़बड़ी नहीं मिली।",
    groundingHeading: "Google Search सत्यापन परिणाम",
    groundingStatus: {
      corroborated: "Search से पुष्ट",
      not_independently_confirmed: "स्वतंत्र पुष्टि नहीं हुई",
      unavailable: "Search जांच अनुपलब्ध",
      not_requested: "अनुरोध नहीं",
    },
    checklistHeading: "सुरक्षा चेकलिस्ट",
    doneLabel: "पूर्ण",
    uncertaintiesHeading: "सीमाएं और अनिश्चितताएं",
    noUncertainties: "कोई बड़ी अस्पष्टता नहीं मिली, फिर भी आधिकारिक माध्यम से अलग पुष्टि रखें।",
    partialFallbackNotice:
      "Gemini AI सेवा अस्थायी रूप से अनुपलब्ध थी, इसलिए यह परिणाम तुरंत सुरक्षा नियमों, URL पार्सिंग और GSTIN जांच पर आधारित है।",
    reportHeading: "शिकायत ड्राफ्ट",
    reportSub: "राष्ट्रीय साइबर क्राइम हेल्पलाइन 1930 या बैंक विवाद के लिए उपयोगी सारांश",
    copyDraft: "ड्राफ्ट कॉपी करें",
    copied: "कॉपी हुआ",
    traceHeading: "निर्णय विवरण (Gemini बनाम सुरक्षा नियम)",
    copyTrace: "विवरण कॉपी करें",
    copiedTrace: "कॉपी हुआ",
    thinkHeading: "एजेंट थिंक मोड",
    thinkLiveBadge: "लाइव सोच",
    thinkShow: "खुला है",
    thinkExpand: "देखने के लिए क्लिक करें",
    thinkHide: "सोच छिपाएं",
    thinkCopy: "कॉपी करें",
    footerTagline:
      "KavachPay AI — केवल प्रारंभिक जांच सहायक • OTP साझा न करें और पैसे पाने हेतु UPI PIN न डालें",
    privacyModeLabel: "इतिहास सहेजें",
    privacyModeOn: "प्राइवेट मोड (इतिहास बंद)",
    shareAlert: "अलर्ट शेयर करें",
    privacyUploadHint:
      "गोपनीयता सुझाव: अपलोड से पहले OTP, पूरा कार्ड नंबर या आधार अंक धुंधले कर दें।",
    autoSpeakWarning:
      "सार्वजनिक स्थान पर या संदिग्ध कॉल के दौरान ऑटो-स्पीक बंद रखें।",
    recordingConsentNote:
      "कॉल रिकॉर्डिंग केवल जांच के लिए रखें; इसे सार्वजनिक रूप से साझा न करें।",
    noLocalVoiceWarning:
      "आपके ब्राउज़र में इस भाषा की आवाज़ उपलब्ध नहीं है; दूसरी आवाज़ से पढ़ा जा सकता है।",
    defangLinksToggle: "लिंक सुरक्षित (defang) करें",
    clearDetails: "फ़ील्ड साफ़ करें",
    utrHint: "UPI UTR नंबर सामान्यतः 12 अंकों का होता है — भेजने से पहले जांच लें।",
    qrDetectedLabel: "QR कोड पढ़ा गया (ऑफ़लाइन स्कैन)",
    officialDomainBadge: "आधिकारिक",
    externalDomainBadge: "बाहरी",
    subjectLabel: "विषय:",
    clipboardBlockedMsg:
      "ब्राउज़र ने क्लिपबोर्ड रोक दिया है — कृपया नीचे दिया गया टेक्स्ट स्वयं कॉपी करें।",
    removeLabel: "हटाएं",
    contextChips: ["WhatsApp संदेश", "SMS / KYC लिंक", "UPI QR / कलेक्ट अनुरोध", "वेंडर PDF बिल"],
    vishingChips: [
      "पुलिस / CBI / TRAI बनकर कॉल",
      "बैंक KYC / फ्रॉड विभाग बनकर कॉल",
      "ऑटोमेटेड IVR '1 दबाएं' कॉल",
      "रिश्तेदार की आपातकालीन कॉल",
    ],
    fileContextPlaceholder: "उदा.: WhatsApp पर बिजली कटने का नोटिस मिला",
    audioContextPlaceholder: "उदा.: अज्ञात +91 नंबर से मुंबई पुलिस डिजिटल अरेस्ट का कॉल",
  },
  mr: {
    subtitle: "UPI, फिशिंग आणि इन्व्हॉइस फसवणूक संरक्षण कवच",
    helplineButton: "1930 सायबर हेल्पलाइन",
    safetyBanner:
      "केवळ प्राथमिक तपासणी सहाय्यक — पैसे मिळवण्यासाठी कधीही OTP देऊ नका किंवा UPI PIN टाकू नका.",
    statusOnline: "AI कवच ऑनलाइन",
    statusFallback: "फक्त नियम मोड",
    statusOffline: "बॅकएंड ऑफलाइन",
    statusChecking: "तपासणी सुरू",
    sampleHeading: "1-क्लिक भारतीय फसवणूक, कॉल फ्रॉड आणि सुरक्षित उदाहरणे",
    sampleHint: "लोड करण्यासाठी क्लिक करा — नंतर 'जोखीम तपासा' दाबा",
    sampleLabels: {
      "upi-pin-receive": { label: "UPI PIN / QR रिसीव्ह सापळा", badge: "UPI फसवणूक" },
      "sbi-kyc-phishing": { label: "बनावट बँक KYC SMS", badge: "फिशिंग" },
      "digital-arrest-vishing": {
        label: "TRAI / CBI 'डिजिटल अरेस्ट' कॉल",
        badge: "व्हॉइस फिशिंग",
      },
      "doctored-invoice": { label: "बनावट व्हेंडर इन्व्हॉइस", badge: "बिल फसवणूक" },
      "legit-bank-alert": { label: "खरा बँक अलर्ट (सुरक्षित)", badge: "सुरक्षित" },
    },
    tabText: "मजकूर / लिंक / UPI",
    tabFile: "स्क्रीनशॉट / PDF",
    tabVoice: "व्हॉइस / कॉल शील्ड",
    textLabel: "संशयास्पद SMS, WhatsApp संदेश, लिंक, UPI किंवा इन्व्हॉइस मजकूर",
    textPlaceholder: "संदेश, लिंक किंवा UPI ID येथे पेस्ट करा (किंवा 'बोला' दाबून सांगा)...",
    paste: "पेस्ट",
    clear: "साफ करा",
    speak: "बोला",
    stopMic: "माइक थांबवा",
    preScan: "प्राथमिक तपासणी:",
    ctrlEnterHint: "Ctrl+Enter दाबा किंवा 'जोखीम तपासा' क्लिक करा",
    fileDropTitle: "स्क्रीनशॉट/PDF येथे टाका, पेस्ट करा किंवा अपलोड करा",
    fileDropSubtitle: "PNG, JPEG, WEBP किंवा PDF (कमाल 5 MB)",
    fileContextLabel: "अतिरिक्त संदर्भ (हे कुठे मिळाले?)",
    voiceBannerTitle: "व्हॉइस फिशिंग (विशिंग) आणि कॉल शील्ड",
    voiceBannerDesc:
      "संशयास्पद कॉलर काय म्हणाला ते बोलून सांगा, कॉल रेकॉर्ड करा किंवा ऑडिओ अपलोड करा.",
    voiceModeDictate: "बोलून लिहा",
    voiceModeAudio: "ऑडिओ रेकॉर्ड / अपलोड",
    startSpeaking: "बोलणे सुरू करा",
    stopDictating: "थांबवा",
    clearTranscript: "साफ करा",
    voicePlaceholder: "तुम्ही बोललेला मजकूर येथे दिसेल...",
    recordTitle: "1. थेट कॉल / आवाज रेकॉर्ड करा",
    recordDesc: "स्पीकरफोन कॉल रेकॉर्ड करा (90 सेकंदांपर्यंत).",
    startRecording: "रेकॉर्डिंग सुरू करा",
    uploadAudioTitle: "2. किंवा कॉल रेकॉर्डिंग अपलोड करा",
    uploadAudioSubtitle: "MP3, WAV, M4A, WEBM किंवा OGG (कमाल 5 MB)",
    audioContextLabel: "कॉलचा संदर्भ (कोणत्या नावाने कॉल आला?)",
    groundingToggle: "Google Search पडताळणी",
    autoSpeakToggle: "निकाल बोलून ऐकवा",
    analyzeRisk: "जोखीम तपासा",
    analyzing: "तपासणी सुरू...",
    cancel: "रद्द करा",
    retry: "पुन्हा प्रयत्न",
    recentScans: "अलीकडील तपासण्या:",
    stages: ["इनपुट वाचन", "AI विश्लेषण", "नियम आणि पडताळणी"],
    watchLiveThinking: "AI विचार थेट पहा",
    hideThinking: "लपवा",
    verdictHeadline: {
      HIGH_RISK: "थांबा — संभाव्य फसवणूक (पैसे किंवा OTP देऊ नका)",
      VERIFY_INDEPENDENTLY: "थांबा — आधी वेगळ्या मार्गाने खात्री करा",
      SAFE_LOOKING: "सुरक्षित दिसते — फसवणुकीचे संकेत नाहीत",
    },
    verdictAction: {
      HIGH_RISK:
        "UPI PIN टाकू नका, QR स्कॅन करू नका किंवा OTP सांगू नका. पैसे गेले असल्यास तात्काळ 1930 वर कॉल करा.",
      VERIFY_INDEPENDENTLY:
        "संदेशातील लिंक किंवा नंबर वापरू नका. अधिकृत बँक/UPI अ‍ॅप स्वतः उघडून तपासा.",
      SAFE_LOOKING:
        "ज्ञात फसवणूक संकेत आढळले नाहीत. तरीही अपरिचित व्यवहार अधिकृत अ‍ॅपमध्ये तपासा.",
    },
    doRightNow: "आत्ता काय करावे",
    call1930: "1930 हेल्पलाइन कॉल करा",
    chakshuReport: "Chakshu तक्रार",
    readAloud: "वाचून दाखवा",
    stopVoice: "आवाज थांबवा",
    copyFamilyAlert: "कुटुंब अलर्ट कॉपी करा",
    alertCopied: "कॉपी झाले",
    exportTxt: ".txt डाउनलोड",
    highFlags: "उच्च-जोखीम संकेत",
    medLowFlags: "मध्यम / कमी संकेत",
    safeChecks: "सुरक्षित तपासण्या",
    webGrounding: "वेब पडताळणी",
    whyInspect: "का (तपशील पहा):",
    whySafe: "का:",
    zeroIndicators: "0 फसवणूक संकेत",
    transcriptHeading: "कॉल ऑडिओ उतारा (Gemini)",
    highlightHeading: "संदेशातील संशयास्पद शब्द",
    clickToJump: "तपशिलासाठी हायलाइट केलेल्या भागावर क्लिक करा",
    matchedIndicatorsHeading: "आढळलेले जोखीम संकेत",
    filterAll: "सर्व",
    filterHigh: "उच्च",
    filterMedium: "मध्यम",
    filterLow: "कमी",
    evidenceLabel: "पुरावा:",
    checksPassedHeading: "उत्तीर्ण सुरक्षा तपासण्या",
    invoiceAuditHeading: "इन्व्हॉइस व GSTIN पडताळणी",
    gstinValid: "GSTIN वैध",
    gstinInvalid: "GSTIN अवैध",
    noGstin: "GSTIN नाही",
    mathChecked: "गणित तपासले",
    mathSkipped: "गणित अपूर्ण",
    noInvoiceErrors: "GSTIN किंवा बेरजेमध्ये तफावत नाही.",
    groundingHeading: "Google Search पडताळणी",
    groundingStatus: {
      corroborated: "Search द्वारे पुष्ट",
      not_independently_confirmed: "स्वतंत्र खात्री नाही",
      unavailable: "उपलब्ध नाही",
      not_requested: "विनंती नाही",
    },
    checklistHeading: "सुरक्षा चेकलिस्ट",
    doneLabel: "पूर्ण",
    uncertaintiesHeading: "अनिश्चितता व मर्यादा",
    noUncertainties: "कोणतीही मोठी संदिग्धता आढळली नाही.",
    partialFallbackNotice: "Gemini AI तात्पुरते अनुपलब्ध आहे; हा निकाल सुरक्षा नियमांवर आधारित आहे.",
    reportHeading: "तक्रार मसुदा",
    reportSub: "1930 सायबर क्राइम हेल्पलाइनसाठी तयार सारांश",
    copyDraft: "मसुदा कॉपी करा",
    copied: "कॉपी झाले",
    traceHeading: "निर्णय तपशील",
    copyTrace: "कॉपी करा",
    copiedTrace: "कॉपी झाले",
    thinkHeading: "एजेंट थिंक मोड",
    thinkLiveBadge: "थेट विचार",
    thinkShow: "उघडे",
    thinkExpand: "विस्तारासाठी क्लिक करा",
    thinkHide: "लपवा",
    thinkCopy: "कॉपी करा",
    footerTagline:
      "KavachPay AI — केवळ प्राथमिक तपासणी सहाय्यक • OTP देऊ नका व पैसे घेण्यासाठी UPI PIN टाकू नका",
    privacyModeLabel: "इतिहास जतन करा",
    privacyModeOn: "खाजगी मोड (इतिहास बंद)",
    shareAlert: "अलर्ट शेअर करा",
    privacyUploadHint:
      "गोपनीयता सूचना: अपलोड करण्यापूर्वी OTP, कार्ड क्रमांक किंवा आधार अंक लपवा.",
    autoSpeakWarning:
      "सार्वजनिक ठिकाणी किंवा संशयास्पद कॉल सुरू असताना ऑटो-स्पीक बंद ठेवा.",
    recordingConsentNote:
      "कॉल रेकॉर्डिंग फक्त तपासासाठी वापरा; सार्वजनिकरीत्या शेअर करू नका.",
    noLocalVoiceWarning:
      "या भाषेचा आवाज ब्राउझरमध्ये उपलब्ध नाही; पर्यायी आवाजात वाचले जाऊ शकते.",
    defangLinksToggle: "लिंक सुरक्षित (defang) करा",
    clearDetails: "माहिती साफ करा",
    utrHint: "UPI UTR क्रमांक साधारणपणे 12 अंकी असतो — पुन्हा तपासा.",
    qrDetectedLabel: "QR कोड आढळला (ऑफलाइन स्कॅन)",
    officialDomainBadge: "अधिकृत",
    externalDomainBadge: "बाह्य",
    subjectLabel: "विषय:",
    clipboardBlockedMsg:
      "ब्राउझरने क्लिपबोर्ड अडवला आहे — कृपया खालील मजकूर स्वतः कॉपी करा.",
    removeLabel: "काढा",
    contextChips: ["WhatsApp संदेश", "SMS / KYC लिंक", "UPI QR / कलेक्ट विनंती", "व्हेंडर PDF बिल"],
    vishingChips: [
      "पोलीस / CBI / TRAI म्हणून कॉल",
      "बँक KYC / फ्रॉड विभाग कॉल",
      "IVR '1 दाबा' कॉल",
      "नातेवाईकाचा आपत्कालीन कॉल",
    ],
    fileContextPlaceholder: "उदा.: WhatsApp वर वीज जोडणी तोडण्याची नोटीस",
    audioContextPlaceholder: "उदा.: अज्ञात +91 नंबरवरून डिजिटल अरेस्टची धमकी",
  },
  ta: {
    subtitle: "UPI, ஃபிஷிங் & பில் மோசடி பாதுகாப்பு கவசம்",
    helplineButton: "1930 சைபர் உதவி எண்",
    safetyBanner:
      "முதற்கட்ட ஆய்வு உதவி மட்டுமே — பணம் பெற OTP பகிரவோ UPI PIN உள்ளிடவோ வேண்டாம்.",
    statusOnline: "AI கவசம் ஆன்லைன்",
    statusFallback: "விதிகள் மட்டும்",
    statusOffline: "பின்தளம் ஆஃப்லைன்",
    statusChecking: "சரிபார்க்கிறது",
    sampleHeading: "1-கிளிக் இந்திய மோசடி & பாதுகாப்பான மாதிரிகள்",
    sampleHint: "ஏற்ற கிளிக் செய்து 'ஆபத்தை ஆராய்' அழுத்தவும்",
    sampleLabels: {
      "upi-pin-receive": { label: "UPI PIN / QR மோசடி", badge: "UPI மோசடி" },
      "sbi-kyc-phishing": { label: "போலி வங்கி KYC SMS", badge: "ஃபிஷிங்" },
      "digital-arrest-vishing": {
        label: "TRAI / CBI 'டிஜிட்டல் அரெஸ்ட்' அழைப்பு",
        badge: "குரல் மோசடி",
      },
      "doctored-invoice": { label: "போலி விலைப்பட்டியல்", badge: "பில் மோசடி" },
      "legit-bank-alert": { label: "உண்மையான வங்கி அறிவிப்பு", badge: "பாதுகாப்பு" },
    },
    tabText: "உரை / இணைப்பு / UPI",
    tabFile: "ஸ்கிரீன்ஷாட் / PDF",
    tabVoice: "குரல் / அழைப்பு கவசம்",
    textLabel: "சந்தேகத்திற்குரிய SMS, WhatsApp, இணைப்பு, UPI அல்லது பில் உரை",
    textPlaceholder: "செய்தி அல்லது இணைப்பை இங்கே ஒட்டவும் (அல்லது பேசவும்)...",
    paste: "ஒட்டு",
    clear: "அழி",
    speak: "பேசு",
    stopMic: "நிறுத்து",
    preScan: "முன் ஆய்வு:",
    ctrlEnterHint: "Ctrl+Enter அழுத்தவும் அல்லது 'ஆபத்தை ஆராய்' கிளிக் செய்யவும்",
    fileDropTitle: "ஸ்கிரீன்ஷாட்/PDF இங்கே இழுத்துப் போடவும் அல்லது பதிவேற்றவும்",
    fileDropSubtitle: "PNG, JPEG, WEBP அல்லது PDF (அதிகபட்சம் 5 MB)",
    fileContextLabel: "கூடுதல் விவரம் (எங்கே கிடைத்தது?)",
    voiceBannerTitle: "குரல் மோசடி (விஷிங்) & அழைப்பு கவசம்",
    voiceBannerDesc:
      "அழைப்பாளர் கூறியதைப் பேசவும், பதிவு செய்யவும் அல்லது MP3/WAV/M4A கோப்பைப் பதிவேற்றவும்.",
    voiceModeDictate: "பேசி எழுது",
    voiceModeAudio: "ஆடியோ பதிவு / பதிவேற்று",
    startSpeaking: "பேசத் தொடங்கு",
    stopDictating: "நிறுத்து",
    clearTranscript: "அழி",
    voicePlaceholder: "நீங்கள் பேசும் வார்த்தைகள் இங்கே வரும்...",
    recordTitle: "1. நேரடி அழைப்பு / குரல் பதிவு",
    recordDesc: "90 வினாடிகள் வரை பதிவு செய்யலாம்.",
    startRecording: "பதிவைத் தொடங்கு",
    uploadAudioTitle: "2. அல்லது ஆடியோ பதிவேற்று",
    uploadAudioSubtitle: "MP3, WAV, M4A, WEBM, OGG (அதிகபட்சம் 5 MB)",
    audioContextLabel: "அழைப்பு விவரம்",
    groundingToggle: "Google Search சரிபார்ப்பு",
    autoSpeakToggle: "முடிவை வாசித்துக்காட்டு",
    analyzeRisk: "ஆபத்தை ஆராய்",
    analyzing: "ஆராய்கிறது...",
    cancel: "ரத்து",
    retry: "மீண்டும் முயற்சி",
    recentScans: "சமீபத்திய ஆய்வுகள்:",
    stages: ["உள்ளீடு வாசிப்பு", "AI ஆய்வு", "விதிகள் & சரிபார்ப்பு"],
    watchLiveThinking: "AI சிந்தனையைப் பார்",
    hideThinking: "மறை",
    verdictHeadline: {
      HIGH_RISK: "நிறுத்து — மோசடி வாய்ப்பு (பணம்/OTP வேண்டாம்)",
      VERIFY_INDEPENDENTLY: "நிறுத்து — முதலில் தனியாக சரிபார்க்கவும்",
      SAFE_LOOKING: "பாதுகாப்பாகத் தெரிகிறது — மோசடி அறிகுறி இல்லை",
    },
    verdictAction: {
      HIGH_RISK:
        "UPI PIN உள்ளிடாதீர்கள், OTP பகிராதீர்கள். பணம் இழந்திருந்தால் உடனே 1930-க்கு அழைக்கவும்.",
      VERIFY_INDEPENDENTLY:
        "செய்தியில் உள்ள இணைப்பு/எண்ணைப் பயன்படுத்த வேண்டாம். அதிகாரப்பூர்வ செயலியில் சரிபார்க்கவும்.",
      SAFE_LOOKING:
        "மோசடி அறிகுறி இல்லை. இருப்பினும் அதிகாரப்பூர்வ வங்கிச் செயலியில் உறுதிசெய்யவும்.",
    },
    doRightNow: "இப்போது செய்ய வேண்டியது",
    call1930: "1930 அழைக்கவும்",
    chakshuReport: "Chakshu புகார்",
    readAloud: "வாசித்துக்காட்டு",
    stopVoice: "நிறுத்து",
    copyFamilyAlert: "எச்சரிக்கை நகல்",
    alertCopied: "நகலெடுக்கப்பட்டது",
    exportTxt: ".txt பதிவிறக்கம்",
    highFlags: "அதிக ஆபத்து",
    medLowFlags: "நடுத்தர / குறைந்த",
    safeChecks: "பாதுகாப்பு சோதனை",
    webGrounding: "இணைய சரிபார்ப்பு",
    whyInspect: "ஏன் (விவரம் பார்க்க):",
    whySafe: "ஏன்:",
    zeroIndicators: "0 மோசடி அறிகுறிகள்",
    transcriptHeading: "அழைப்பு ஆடியோ உரை (Gemini)",
    highlightHeading: "சந்தேகத்திற்குரிய சொற்கள்",
    clickToJump: "விளக்கத்தைக் காண சொல்லைக் கிளிக் செய்க",
    matchedIndicatorsHeading: "ஆபத்து அறிகுறிகள்",
    filterAll: "அனைத்தும்",
    filterHigh: "அதிகம்",
    filterMedium: "நடுத்தரம்",
    filterLow: "குறைவு",
    evidenceLabel: "ஆதாரம்:",
    checksPassedHeading: "பாதுகாப்பு சோதனைகள்",
    invoiceAuditHeading: "விலைப்பட்டியல் & GSTIN ஆய்வு",
    gstinValid: "GSTIN சரி",
    gstinInvalid: "GSTIN தவறு",
    noGstin: "GSTIN இல்லை",
    mathChecked: "கணக்கு சரிபார்க்கப்பட்டது",
    mathSkipped: "கணக்கு விவரம் போதாது",
    noInvoiceErrors: "GSTIN அல்லது கணக்கீட்டுப் பிழைகள் இல்லை.",
    groundingHeading: "Google Search சரிபார்ப்பு",
    groundingStatus: {
      corroborated: "உறுதிசெய்யப்பட்டது",
      not_independently_confirmed: "உறுதிசெய்யப்படவில்லை",
      unavailable: "கிடைக்கவில்லை",
      not_requested: "கோரப்படவில்லை",
    },
    checklistHeading: "பாதுகாப்பு பட்டியல்",
    doneLabel: "முடிந்தது",
    uncertaintiesHeading: "வரம்புகள்",
    noUncertainties: "பெரிய தெளிவின்மை எதுவும் இல்லை.",
    partialFallbackNotice: "Gemini AI தற்காலிகமாக கிடைக்கவில்லை; விதிகள் அடிப்படையிலான முடிவு.",
    reportHeading: "புகார் வரைவு",
    reportSub: "1930 சைபர் குற்ற உதவி எண்ணுக்குப் பயன்படுத்தலாம்",
    copyDraft: "நகலெடு",
    copied: "நகலெடுக்கப்பட்டது",
    traceHeading: "முடிவு விவரம்",
    copyTrace: "நகலெடு",
    copiedTrace: "நகலெடுக்கப்பட்டது",
    thinkHeading: "AI சிந்தனை முறை",
    thinkLiveBadge: "நேரலை",
    thinkShow: "காட்டுகிறது",
    thinkExpand: "விரிவாக்க கிளிக் செய்க",
    thinkHide: "மறை",
    thinkCopy: "நகலெடு",
    footerTagline:
      "KavachPay AI — முதற்கட்ட ஆய்வு உதவி மட்டுமே • OTP பகிராதீர்கள், பணம் பெற UPI PIN உள்ளிடாதீர்கள்",
    privacyModeLabel: "வரலாறு சேமி",
    privacyModeOn: "தனியுரிமை முறை",
    shareAlert: "எச்சரிக்கையைப் பகிர்",
    privacyUploadHint:
      "தனியுரிமை குறிப்பு: பதிவேற்றும் முன் OTP, அட்டை எண், ஆதார் எண்களை மறைக்கவும்.",
    autoSpeakWarning:
      "பொது இடங்களிலோ அழைப்பின்போதோ தானாக வாசிப்பதைத் தவிர்க்கவும்.",
    recordingConsentNote:
      "அழைப்புப் பதிவுகளை ஆய்வுக்கு மட்டுமே பயன்படுத்தவும்; பொதுவில் பகிர வேண்டாம்.",
    noLocalVoiceWarning:
      "இந்த மொழிக்கான குரல் உங்கள் உலாவியில் இல்லாததால் மாற்றுக் குரலில் வாசிக்கப்படலாம்.",
    defangLinksToggle: "இணைப்புகளைப் பாதுகாப்பாக (defang) மாற்று",
    clearDetails: "அழி",
    utrHint: "UPI UTR எண் பொதுவாக 12 இலக்கமாக இருக்கும் — சரிபார்க்கவும்.",
    qrDetectedLabel: "QR குறியீடு கண்டறியப்பட்டது (ஆஃப்லைன்)",
    officialDomainBadge: "அதிகாரப்பூர்வ",
    externalDomainBadge: "வெளி இணைப்பு",
    subjectLabel: "பொருள்:",
    clipboardBlockedMsg:
      "கிளிப்போர்ட் தடுக்கப்பட்டது — கீழே உள்ள உரையை நீங்களே நகலெடுக்கவும்.",
    removeLabel: "நீக்கு",
    contextChips: ["WhatsApp செய்தி", "SMS / KYC இணைப்பு", "UPI QR கோரிக்கை", "PDF பில்"],
    vishingChips: [
      "போலீஸ் / CBI / TRAI அழைப்பு",
      "வங்கி KYC / மோசடி பிரிவு",
      "IVR '1 அழுத்துக' அழைப்பு",
      "உறவினர் அவசர அழைப்பு",
    ],
    fileContextPlaceholder: "எ.கா.: WhatsApp-இல் வந்த மின் இணைப்பு துண்டிப்பு செய்தி",
    audioContextPlaceholder: "எ.கா.: தெரியாத எண்ணில் இருந்து டிஜிட்டல் அரெஸ்ட் அழைப்பு",
  },
  te: {
    subtitle: "UPI, ఫిషింగ్ & ఇన్‌వాయిస్ మోస రక్షణ కవచం",
    helplineButton: "1930 సైబర్ హెల్ప్‌లైన్",
    safetyBanner:
      "ప్రాథమిక సహాయం మాత్రమే — డబ్బు అందుకోవడానికి OTP పంచుకోకండి లేదా UPI PIN నమోదు చేయకండి.",
    statusOnline: "AI కవచం ఆన్‌లైన్",
    statusFallback: "నియమాలు మాత్రమే",
    statusOffline: "బ్యాకెండ్ ఆఫ్‌లైన్",
    statusChecking: "తనిఖీ చేస్తోంది",
    sampleHeading: "1-క్లిక్ భారతీయ మోసాలు & సురక్షిత నమూనాలు",
    sampleHint: "లోడ్ చేసి 'ప్రమాదాన్ని విశ్లేషించు' నొక్కండి",
    sampleLabels: {
      "upi-pin-receive": { label: "UPI PIN / QR మోసం", badge: "UPI మోసం" },
      "sbi-kyc-phishing": { label: "నకిలీ బ్యాంక్ KYC SMS", badge: "ఫిషింగ్" },
      "digital-arrest-vishing": {
        label: "TRAI / CBI 'డిజిటల్ అరెస్ట్' కాల్",
        badge: "వాయిస్ ఫిషింగ్",
      },
      "doctored-invoice": { label: "నకిలీ ఇన్‌వాయిస్", badge: "బిల్ మోసం" },
      "legit-bank-alert": { label: "అసలు బ్యాంక్ అలర్ట్", badge: "సురక్షితం" },
    },
    tabText: "టెక్స్ట్ / లింక్ / UPI",
    tabFile: "స్క్రీన్‌షాట్ / PDF",
    tabVoice: "వాయిస్ / కాల్ షీల్డ్",
    textLabel: "అనుమానాస్పద SMS, WhatsApp, లింక్, UPI లేదా ఇన్‌వాయిస్ టెక్స్ట్",
    textPlaceholder: "సందేశాన్ని ఇక్కడ పేస్ట్ చేయండి (లేదా మాట్లాడి చెప్పండి)...",
    paste: "పేస్ట్",
    clear: "క్లియర్",
    speak: "మాట్లాడు",
    stopMic: "ఆపు",
    preScan: "ముందస్తు తనిఖీ:",
    ctrlEnterHint: "Ctrl+Enter నొక్కండి లేదా 'ప్రమాదాన్ని విశ్లేషించు' క్లిక్ చేయండి",
    fileDropTitle: "స్క్రీన్‌షాట్/PDF ఇక్కడ డ్రాప్ చేయండి లేదా అప్‌లోడ్ చేయండి",
    fileDropSubtitle: "PNG, JPEG, WEBP లేదా PDF (గరిష్ఠం 5 MB)",
    fileContextLabel: "అదనపు వివరాలు",
    voiceBannerTitle: "వాయిస్ ఫిషింగ్ (విషింగ్) & కాల్ షీల్డ్",
    voiceBannerDesc:
      "కాలర్ చెప్పిన విషయాన్ని మాట్లాడండి, రికార్డ్ చేయండి లేదా MP3/WAV/M4A ఫైల్ అప్‌లోడ్ చేయండి.",
    voiceModeDictate: "మాట్లాడి రాయండి",
    voiceModeAudio: "ఆడియో రికార్డ్ / అప్‌లోడ్",
    startSpeaking: "మాట్లాడండి",
    stopDictating: "ఆపు",
    clearTranscript: "క్లియర్",
    voicePlaceholder: "మీ మాటలు ఇక్కడ కనిపిస్తాయి...",
    recordTitle: "1. లైవ్ కాల్ / వాయిస్ రికార్డ్",
    recordDesc: "90 సెకన్ల వరకు రికార్డ్ చేయండి.",
    startRecording: "రికార్డింగ్ ప్రారంభించు",
    uploadAudioTitle: "2. లేదా ఆడియో అప్‌లోడ్",
    uploadAudioSubtitle: "MP3, WAV, M4A, WEBM, OGG (గరిష్ఠం 5 MB)",
    audioContextLabel: "కాల్ సందర్భం",
    groundingToggle: "Google Search ధృవీకరణ",
    autoSpeakToggle: "ఫలితాన్ని చదివి వినిపించు",
    analyzeRisk: "ప్రమాదాన్ని విశ్లేషించు",
    analyzing: "విశ్లేషిస్తోంది...",
    cancel: "రద్దు",
    retry: "మళ్లీ ప్రయత్నించు",
    recentScans: "ఇటీవలి స్కాన్‌లు:",
    stages: ["ఇన్‌పుట్ చదవడం", "AI విశ్లేషణ", "నియమాలు & ధృవీకరణ"],
    watchLiveThinking: "AI ఆలోచన చూడండి",
    hideThinking: "దాచు",
    verdictHeadline: {
      HIGH_RISK: "ఆగండి — మోసం అవకాశం (డబ్బు/OTP ఇవ్వకండి)",
      VERIFY_INDEPENDENTLY: "ఆగండి — ముందుగా స్వతంత్రంగా ధృవీకరించండి",
      SAFE_LOOKING: "సురక్షితంగా కనిపిస్తోంది — మోస సూచనలు లేవు",
    },
    verdictAction: {
      HIGH_RISK:
        "UPI PIN నమోదు చేయకండి, OTP పంచుకోకండి. డబ్బు పోయినట్లయితే వెంటనే 1930 కు కాల్ చేయండి.",
      VERIFY_INDEPENDENTLY:
        "సందేశంలోని లింక్ లేదా నంబర్ వాడకండి. అధికారిక బ్యాంక్/UPI యాప్‌లో తనిఖీ చేయండి.",
      SAFE_LOOKING:
        "మోస సూచనలు కనిపించలేదు; అయినా అధికారిక బ్యాంక్ యాప్‌లో సరిచూసుకోండి.",
    },
    doRightNow: "ఇప్పుడే ఏం చేయాలి",
    call1930: "1930 కు కాల్ చేయండి",
    chakshuReport: "Chakshu ఫిర్యాదు",
    readAloud: "చదివి వినిపించు",
    stopVoice: "ఆపు",
    copyFamilyAlert: "అలర్ట్ కాపీ చేయండి",
    alertCopied: "కాపీ అయింది",
    exportTxt: ".txt డౌన్‌లోడ్",
    highFlags: "అధిక ప్రమాదం",
    medLowFlags: "మధ్యస్థ / తక్కువ",
    safeChecks: "సురక్షిత తనిఖీలు",
    webGrounding: "వెబ్ ధృవీకరణ",
    whyInspect: "ఎందుకు (క్లిక్ చేయండి):",
    whySafe: "ఎందుకు:",
    zeroIndicators: "0 మోస సూచనలు",
    transcriptHeading: "కాల్ ఆడియో ట్రాన్స్‌క్రిప్ట్ (Gemini)",
    highlightHeading: "సందేశంలోని అనుమానాస్పద పదాలు",
    clickToJump: "వివరణ కోసం హైలైట్ చేసిన పదాన్ని క్లిక్ చేయండి",
    matchedIndicatorsHeading: "గుర్తించిన ప్రమాద సూచనలు",
    filterAll: "అన్నీ",
    filterHigh: "అధికం",
    filterMedium: "మధ్యస్థం",
    filterLow: "తక్కువ",
    evidenceLabel: "ఆధారం:",
    checksPassedHeading: "పాస్ అయిన భద్రతా తనిఖీలు",
    invoiceAuditHeading: "ఇన్‌వాయిస్ & GSTIN తనిఖీ",
    gstinValid: "GSTIN సరైనది",
    gstinInvalid: "GSTIN చెల్లదు",
    noGstin: "GSTIN లేదు",
    mathChecked: "లెక్కలు సరిచూశారు",
    mathSkipped: "లెక్కలకు డేటా చాలదు",
    noInvoiceErrors: "GSTIN లేదా మొత్తాలలో తేడా లేదు.",
    groundingHeading: "Google Search ధృవీకరణ",
    groundingStatus: {
      corroborated: "ధృవీకరించబడింది",
      not_independently_confirmed: "ధృవీకరించబడలేదు",
      unavailable: "అందుబాటులో లేదు",
      not_requested: "కోరబడలేదు",
    },
    checklistHeading: "భద్రతా చెక్‌లిస్ట్",
    doneLabel: "పూర్తి",
    uncertaintiesHeading: "పరిమితులు",
    noUncertainties: "పెద్ద అస్పష్టతలు ఏవీ లేవు.",
    partialFallbackNotice: "Gemini AI తాత్కాలికంగా అందుబాటులో లేదు; నియమాల ఆధారిత ఫలితం.",
    reportHeading: "ఫిర్యాదు డ్రాఫ్ట్",
    reportSub: "1930 సైబర్ క్రైమ్ హెల్ప్‌లైన్ కోసం సిద్ధం చేసిన సారాంశం",
    copyDraft: "కాపీ చేయండి",
    copied: "కాపీ అయింది",
    traceHeading: "నిర్ణయ వివరాలు",
    copyTrace: "కాపీ చేయండి",
    copiedTrace: "కాపీ అయింది",
    thinkHeading: "AI ఆలోచనా మోడ్",
    thinkLiveBadge: "లైవ్",
    thinkShow: "చూపిస్తోంది",
    thinkExpand: "చూడటానికి క్లిక్ చేయండి",
    thinkHide: "దాచు",
    thinkCopy: "కాపీ",
    footerTagline:
      "KavachPay AI — ప్రాథమిక సహాయం మాత్రమే • OTP పంచుకోకండి, డబ్బు కోసం UPI PIN నమోదు చేయకండి",
    privacyModeLabel: "చరిత్ర సేవ్ చేయి",
    privacyModeOn: "ప్రైవేట్ మోడ్",
    shareAlert: "అలర్ట్ షేర్ చేయి",
    privacyUploadHint:
      "గోప్యత సూచన: అప్‌లోడ్ ముందు OTP, కార్డ్ నంబర్, ఆధార్ అంకెలను మసకబారండి.",
    autoSpeakWarning:
      "బహిరంగ ప్రదేశాలలో లేదా కాల్‌లో ఉన్నప్పుడు ఆటో-స్పీక్ వాడకండి.",
    recordingConsentNote:
      "కాల్ రికార్డింగ్‌లను తనిఖీకి మాత్రమే వాడండి; బహిరంగంగా షేర్ చేయకండి.",
    noLocalVoiceWarning:
      "మీ బ్రౌజర్‌లో ఈ భాషా వాయిస్ లేదు; వేరే స్వరంతో చదవవచ్చు.",
    defangLinksToggle: "లింకులను సురక్షితంగా (defang) మార్చు",
    clearDetails: "ఖాళీ చేయి",
    utrHint: "UPI UTR సంఖ్య సాధారణంగా 12 అంకెలు — సరిచూసుకోండి.",
    qrDetectedLabel: "QR కోడ్ గుర్తించబడింది (ఆఫ్‌లైన్)",
    officialDomainBadge: "అధికారిక",
    externalDomainBadge: "బాహ్య లింక్",
    subjectLabel: "విషయం:",
    clipboardBlockedMsg:
      "క్లిప్‌బోర్డ్ అనుమతి నిలిపివేయబడింది — దయచేసి క్రింది టెక్స్ట్‌ను మాన్యువల్‌గా కాపీ చేయండి.",
    removeLabel: "తొలగించు",
    contextChips: ["WhatsApp సందేశం", "SMS / KYC లింక్", "UPI QR అభ్యర్థన", "PDF బిల్"],
    vishingChips: [
      "పోలీస్ / CBI / TRAI కాల్",
      "బ్యాంక్ KYC / ఫ్రాడ్ విభాగం",
      "IVR '1 నొక్కండి' కాల్",
      "బంధువుల అత్యవసర కాల్",
    ],
    fileContextPlaceholder: "ఉదా.: WhatsApp లో వచ్చిన విద్యుత్ బిల్ నోటీసు",
    audioContextPlaceholder: "ఉదా.: తెలియని నంబర్ నుండి డిజిటల్ అరెస్ట్ కాల్",
  },
  bn: {
    subtitle: "UPI, ফিশিং ও ইনভয়েস জালিয়াতি সুরক্ষা কবচ",
    helplineButton: "1930 সাইবার হেল্পলাইন",
    safetyBanner:
      "কেবল প্রাথমিক যাচাই সহায়ক — টাকা পেতে কখনো OTP দেবেন না বা UPI PIN লিখবেন না।",
    statusOnline: "AI কবচ অনলাইন",
    statusFallback: "কেবল নিয়ম মোড",
    statusOffline: "ব্যাকএন্ড অফলাইন",
    statusChecking: "যাচাই চলছে",
    sampleHeading: "১-ক্লিক ভারতীয় প্রতারণা ও নিরাপদ উদাহরণ",
    sampleHint: "লোড করতে ক্লিক করুন — তারপর 'ঝুঁকি যাচাই করুন' চাপুন",
    sampleLabels: {
      "upi-pin-receive": { label: "UPI PIN / QR ফাঁদ", badge: "UPI জালিয়াতি" },
      "sbi-kyc-phishing": { label: "ভুয়া ব্যাংক KYC SMS", badge: "ফিশিং" },
      "digital-arrest-vishing": {
        label: "TRAI / CBI 'ডিজিটাল অ্যারেস্ট' কল",
        badge: "ভয়েস ফিশিং",
      },
      "doctored-invoice": { label: "ভুয়া ভেন্ডর ইনভয়েস", badge: "বিল জালিয়াতি" },
      "legit-bank-alert": { label: "আসল ব্যাংক অ্যালার্ট", badge: "নিরাপদ" },
    },
    tabText: "টেক্সট / লিঙ্ক / UPI",
    tabFile: "স্ক্রিনশট / PDF",
    tabVoice: "ভয়েস / কল শিল্ড",
    textLabel: "সন্দেহজনক SMS, WhatsApp, লিঙ্ক, UPI বা ইনভয়েস টেক্সট",
    textPlaceholder: "বার্তা বা লিঙ্ক এখানে পেস্ট করুন (অথবা বলে লিখুন)...",
    paste: "পেস্ট",
    clear: "মুছুন",
    speak: "বলুন",
    stopMic: "মাইক বন্ধ",
    preScan: "প্রাথমিক স্ক্যান:",
    ctrlEnterHint: "Ctrl+Enter চাপুন অথবা 'ঝুঁকি যাচাই করুন' ক্লিক করুন",
    fileDropTitle: "স্ক্রিনশট/PDF এখানে ছাড়ুন বা আপলোড করুন",
    fileDropSubtitle: "PNG, JPEG, WEBP বা PDF (সর্বোচ্চ 5 MB)",
    fileContextLabel: "অতিরিক্ত তথ্য (কোথায় পেয়েছেন?)",
    voiceBannerTitle: "ভয়েস ফিশিং (ভিশিং) ও কল শিল্ড",
    voiceBannerDesc:
      "কলার কী বলেছে তা বলুন, রেকর্ড করুন বা MP3/WAV/M4A কল রেকর্ডিং আপলোড করুন।",
    voiceModeDictate: "বলে লিখুন",
    voiceModeAudio: "অডিও রেকর্ড / আপলোড",
    startSpeaking: "বলা শুরু করুন",
    stopDictating: "থামুন",
    clearTranscript: "মুছুন",
    voicePlaceholder: "আপনার বলা কথা এখানে দেখা যাবে...",
    recordTitle: "১. লাইভ কল / ভয়েস রেকর্ড",
    recordDesc: "সর্বোচ্চ ৯০ সেকেন্ড রেকর্ড করুন।",
    startRecording: "রেকর্ডিং শুরু",
    uploadAudioTitle: "২. অথবা অডিও আপলোড",
    uploadAudioSubtitle: "MP3, WAV, M4A, WEBM, OGG (সর্বোচ্চ 5 MB)",
    audioContextLabel: "কলের প্রসঙ্গ",
    groundingToggle: "Google Search যাচাই",
    autoSpeakToggle: "ফলাফল পড়ে শোনান",
    analyzeRisk: "ঝুঁকি যাচাই করুন",
    analyzing: "যাচাই হচ্ছে...",
    cancel: "বাতিল",
    retry: "আবার চেষ্টা করুন",
    recentScans: "সাম্প্রতিক যাচাই:",
    stages: ["ইনপুট পড়া", "AI বিশ্লেষণ", "নিয়ম ও যাচাই"],
    watchLiveThinking: "AI ভাবনা দেখুন",
    hideThinking: "লুকান",
    verdictHeadline: {
      HIGH_RISK: "থামুন — সম্ভাব্য প্রতারণা (টাকা/OTP দেবেন না)",
      VERIFY_INDEPENDENTLY: "থামুন — আগে নিজে যাচাই করুন",
      SAFE_LOOKING: "নিরাপদ মনে হচ্ছে — জালিয়াতির লক্ষণ নেই",
    },
    verdictAction: {
      HIGH_RISK:
        "UPI PIN দেবেন না, OTP শেয়ার করবেন না। টাকা গেলে সাথে সাথে 1930-এ কল করুন।",
      VERIFY_INDEPENDENTLY:
        "বার্তার লিঙ্ক বা নম্বর ব্যবহার করবেন না। অফিসিয়াল ব্যাংক/UPI অ্যাপ খুলে যাচাই করুন।",
      SAFE_LOOKING:
        "কোনো জালিয়াতির লক্ষণ মেলেনি; তবুও অফিসিয়াল ব্যাংক অ্যাপে মিলিয়ে নিন।",
    },
    doRightNow: "এখনই কী করবেন",
    call1930: "1930 কল করুন",
    chakshuReport: "Chakshu রিপোর্ট",
    readAloud: "পড়ে শোনান",
    stopVoice: "থামান",
    copyFamilyAlert: "পরিবার অ্যালার্ট কপি",
    alertCopied: "কপি হয়েছে",
    exportTxt: ".txt ডাউনলোড",
    highFlags: "উচ্চ ঝুঁকি",
    medLowFlags: "মাঝারি / কম",
    safeChecks: "নিরাপদ যাচাই",
    webGrounding: "ওয়েব যাচাই",
    whyInspect: "কেন (বিস্তারিত দেখুন):",
    whySafe: "কেন:",
    zeroIndicators: "০ জালিয়াতির লক্ষণ",
    transcriptHeading: "কল অডিও ট্রান্সক্রিপ্ট (Gemini)",
    highlightHeading: "বার্তায় সন্দেহজনক অংশ",
    clickToJump: "ব্যাখ্যা দেখতে হাইলাইট করা অংশে ক্লিক করুন",
    matchedIndicatorsHeading: "শনাক্ত ঝুঁকির লক্ষণ",
    filterAll: "সব",
    filterHigh: "উচ্চ",
    filterMedium: "মাঝারি",
    filterLow: "কম",
    evidenceLabel: "প্রমাণ:",
    checksPassedHeading: "উত্তীর্ণ নিরাপত্তা যাচাই",
    invoiceAuditHeading: "ইনভয়েস ও GSTIN যাচাই",
    gstinValid: "GSTIN সঠিক",
    gstinInvalid: "GSTIN অবৈধ",
    noGstin: "GSTIN নেই",
    mathChecked: "হিসাব যাচাই হয়েছে",
    mathSkipped: "তথ্য অপর্যাপ্ত",
    noInvoiceErrors: "GSTIN বা হিসাবে কোনো অমিল পাওয়া যায়নি।",
    groundingHeading: "Google Search যাচাই",
    groundingStatus: {
      corroborated: "নিশ্চিত হয়েছে",
      not_independently_confirmed: "নিশ্চিত হয়নি",
      unavailable: "অনুপলব্ধ",
      not_requested: "চাওয়া হয়নি",
    },
    checklistHeading: "নিরাপত্তা চেকলিস্ট",
    doneLabel: "সম্পন্ন",
    uncertaintiesHeading: "সীমাবদ্ধতা",
    noUncertainties: "বড় কোনো অস্পষ্টতা নেই।",
    partialFallbackNotice: "Gemini AI সাময়িকভাবে অনুপলব্ধ; নিরাপত্তা নিয়মের ফলাফল দেখানো হচ্ছে।",
    reportHeading: "অভিযোগ খসড়া",
    reportSub: "1930 সাইবার ক্রাইম হেল্পলাইনের জন্য প্রস্তুত সারাংশ",
    copyDraft: "কপি করুন",
    copied: "কপি হয়েছে",
    traceHeading: "সিদ্ধান্ত বিবরণ",
    copyTrace: "কপি করুন",
    copiedTrace: "কপি হয়েছে",
    thinkHeading: "AI থিঙ্ক মোড",
    thinkLiveBadge: "লাইভ",
    thinkShow: "দেখাচ্ছে",
    thinkExpand: "দেখতে ক্লিক করুন",
    thinkHide: "লুকান",
    thinkCopy: "কপি",
    footerTagline:
      "KavachPay AI — কেবল প্রাথমিক যাচাই সহায়ক • OTP দেবেন না এবং টাকা পেতে UPI PIN দেবেন না",
    privacyModeLabel: "ইতিহাস সংরক্ষণ",
    privacyModeOn: "প্রাইভেট মোড",
    shareAlert: "অ্যালার্ট শেয়ার করুন",
    privacyUploadHint:
      "গোপনীয়তা পরামর্শ: আপলোডের আগে OTP, কার্ড নম্বর বা আধার সংখ্যা ঝাপসা করে দিন।",
    autoSpeakWarning:
      "জনসমক্ষে বা সন্দেহজনক কলের সময় অটো-স্পিক ব্যবহার করবেন না।",
    recordingConsentNote:
      "কল রেকর্ডিং কেবল যাচাইয়ের জন্য রাখুন; প্রকাশ্যে শেয়ার করবেন না।",
    noLocalVoiceWarning:
      "আপনার ব্রাউজারে এই ভাষার ভয়েস নাও থাকতে পারে; অন্য ভয়েসে পড়া হতে পারে।",
    defangLinksToggle: "লিঙ্ক নিরাপদ (defang) করুন",
    clearDetails: "মুছে ফেলুন",
    utrHint: "UPI UTR নম্বর সাধারণত ১২ অঙ্কের হয় — জমা দেওয়ার আগে মিলিয়ে নিন।",
    qrDetectedLabel: "QR কোড শনাক্ত হয়েছে (অফলাইন)",
    officialDomainBadge: "অফিসিয়াল",
    externalDomainBadge: "বাহ্যিক লিঙ্ক",
    subjectLabel: "বিষয়:",
    clipboardBlockedMsg:
      "ক্লিপবোর্ড ব্লক করা হয়েছে — দয়া করে নিচের টেক্সট নিজে কপি করুন।",
    removeLabel: "সরান",
    contextChips: ["WhatsApp বার্তা", "SMS / KYC লিঙ্ক", "UPI QR অনুরোধ", "PDF ইনভয়েস"],
    vishingChips: [
      "পুলিশ / CBI / TRAI কল",
      "ব্যাংক KYC / ফ্রড বিভাগ",
      "IVR '1 চাপুন' কল",
      "আত্মীয়ের জরুরি কল",
    ],
    fileContextPlaceholder: "যেমন: WhatsApp-এ পাওয়া বিদ্যুৎ সংযোগ বিচ্ছিন্নের বার্তা",
    audioContextPlaceholder: "যেমন: অজানা নম্বর থেকে ডিজিটাল অ্যারেস্ট কল",
  },
};

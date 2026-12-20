import type { AppLanguage } from "../i18n";
import type { AssistantAction } from "../types";

export interface AssistantLocalePack {
  launcherLabel: string;
  title: string;
  subtitle: string;
  beforePill: string;
  afterPill: string;
  speakReplyLabel: string;
  privacyLine: string;
  speakBtn: string;
  sendBtn: string;
  listenBtn: string;
  stopBtn: string;
  aiVoiceBtn: string;
  loadingVoice: string;
  offlineBadge: string;
  copyDraftBtn: string;
  copiedLabel: string;
  draftHeading: string;
  thinkingMsg: string;
  placeholderVoice: string;
  placeholderText: string;
  welcomeText: string;
  welcomeQuick: [string, string, string];
  beforePrompt: string;
  afterPrompt: string;
  offlineBefore: string;
  offlineAfter: string;
  actions: AssistantAction[];
}

export const ASSISTANT_QUICK_LANGS: Array<{
  code: AppLanguage;
  label: string;
  bcp47: string;
}> = [
  { code: "en", label: "English", bcp47: "en-IN" },
  { code: "hi", label: "हिन्दी", bcp47: "hi-IN" },
  { code: "mr", label: "मराठी", bcp47: "mr-IN" },
  { code: "ta", label: "தமிழ்", bcp47: "ta-IN" },
  { code: "te", label: "తెలుగు", bcp47: "te-IN" },
  { code: "pa", label: "ਪੰਜਾਬੀ", bcp47: "pa-IN" },
];

const PACKS: Record<string, AssistantLocalePack> = {
  en: {
    launcherLabel: "Ask Sahayak",
    title: "KavachPay Sahayak",
    subtitle: "Voice guide — before or after fraud",
    beforePill: "Before Paying",
    afterPill: "Already Scammed",
    speakReplyLabel: "Speak reply",
    privacyLine: "Never share OTP, UPI PIN, CVV, or password here.",
    speakBtn: "Speak",
    sendBtn: "Send",
    listenBtn: "Listen",
    stopBtn: "Stop",
    aiVoiceBtn: "AI Voice",
    loadingVoice: "Loading…",
    offlineBadge: "Offline safe guide",
    copyDraftBtn: "Copy Draft",
    copiedLabel: "Copied",
    draftHeading: "Ready Complaint Draft",
    thinkingMsg: "Preparing simple steps…",
    placeholderVoice: "Tap Speak or type what happened…",
    placeholderText: "Type what happened…",
    welcomeText:
      "Namaste! I am KavachPay Sahayak — your voice-guided safety helper.\n" +
      "Tap the microphone to speak or choose a quick option below:\n" +
      "1. Before paying: check if a call, link, or QR looks safe.\n" +
      "2. After fraud: step-by-step help to call 1930 and file your complaint.",
    welcomeQuick: [
      "I already sent money",
      "Threatening Digital Arrest call",
      "Help me file on cybercrime.gov.in",
    ],
    beforePrompt: "Before I pay or share anything, tell me what to check so I stay safe.",
    afterPrompt: "I already sent money or got scammed. Tell me the exact steps to freeze and file a complaint.",
    offlineBefore:
      "Offline emergency checklist (before paying):\n" +
      "1. Never enter a UPI PIN or scan a QR code to receive money or a refund.\n" +
      "2. Real Police, CBI, TRAI, or banks never ask for OTPs or threaten Digital Arrest on a call.\n" +
      "3. Hang up and check directly inside your official bank or UPI app.",
    offlineAfter:
      "Connection unavailable — follow these urgent official steps right now:\n" +
      "1. Hang up and disconnect from the caller. Remove AnyDesk/TeamViewer if installed.\n" +
      "2. Call 1930 immediately (first 1–2 hours give the best chance to freeze stolen money).\n" +
      "3. Call your bank's official 24×7 fraud helpline and file on cybercrime.gov.in.",
    actions: [
      { id: "call_1930", label: "Call 1930 (24×7 Helpline)", href: "tel:1930", kind: "tel" },
      { id: "cybercrime_portal", label: "Open cybercrime.gov.in", href: "https://cybercrime.gov.in", kind: "url" },
      { id: "bank_helplines", label: "Bank Fraud Helplines", href: "#recovery-guide", kind: "internal" },
    ],
  },
  hinglish: {
    launcherLabel: "Sahayak se Poochhein",
    title: "KavachPay Sahayak",
    subtitle: "Bolkar madad lein — fraud se pehle ya baad",
    beforePill: "Paise Bhejne se Pehle",
    afterPill: "Paise Kat Gaye",
    speakReplyLabel: "Jawaab sunao",
    privacyLine: "Kabhi bhi OTP, UPI PIN, CVV ya password yahan mat likhein.",
    speakBtn: "Bolein",
    sendBtn: "Bhejein",
    listenBtn: "Sunein",
    stopBtn: "Rokein",
    aiVoiceBtn: "AI Awaaz",
    loadingVoice: "Load ho raha…",
    offlineBadge: "Offline safe guide",
    copyDraftBtn: "Draft Copy",
    copiedLabel: "Copy hua",
    draftHeading: "Complaint Draft Taiyar Hai",
    thinkingMsg: "Aasan steps bana raha hoon…",
    placeholderVoice: "Bolein button dabayein ya likhein kya hua…",
    placeholderText: "Likhein kya hua…",
    welcomeText:
      "Namaste! Main KavachPay Sahayak hoon.\n" +
      "Aap mic dabakar bol sakte hain ya niche button tap karein:\n" +
      "1. Paise bhejne se pehle check karein.\n" +
      "2. Paise kat gaye hon to 1930 aur cybercrime.gov.in complaint mein help lein.",
    welcomeQuick: [
      "Maine paise bhej diye",
      "Digital Arrest call aayi hai",
      "Complaint draft likho",
    ],
    beforePrompt: "Paise bhejne se pehle mujhe batayein kya check karna chahiye taaki safe rahoon.",
    afterPrompt: "Maine paise bhej diye ya scam ho gaya. Paisa freeze karne aur complaint file karne ke exact steps batayein.",
    offlineBefore:
      "Offline safety check (paise bhejne se pehle):\n" +
      "1. Paise receive karne ke liye kabhi UPI PIN ya QR scan nahi lagta.\n" +
      "2. Asli Police, CBI ya bank kabhi OTP ya Digital Arrest nahi bolte.\n" +
      "3. Phone kaat dein aur apne official bank app mein check karein.",
    offlineAfter:
      "Internet/server band hai — abhi turant ye steps karein:\n" +
      "1. Caller ka phone kaat dein. AnyDesk/TeamViewer hata dein.\n" +
      "2. Turant 1930 par call karein (pehle 1-2 ghante mein paisa freeze ho sakta hai).\n" +
      "3. Apne bank helpline par block karwayein aur cybercrime.gov.in par complaint karein.",
    actions: [
      { id: "call_1930", label: "1930 par Call karein (24×7)", href: "tel:1930", kind: "tel" },
      { id: "cybercrime_portal", label: "cybercrime.gov.in kholein", href: "https://cybercrime.gov.in", kind: "url" },
      { id: "bank_helplines", label: "Bank Fraud Helplines", href: "#recovery-guide", kind: "internal" },
    ],
  },
  hi: {
    launcherLabel: "सहायक से पूछें",
    title: "KavachPay सहायक",
    subtitle: "आवाज़ से मदद — धोखाधड़ी से पहले या बाद में",
    beforePill: "पैसे भेजने से पहले",
    afterPill: "पैसे कट चुके हैं",
    speakReplyLabel: "जवाब सुनाएं",
    privacyLine: "यहाँ कभी भी OTP, UPI PIN, CVV या पासवर्ड न बताएं।",
    speakBtn: "बोलें",
    sendBtn: "भेजें",
    listenBtn: "सुनें",
    stopBtn: "रोकें",
    aiVoiceBtn: "AI आवाज़",
    loadingVoice: "लोड हो रहा…",
    offlineBadge: "ऑफ़लाइन सुरक्षित गाइड",
    copyDraftBtn: "कॉपी करें",
    copiedLabel: "कॉपी हुआ",
    draftHeading: "शिकायत का ड्राफ्ट तैयार है",
    thinkingMsg: "आसान कदम तैयार हो रहे हैं…",
    placeholderVoice: "बोलें बटन दबाएं या लिखें क्या हुआ…",
    placeholderText: "लिखें क्या हुआ…",
    welcomeText:
      "नमस्ते! मैं KavachPay सहायक हूँ।\n" +
      "आप माइक दबाकर बोल सकते हैं या नीचे बटन चुन सकते हैं:\n" +
      "1. पैसे भेजने से पहले जांच करें।\n" +
      "2. पैसे कट गए हों तो 1930 और cybercrime.gov.in की शिकायत में मदद लें।",
    welcomeQuick: [
      "पैसे कट चुके हैं",
      "डिजिटल अरेस्ट की धमकी कॉल",
      "शिकायत लिखने में मदद करो",
    ],
    beforePrompt: "पैसे भेजने से पहले मुझे बताएं कि क्या जांचना चाहिए ताकि मैं सुरक्षित रहूँ।",
    afterPrompt: "मेरे पैसे कट चुके हैं या धोखा हो गया है। पैसे फ्रीज़ करने और शिकायत दर्ज करने के पूरे कदम बताएं।",
    offlineBefore:
      "ऑफ़लाइन सुरक्षा जांच (पैसे भेजने से पहले):\n" +
      "1. पैसे लेने के लिए कभी UPI PIN या QR स्कैन नहीं लगता।\n" +
      "2. असली पुलिस, CBI या बैंक कभी OTP या डिजिटल अरेस्ट की धमकी नहीं देते।\n" +
      "3. फोन काट दें और सीधे अपने बैंक के ऑफिशियल ऐप में जांचें।",
    offlineAfter:
      "कनेक्शन उपलब्ध नहीं — तुरंत ये कदम उठाएं:\n" +
      "1. फोन काट दें। AnyDesk/TeamViewer डाली है तो इंटरनेट बंद करके हटा दें।\n" +
      "2. तुरंत 1930 पर कॉल करें (पहले 1–2 घंटे सबसे ज़रूरी हैं)।\n" +
      "3. बैंक हेल्पलाइन से UPI/कार्ड ब्लॉक करवाएं और cybercrime.gov.in पर शिकायत दर्ज करें।",
    actions: [
      { id: "call_1930", label: "1930 पर कॉल करें (24×7)", href: "tel:1930", kind: "tel" },
      { id: "cybercrime_portal", label: "cybercrime.gov.in खोलें", href: "https://cybercrime.gov.in", kind: "url" },
      { id: "bank_helplines", label: "बैंक फ्रॉड हेल्पलाइन", href: "#recovery-guide", kind: "internal" },
    ],
  },
  mr: {
    launcherLabel: "सहाय्यकाला विचारा",
    title: "KavachPay सहाय्यक",
    subtitle: "आवाजाद्वारे मदत — फसवणुकीपूर्वी किंवा नंतर",
    beforePill: "पैसे पाठवण्यापूर्वी",
    afterPill: "पैसे कापले गेले",
    speakReplyLabel: "उत्तर ऐकवा",
    privacyLine: "येथे कधीही OTP, UPI PIN, CVV किंवा पासवर्ड सांगू नका.",
    speakBtn: "बोला",
    sendBtn: "पाठवा",
    listenBtn: "ऐका",
    stopBtn: "थांबवा",
    aiVoiceBtn: "AI आवाज",
    loadingVoice: "लोड होत आहे…",
    offlineBadge: "ऑफलाइन सुरक्षित मार्गदर्शक",
    copyDraftBtn: "कॉपी करा",
    copiedLabel: "कॉपी झाले",
    draftHeading: "तक्रार मसुदा तयार आहे",
    thinkingMsg: "सोपी पावले तयार होत आहेत…",
    placeholderVoice: "बोला बटण दाबा किंवा काय झाले ते लिहा…",
    placeholderText: "काय झाले ते लिहा…",
    welcomeText:
      "नमस्कार! मी KavachPay सहाय्यक आहे — सोप्या मराठीत तुमची मदत करेन.\n" +
      "माईक दाबून बोला किंवा खालील पर्याय निवडा:\n" +
      "1. पैसे पाठवण्यापूर्वी कॉल किंवा मेसेज सुरक्षित आहे का ते तपासा.\n" +
      "2. फसवणूक झाली असल्यास 1930 आणि cybercrime.gov.in वर तक्रार करण्यास मदत घ्या.",
    welcomeQuick: [
      "मी पैसे पाठवले आहेत",
      "डिजिटल अरेस्ट धमकीचा कॉल",
      "तक्रार कशी करावी?",
    ],
    beforePrompt: "पैसे पाठवण्यापूर्वी सुरक्षित राहण्यासाठी मी काय तपासावे ते सांगा.",
    afterPrompt: "माझे पैसे कापले गेले किंवा फसवणूक झाली आहे. पैसे फ्रीझ करून तक्रार नोंदवण्याची पावले सांगा.",
    offlineBefore:
      "ऑफलाइन सुरक्षा तपासणी (पैसे पाठवण्यापूर्वी):\n" +
      "1. पैसे मिळवण्यासाठी कधीही UPI PIN किंवा QR स्कॅन करावा लागत नाही.\n" +
      "2. खरे पोलीस, CBI किंवा बँक कधीही डिजिटल अरेस्टची धमकी किंवा OTP मागत नाहीत.\n" +
      "3. फोन कट करा आणि थेट तुमच्या अधिकृत बँक अ‍ॅपमध्ये तपासा.",
    offlineAfter:
      "कनेक्शन उपलब्ध नाही — आत्ताच ही तातडीची पावले उचला:\n" +
      "1. फोन कट करा. AnyDesk/TeamViewer असल्यास इंटरनेट बंद करून काढून टाका.\n" +
      "2. ताबडतोब 1930 वर कॉल करा (पहिले 1-2 तास खूप महत्त्वाचे आहेत).\n" +
      "3. बँकेच्या हेल्पलाइनवरून UPI/कार्ड बंद करा आणि cybercrime.gov.in वर तक्रार नोंदवा.",
    actions: [
      { id: "call_1930", label: "1930 वर कॉल करा (24×7)", href: "tel:1930", kind: "tel" },
      { id: "cybercrime_portal", label: "cybercrime.gov.in उघडा", href: "https://cybercrime.gov.in", kind: "url" },
      { id: "bank_helplines", label: "बँक फसवणूक हेल्पलाइन", href: "#recovery-guide", kind: "internal" },
    ],
  },
  ta: {
    launcherLabel: "உதவியாளரிடம் கேள்",
    title: "KavachPay உதவியாளர்",
    subtitle: "குரல் வழிகாட்டி — மோசடிக்கு முன் அல்லது பின்",
    beforePill: "பணம் அனுப்பும் முன்",
    afterPill: "பணம் போய்விட்டது",
    speakReplyLabel: "பதிலைக் கேட்க",
    privacyLine: "OTP, UPI PIN, CVV அல்லது கடவுச்சொல்லை ஒருபோதும் இங்கு பகிர வேண்டாம்.",
    speakBtn: "பேசு",
    sendBtn: "அனுப்பு",
    listenBtn: "கேள்",
    stopBtn: "நிறுத்து",
    aiVoiceBtn: "AI குரல்",
    loadingVoice: "ஏற்றுகிறது…",
    offlineBadge: "ஆஃப்லைன் பாதுகாப்பு வழிகாட்டி",
    copyDraftBtn: "நகலெடு",
    copiedLabel: "நகலெடுக்கப்பட்டது",
    draftHeading: "புகார் வரைவு தயார்",
    thinkingMsg: "எளிய படிகளைத் தயாரிக்கிறது…",
    placeholderVoice: "பேசு பட்டனை அழுத்துங்கள் அல்லது எழுதுங்கள்…",
    placeholderText: "என்ன நடந்தது என்று எழுதுங்கள்…",
    welcomeText:
      "வணக்கம்! நான் KavachPay உதவியாளர் — எளிய தமிழில் வழிகாட்டுவேன்.\n" +
      "மைக் பட்டனை அழுத்திப் பேசுங்கள் அல்லது கீழே தேர்வு செய்யுங்கள்:\n" +
      "1. பணம் அனுப்பும் முன்: அழைப்பு அல்லது மெசேஜ் பாதுகாப்பானதா எனச் சரிபார்க்கவும்.\n" +
      "2. மோசடி நடந்த பின்: 1930 அழைத்து cybercrime.gov.in புகார் பதிவு செய்ய உதவி பெறுங்கள்.",
    welcomeQuick: [
      "நான் பணம் அனுப்பிவிட்டேன்",
      "Digital Arrest மிரட்டல் அழைப்பு",
      "புகார் எழுத உதவி செய்",
    ],
    beforePrompt: "பணம் அனுப்பும் முன் பாதுகாப்பாக இருக்க நான் என்ன சரிபார்க்க வேண்டும்?",
    afterPrompt: "நான் பணம் அனுப்பிவிட்டேன் அல்லது மோசடி நடந்துவிட்டது. பணத்தை முடக்கி புகார் அளிக்கும் படிகளைச் சொல்லுங்கள்.",
    offlineBefore:
      "ஆஃப்லைன் பாதுகாப்பு சரிபார்ப்பு (பணம் அனுப்பும் முன்):\n" +
      "1. பணம் பெற ஒருபோதும் UPI PIN போடவோ QR ஸ்கேன் செய்யவோ தேவையில்லை.\n" +
      "2. உண்மையான போலீஸ், CBI அல்லது வங்கி ஒருபோதும் OTP அல்லது Digital Arrest என மிரட்டாது.\n" +
      "3. அழைப்பை துண்டித்துவிட்டு உங்கள் அதிகாரப்பூர்வ வங்கி ஆப்பில் நேரடியாகச் சரிபார்க்கவும்.",
    offlineAfter:
      "இணைப்பு இல்லை — உடனே இந்த அவசர படிகளைச் செய்யுங்கள்:\n" +
      "1. அழைப்பை துண்டிக்கவும். AnyDesk/TeamViewer இருந்தால் இணையத்தை அணைத்து நீக்கவும்.\n" +
      "2. உடனே 1930 அழைக்கவும் (முதல் 1–2 மணி நேரமே மிக முக்கியம்).\n" +
      "3. வங்கி உதவி எண்ணில் UPI/கார்டை முடக்கி cybercrime.gov.in-இல் புகார் பதிவு செய்யவும்.",
    actions: [
      { id: "call_1930", label: "1930 அழைக்கவும் (24×7)", href: "tel:1930", kind: "tel" },
      { id: "cybercrime_portal", label: "cybercrime.gov.in திறக்கவும்", href: "https://cybercrime.gov.in", kind: "url" },
      { id: "bank_helplines", label: "வங்கி மோசடி உதவி எண்கள்", href: "#recovery-guide", kind: "internal" },
    ],
  },
  te: {
    launcherLabel: "సహాయక్‌ను అడగండి",
    title: "KavachPay సహాయక్",
    subtitle: "వాయిస్ గైడ్ — మోసానికి ముందు లేదా తర్వాత",
    beforePill: "డబ్బు పంపే ముందు",
    afterPill: "డబ్బు కట్ అయింది",
    speakReplyLabel: "సమాధానం వినిపించు",
    privacyLine: "OTP, UPI PIN, CVV లేదా పాస్‌వర్డ్ ఎప్పుడూ ఇక్కడ పంచుకోకండి.",
    speakBtn: "మాట్లాడు",
    sendBtn: "పంపు",
    listenBtn: "విను",
    stopBtn: "ఆపు",
    aiVoiceBtn: "AI వాయిస్",
    loadingVoice: "లోడ్ అవుతోంది…",
    offlineBadge: "ఆఫ్‌లైన్ భద్రతా గైడ్",
    copyDraftBtn: "కాపీ చేయండి",
    copiedLabel: "కాపీ అయింది",
    draftHeading: "ఫిర్యాదు డ్రాఫ్ట్ సిద్ధం",
    thinkingMsg: "సులభమైన స్టెప్స్ సిద్ధమవుతున్నాయి…",
    placeholderVoice: "మాట్లాడు బటన్ నొక్కండి లేదా టైప్ చేయండి…",
    placeholderText: "ఏమి జరిగిందో టైప్ చేయండి…",
    welcomeText:
      "నమస్కారం! నేను KavachPay సహాయక్ — మీకు సులభమైన తెలుగులో సహాయం చేస్తాను.\n" +
      "మైక్ నొక్కి మాట్లాడండి లేదా కింద ఆప్షన్ ఎంచుకోండి:\n" +
      "1. డబ్బు పంపే ముందు: కాల్ లేదా మెసేజ్ సురక్షితమా అని తనిఖీ చేయండి.\n" +
      "2. మోసం జరిగిన తర్వాత: 1930 కు కాల్ చేసి cybercrime.gov.in లో ఫిర్యాదు చేయండి.",
    welcomeQuick: [
      "నేను డబ్బు పంపేశాను",
      "Digital Arrest బెదిరింపు కాల్",
      "ఫిర్యాదు రాయడంలో సహాయం చేయండి",
    ],
    beforePrompt: "డబ్బు పంపే ముందు సురక్షితంగా ఉండటానికి నేను ఏమి చెక్ చేయాలి?",
    afterPrompt: "నా డబ్బు కట్ అయింది లేదా మోసం జరిగింది. డబ్బును ఫ్రీజ్ చేసి ఫిర్యాదు చేసే స్టెప్స్ చెప్పండి.",
    offlineBefore:
      "ఆఫ్‌లైన్ భద్రతా తనిఖీ (డబ్బు పంపే ముందు):\n" +
      "1. డబ్బు పొందడానికి ఎప్పుడూ UPI PIN లేదా QR స్కాన్ అవసరం లేదు.\n" +
      "2. నిజమైన పోలీసులు, CBI లేదా బ్యాంక్ ఎప్పుడూ OTP లేదా Digital Arrest అని అడగరు.\n" +
      "3. కాల్ కట్ చేసి మీ అధికారిక బ్యాంక్ యాప్‌లో నేరుగా చెక్ చేయండి.",
    offlineAfter:
      "కనెక్షన్ లేదు — వెంటనే ఈ ముఖ్యమైన స్టెప్స్ చేయండి:\n" +
      "1. కాల్ కట్ చేయండి. AnyDesk/TeamViewer ఉంటే ఇంటర్నెట్ ఆఫ్ చేసి తీసివేయండి.\n" +
      "2. వెంటనే 1930 కు కాల్ చేయండి (మొదటి 1–2 గంటలు చాలా ముఖ్యం).\n" +
      "3. మీ బ్యాంక్ హెల్ప్‌లైన్‌కు కాల్ చేసి కార్డు/UPI బ్లాక్ చేసి cybercrime.gov.in లో ఫిర్యాదు చేయండి.",
    actions: [
      { id: "call_1930", label: "1930 కు కాల్ చేయండి (24×7)", href: "tel:1930", kind: "tel" },
      { id: "cybercrime_portal", label: "cybercrime.gov.in తెరవండి", href: "https://cybercrime.gov.in", kind: "url" },
      { id: "bank_helplines", label: "బ్యాంక్ మోసం హెల్ప్‌లైన్‌లు", href: "#recovery-guide", kind: "internal" },
    ],
  },
  pa: {
    launcherLabel: "ਸਹਾਇਕ ਨੂੰ ਪੁੱਛੋ",
    title: "KavachPay ਸਹਾਇਕ",
    subtitle: "ਆਵਾਜ਼ ਗਾਈਡ — ਠੱਗੀ ਤੋਂ ਪਹਿਲਾਂ ਜਾਂ ਬਾਅਦ",
    beforePill: "ਪੈਸੇ ਭੇਜਣ ਤੋਂ ਪਹਿਲਾਂ",
    afterPill: "ਪੈਸੇ ਕੱਟ ਚੁੱਕੇ ਹਨ",
    speakReplyLabel: "ਜਵਾਬ ਸੁਣਾਓ",
    privacyLine: "ਇੱਥੇ ਕਦੇ ਵੀ OTP, UPI PIN, CVV ਜਾਂ ਪਾਸਵਰਡ ਸਾਂਝਾ ਨਾ ਕਰੋ।",
    speakBtn: "ਬੋਲੋ",
    sendBtn: "ਭੇਜੋ",
    listenBtn: "ਸੁਣੋ",
    stopBtn: "ਰੋਕੋ",
    aiVoiceBtn: "AI ਆਵਾਜ਼",
    loadingVoice: "ਲੋਡ ਹੋ ਰਿਹਾ…",
    offlineBadge: "ਆਫ਼ਲਾਈਨ ਸੁਰੱਖਿਅਤ ਗਾਈਡ",
    copyDraftBtn: "ਕਾਪੀ ਕਰੋ",
    copiedLabel: "ਕਾਪੀ ਹੋਇਆ",
    draftHeading: "ਸ਼ਿਕਾਇਤ ਦਾ ਡਰਾਫਟ ਤਿਆਰ ਹੈ",
    thinkingMsg: "ਆਸਾਨ ਕਦਮ ਤਿਆਰ ਹੋ ਰਹੇ ਹਨ…",
    placeholderVoice: "ਬੋਲੋ ਬਟਨ ਦਬਾਓ ਜਾਂ ਲਿਖੋ ਕੀ ਹੋਇਆ…",
    placeholderText: "ਲਿਖੋ ਕੀ ਹੋਇਆ…",
    welcomeText:
      "ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ KavachPay ਸਹਾਇਕ ਹਾਂ — ਆਸਾਨ ਪੰਜਾਬੀ ਵਿੱਚ ਤੁਹਾਡੀ ਮਦਦ ਕਰਾਂਗਾ।\n" +
      "ਮਾਈਕ ਦਬਾ ਕੇ ਬੋਲੋ ਜਾਂ ਹੇਠਾਂ ਬਟਨ ਚੁਣੋ:\n" +
      "1. ਪੈਸੇ ਭੇਜਣ ਤੋਂ ਪਹਿਲਾਂ: ਕਾਲ ਜਾਂ ਮੈਸੇਜ ਸੁਰੱਖਿਅਤ ਹੈ ਜਾਂ ਨਹੀਂ ਜਾਂਚੋ।\n" +
      "2. ਠੱਗੀ ਤੋਂ ਬਾਅਦ: 1930 'ਤੇ ਕਾਲ ਕਰੋ ਅਤੇ cybercrime.gov.in 'ਤੇ ਸ਼ਿਕਾਇਤ ਦਰਜ ਕਰੋ।",
    welcomeQuick: [
      "ਮੈਂ ਪੈਸੇ ਭੇਜ ਦਿੱਤੇ ਹਨ",
      "Digital Arrest ਧਮਕੀ ਕਾਲ",
      "ਸ਼ਿਕਾਇਤ ਲਿਖਣ ਵਿੱਚ ਮਦਦ ਕਰੋ",
    ],
    beforePrompt: "ਪੈਸੇ ਭੇਜਣ ਤੋਂ ਪਹਿਲਾਂ ਸੁਰੱਖਿਅਤ ਰਹਿਣ ਲਈ ਮੈਨੂੰ ਕੀ ਜਾਂਚਣਾ ਚਾਹੀਦਾ ਹੈ?",
    afterPrompt: "ਮੇਰੇ ਪੈਸੇ ਕੱਟ ਚੁੱਕੇ ਹਨ ਜਾਂ ਠੱਗੀ ਹੋ ਗਈ ਹੈ। ਪੈਸੇ ਫ੍ਰੀਜ਼ ਕਰਨ ਅਤੇ ਸ਼ਿਕਾਇਤ ਦਰਜ ਕਰਨ ਦੇ ਕਦਮ ਦੱਸੋ।",
    offlineBefore:
      "ਆਫ਼ਲਾਈਨ ਸੁਰੱਖਿਆ ਜਾਂਚ (ਪੈਸੇ ਭੇਜਣ ਤੋਂ ਪਹਿਲਾਂ):\n" +
      "1. ਪੈਸੇ ਲੈਣ ਲਈ ਕਦੇ ਵੀ UPI PIN ਜਾਂ QR ਸਕੈਨ ਦੀ ਲੋੜ ਨਹੀਂ ਹੁੰਦੀ।\n" +
      "2. ਅਸਲੀ ਪੁਲਿਸ, CBI ਜਾਂ ਬੈਂਕ ਕਦੇ ਵੀ OTP ਜਾਂ Digital Arrest ਨਹੀਂ ਕਹਿੰਦੇ।\n" +
      "3. ਕਾਲ ਕੱਟ ਕੇ ਸਿੱਧਾ ਆਪਣੇ ਅਧਿਕਾਰਤ ਬੈਂਕ ਐਪ ਵਿੱਚ ਜਾਂਚ ਕਰੋ।",
    offlineAfter:
      "ਕਨੈਕਸ਼ਨ ਨਹੀਂ ਹੈ — ਹੁਣੇ ਇਹ ਜ਼ਰੂਰੀ ਕਦਮ ਚੁੱਕੋ:\n" +
      "1. ਕਾਲ ਕੱਟ ਦਿਓ। AnyDesk/TeamViewer ਇੰਸਟਾਲ ਹੈ ਤਾਂ ਇੰਟਰਨੈੱਟ ਬੰਦ ਕਰਕੇ ਹਟਾ ਦਿਓ।\n" +
      "2. ਤੁਰੰਤ 1930 'ਤੇ ਕਾਲ ਕਰੋ (ਪਹਿਲੇ 1–2 ਘੰਟੇ ਬਹੁਤ ਜ਼ਰੂਰੀ ਹਨ)।\n" +
      "3. ਬੈਂਕ ਹੈਲਪਲਾਈਨ ਤੋਂ UPI/ਕਾਰਡ ਬਲਾਕ ਕਰਵਾਓ ਅਤੇ cybercrime.gov.in 'ਤੇ ਸ਼ਿਕਾਇਤ ਕਰੋ।",
    actions: [
      { id: "call_1930", label: "1930 'ਤੇ ਕਾਲ ਕਰੋ (24×7)", href: "tel:1930", kind: "tel" },
      { id: "cybercrime_portal", label: "cybercrime.gov.in ਖੋਲ੍ਹੋ", href: "https://cybercrime.gov.in", kind: "url" },
      { id: "bank_helplines", label: "ਬੈਂਕ ਠੱਗੀ ਹੈਲਪਲਾਈਨ", href: "#recovery-guide", kind: "internal" },
    ],
  },
};

export function getAssistantCopy(language: AppLanguage): AssistantLocalePack {
  return PACKS[language] ?? PACKS.en;
}

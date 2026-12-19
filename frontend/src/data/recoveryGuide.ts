import type { AppLanguage } from "../i18n";

export interface RecoveryPortal {
  name: string;
  badge: string;
  purpose: string;
  href: string;
  external: boolean;
}

export interface RecoveryCopy {
  triggerLabel: string;
  modalTitle: string;
  modalSubtitle: string;
  closeLabel: string;
  goldenHourTitle: string;
  goldenHourSteps: string[];
  portalsTitle: string;
  portals: RecoveryPortal[];
  rbiTitle: string;
  rbiPoints: string[];
  checklistTitle: string;
  checklistReady: string;
  checklistItems: string[];
  warningTitle: string;
  warningBody: string;
  builderToggle: string;
  utrLabel: string;
  amountLabel: string;
  dateLabel: string;
  bankLabel: string;
  privacyNote: string;
  npciLinkLabel: string;
  rbiLinkLabel: string;
  openFullGuide: string;
  draftSectionHeader: string;
  callNow1930: string;
  bankHelplinesTitle: string;
  bankHelplinesNote: string;
  fraudLineLabel: string;
  generalLineLabel: string;
  draftFieldLabels: {
    utr: string;
    amount: string;
    date: string;
    bank: string;
  };
}

const SHARED_PORTALS_EN: RecoveryPortal[] = [
  {
    name: "1930 National Helpline",
    badge: "24×7 Toll-Free",
    purpose: "Fastest way to trigger a CFCFRMS inter-bank lien/freeze on the scammer's account.",
    href: "tel:1930",
    external: false,
  },
  {
    name: "cybercrime.gov.in",
    badge: "Formal Complaint",
    purpose: "File under Report Other Cyber Crime → Financial Fraud to get your Acknowledgment Number.",
    href: "https://cybercrime.gov.in",
    external: true,
  },
  {
    name: "npci.org.in (UPI Dispute)",
    badge: "Chargeback",
    purpose: "Escalate UPI transaction disputes using your 12-digit UTR if your UPI app doesn't resolve it.",
    href: "https://www.npci.org.in",
    external: true,
  },
  {
    name: "Chakshu (Sanchar Saathi)",
    badge: "Block Scammers",
    purpose: "Report fraud phone numbers, SMS headers, or WhatsApp accounts so DoT can disconnect them.",
    href: "https://sancharsaathi.gov.in/sfc/",
    external: true,
  },
  {
    name: "cms.rbi.org.in (Ombudsman)",
    badge: "After 30 Days",
    purpose: "Escalate to the RBI Integrated Ombudsman if your bank rejects or ignores your complaint for 30 days.",
    href: "https://cms.rbi.org.in",
    external: true,
  },
];

export const RECOVERY_COPY: Record<AppLanguage, RecoveryCopy> = new Proxy(
  {} as Record<AppLanguage, RecoveryCopy>,
  {
    get(_target, prop: string) {
      return BASE_RECOVERY_COPY[prop as AppLanguage] ?? BASE_RECOVERY_COPY.en;
    },
  }
);

const BASE_RECOVERY_COPY: Partial<Record<AppLanguage, RecoveryCopy>> & { en: RecoveryCopy } = {
  en: {
    triggerLabel: "Already Scammed?",
    modalTitle: "Victim Recovery Guide (India)",
    modalSubtitle: "Act inside the Golden Hour (first 1–2 hours) for the best chance of freezing stolen funds.",
    closeLabel: "Close",
    goldenHourTitle: "Do These 3 Things Immediately (0–2 Hours)",
    goldenHourSteps: [
      "Hang up & disconnect: Stop all contact with the caller. If you installed AnyDesk, TeamViewer, QuickSupport, or RustDesk, turn off internet and uninstall it immediately.",
      "Lock your bank access: Call your bank's official 24×7 helpline (back of your card) to block UPI/cards/netbanking. Change passwords from a different, clean device.",
      "Call 1930 right now: Report the exact UTR, time, and amount to place a real-time lien/freeze on the scammer's mule account before cash is withdrawn.",
    ],
    portalsTitle: "Where to Report (Official India Channels)",
    portals: SHARED_PORTALS_EN,
    rbiTitle: "RBI 3-Day Zero-Liability Window (Honest Rule)",
    rbiPoints: [
      "0–3 working days: Zero liability for unauthorized transactions caused by a third-party breach when reported to your bank promptly.",
      "4–7 working days: Limited liability as per RBI account slabs. After 7 days: governed by bank board policy.",
      "OTP/PIN shared under deception: Banks may dispute liability — still call 1930 and file on cybercrime.gov.in immediately, because the inter-bank freeze works regardless.",
      "Follow-up: Save your Acknowledgment Number and keep bank emails in writing. Frozen funds usually need a Cyber Cell / court release order to credit back.",
    ],
    checklistTitle: "Evidence Checklist for a Stronger Report",
    checklistReady: "ready",
    checklistItems: [
      "12-digit UTR / Transaction Reference Number (for every transaction)",
      "Exact date, time (with AM/PM), and amount (₹)",
      "Your bank name, account number, UPI ID / last 4 card digits",
      "Scammer's UPI ID, QR image, bank account/IFSC, phone number & SMS header",
      "Full uncropped screenshots (with timestamps) of chats, payment confirmation & fake links",
      "Call recording(s) (crucial for Digital Arrest / vishing calls) or PDF invoice & GSTIN",
      "1930 / cybercrime.gov.in Acknowledgment Number & bank dispute ticket ID",
    ],
    warningTitle: "Beware of Recovery Scammers",
    warningBody:
      "No police officer, court, cyber expert, or lawyer on Telegram, Instagram, or WhatsApp charges an upfront fee to unlock frozen scam funds. Use only 1930, cybercrime.gov.in, your official bank, and your local Cyber Crime Police Station.",
    builderToggle: "Add Transaction Details (optional — auto-fills draft)",
    utrLabel: "12-digit UTR / Ref No.",
    amountLabel: "Amount Lost (₹)",
    dateLabel: "Date & Time",
    bankLabel: "Your Bank / UPI App",
    privacyNote: "Stays locally in your browser — never sent to any server.",
    npciLinkLabel: "NPCI UPI Dispute",
    rbiLinkLabel: "RBI Ombudsman (30d)",
    openFullGuide: "Full Recovery Steps",
    draftSectionHeader: "Victim Transaction Details (Self-Reported)",
    callNow1930: "Call 1930 Now",
    bankHelplinesTitle: "Official 24×7 Bank Fraud Helplines (India)",
    bankHelplinesNote:
      "Avoid Googling customer-care numbers during an emergency — fake helpline ads are a common scam. Always use numbers below or on the back of your card.",
    fraudLineLabel: "Fraud / Report",
    generalLineLabel: "24×7 Care",
    draftFieldLabels: {
      utr: "UTR / Ref No.",
      amount: "Amount Lost",
      date: "Date & Time",
      bank: "Victim Bank / UPI App",
    },
  },
  hi: {
    triggerLabel: "ठगी हो गई?",
    modalTitle: "पीड़ित सहायता और रिकवरी गाइड (भारत)",
    modalSubtitle: "पहले 1–2 घंटे ('गोल्डन आवर') में कार्रवाई करने से पैसे फ्रीज़ होने की संभावना सबसे अधिक होती है।",
    closeLabel: "बंद करें",
    goldenHourTitle: "तुरंत ये 3 काम करें (0–2 घंटे)",
    goldenHourSteps: [
      "कॉल काटें और ऐप हटाएं: कॉलर से तुरंत संपर्क तोड़ दें। यदि AnyDesk, TeamViewer, QuickSupport या RustDesk इंस्टॉल किया है, तो इंटरनेट बंद कर तुरंत अनइंस्टॉल करें।",
      "बैंक खाता सुरक्षित करें: कार्ड के पीछे लिखे आधिकारिक नंबर पर कॉल करके UPI/कार्ड/नेटबैंकिंग ब्लॉक करें और किसी दूसरे सुरक्षित डिवाइस से पासवर्ड बदलें।",
      "तुरंत 1930 पर कॉल करें: सटीक UTR, समय और राशि बताएं ताकि ठग के खाते से पैसे निकलने से पहले रियल-टाइम फ्रीज़/लियन लग सके।",
    ],
    portalsTitle: "कहां शिकायत करें (आधिकारिक पोर्टल)",
    portals: [
      { ...SHARED_PORTALS_EN[0], name: "1930 राष्ट्रीय हेल्पलाइन", badge: "24×7 निःशुल्क", purpose: "ठग के खाते में पैसे तुरंत होल्ड/फ्रीज़ कराने का सबसे तेज़ तरीका।" },
      { ...SHARED_PORTALS_EN[1], badge: "ऑनलाइन शिकायत", purpose: "Financial Fraud में शिकायत दर्ज कर Acknowledgment Number प्राप्त करें।" },
      { ...SHARED_PORTALS_EN[2], badge: "UPI विवाद", purpose: "12-अंकीय UTR नंबर से औपचारिक UPI चार्जबैक विवाद दर्ज करें।" },
      { ...SHARED_PORTALS_EN[3], badge: "नंबर ब्लॉक", purpose: "धोखाधड़ी वाले कॉल, SMS या WhatsApp नंबर की रिपोर्ट करें।" },
      { ...SHARED_PORTALS_EN[4], badge: "30 दिन बाद", purpose: "यदि बैंक 30 दिन में समाधान न करे तो RBI लोकपाल से शिकायत करें।" },
    ],
    rbiTitle: "RBI 3-दिन ज़ीरो-लायबिलिटी नियम",
    rbiPoints: [
      "0–3 कार्य दिवस: तीसरे पक्ष की चूक से हुए अनधिकृत लेन-देन की सूचना बैंक को देने पर शून्य देयता।",
      "4–7 कार्य दिवस: RBI नियम के अनुसार सीमित देयता।",
      "OTP/PIN साझा होने पर भी: तुरंत 1930 पर कॉल करें और cybercrime.gov.in पर शिकायत दर्ज करें — खाता फ्रीज़ की प्रक्रिया फिर भी लागू होती है।",
      "फॉलो-अप: Acknowledgment Number और बैंक ईमेल सुरक्षित रखें; फ्रीज़ रकम वापस पाने के लिए साइबर सेल/कोर्ट आदेश की आवश्यकता हो सकती है।",
    ],
    checklistTitle: "मजबूत रिपोर्ट के लिए आवश्यक सबूत",
    checklistReady: "तैयार",
    checklistItems: [
      "प्रत्येक लेन-देन का 12-अंकीय UTR / रेफरेंस नंबर",
      "सटीक तारीख, समय और राशि (₹)",
      "आपका बैंक नाम, खाता नंबर, UPI ID / कार्ड के अंतिम 4 अंक",
      "ठग का UPI ID, QR, खाता/IFSC, फोन नंबर और SMS हेडर",
      "चैट, भुगतान रसीद और नकली लिंक के बिना क्रॉप किए स्क्रीनशॉट (समय सहित)",
      "कॉल रिकॉर्डिंग (डिजिटल अरेस्ट/विशिंग के लिए) या PDF इनवॉइस/GSTIN",
      "1930 / cybercrime.gov.in Acknowledgment Number और बैंक टिकट ID",
    ],
    warningTitle: "नकली 'रिकवरी एजेंट्स' से सावधान रहें",
    warningBody:
      "Telegram, Instagram या WhatsApp पर पैसे वापस दिलाने के नाम पर पहले फीस मांगने वाला कोई भी व्यक्ति ठग है। केवल 1930, cybercrime.gov.in, आधिकारिक बैंक और साइबर थाने से संपर्क करें।",
    builderToggle: "लेन-देन विवरण जोड़ें (ड्राफ्ट में अपने आप जुड़ेगा)",
    utrLabel: "12-अंकीय UTR / Ref नंबर",
    amountLabel: "खोई राशि (₹)",
    dateLabel: "तारीख और समय",
    bankLabel: "आपका बैंक / UPI ऐप",
    privacyNote: "यह जानकारी केवल आपके ब्राउज़र में रहती है — सर्वर पर नहीं भेजी जाती।",
    npciLinkLabel: "NPCI UPI विवाद",
    rbiLinkLabel: "RBI लोकपाल (30 दिन)",
    openFullGuide: "पूरी रिकवरी गाइड",
    draftSectionHeader: "पीड़ित का लेन-देन विवरण",
    callNow1930: "अभी 1930 कॉल करें",
    bankHelplinesTitle: "आधिकारिक 24×7 बैंक फ्रॉड हेल्पलाइन (भारत)",
    bankHelplinesNote:
      "आपात स्थिति में गूगल पर कस्टमर केयर नंबर न खोजें — नकली विज्ञापन एक आम ठगी हैं। नीचे दिए गए या कार्ड के पीछे लिखे नंबर ही उपयोग करें।",
    fraudLineLabel: "फ्रॉड / रिपोर्ट",
    generalLineLabel: "24×7 सेवा",
    draftFieldLabels: {
      utr: "UTR / Ref नंबर",
      amount: "खोई राशि",
      date: "तारीख और समय",
      bank: "बैंक / UPI ऐप",
    },
  },
  mr: {
    triggerLabel: "फसवणूक झाली?",
    modalTitle: "पीडित मदत व रिकव्हरी मार्गदर्शिका (भारत)",
    modalSubtitle: "पहिले 1–2 तास ('गोल्डन अवर') खूप महत्त्वाचे असतात — रक्कम गोठवण्यासाठी त्वरित कृती करा.",
    closeLabel: "बंद करा",
    goldenHourTitle: "तात्काळ या 3 गोष्टी करा (0–2 तास)",
    goldenHourSteps: [
      "कॉल कट करा व अ‍ॅप काढा: AnyDesk, TeamViewer, QuickSupport किंवा RustDesk इन्स्टॉल असल्यास इंटरनेट बंद करून लगेच अनइन्स्टॉल करा.",
      "बँक खाते सुरक्षित करा: कार्डवरील अधिकृत नंबरवर कॉल करून UPI/कार्ड/नेटबँकिंग ब्लॉक करा आणि दुसऱ्या सुरक्षित फोनवरून पासवर्ड बदला.",
      "तात्काळ 1930 वर कॉल करा: अचूक UTR, वेळ व रक्कम सांगून ठगाच्या खात्यातील रक्कम त्वरित फ्रीझ करा.",
    ],
    portalsTitle: "तक्रार कोठे करावी (अधिकृत पोर्टल)",
    portals: [
      { ...SHARED_PORTALS_EN[0], name: "1930 राष्ट्रीय हेल्पलाइन", badge: "24×7 मोफत", purpose: "ठगाच्या खात्यात पैसे तात्काळ गोठवण्याचा सर्वात जलद मार्ग." },
      { ...SHARED_PORTALS_EN[1], badge: "ऑनलाइन तक्रार", purpose: "Financial Fraud मध्ये तक्रार नोंदवून Acknowledgment Number मिळवा." },
      { ...SHARED_PORTALS_EN[2], badge: "UPI वाद", purpose: "12-अंकी UTR क्रमांकाने अधिकृत UPI तक्रार नोंदवा." },
      { ...SHARED_PORTALS_EN[3], badge: "नंबर ब्लॉक", purpose: "फसवणूक करणाऱ्या नंबर, SMS किंवा WhatsApp ची माहिती द्या." },
      { ...SHARED_PORTALS_EN[4], badge: "30 दिवसांनंतर", purpose: "बँकेने 30 दिवसांत निराकरण न केल्यास RBI लोकपालकडे तक्रार करा." },
    ],
    rbiTitle: "RBI 3-दिवस शून्य-दायित्व नियम",
    rbiPoints: [
      "0–3 कामकाजाचे दिवस: अनधिकृत व्यवहाराची त्वरित माहिती दिल्यास शून्य दायित्व.",
      "4–7 कामकाजाचे दिवस: RBI नियमांनुसार मर्यादित दायित्व.",
      "OTP/PIN शेअर झाल्यासही: तात्काळ 1930 वर कॉल करून तक्रार नोंदवा — खाते फ्रीझची प्रक्रिया सुरू होते.",
      "पाठपुरावा: Acknowledgment Number व बँकेचे ईमेल जपून ठेवा.",
    ],
    checklistTitle: "भक्कम तक्रारीसाठी आवश्यक पुरावे",
    checklistReady: "तयार",
    checklistItems: [
      "प्रत्येक व्यवहाराचा 12-अंकी UTR क्रमांक",
      "अचूक तारीख, वेळ आणि रक्कम (₹)",
      "तुमच्या बँकेचे नाव, खाते क्रमांक, UPI ID",
      "ठगाचे UPI ID, QR, खाते/IFSC, फोन नंबर व SMS हेडर",
      "चॅट व पेमेंटचे संपूर्ण स्क्रीनशॉट (वेळेसह)",
      "कॉल रेकॉर्डिंग किंवा PDF इन्व्हॉइस/GSTIN",
      "1930 / cybercrime.gov.in Acknowledgment Number व बँक तिकीट क्रमांक",
    ],
    warningTitle: "खोट्या 'रिकव्हरी एजंट्स' पासून सावध राहा",
    warningBody:
      "Telegram किंवा WhatsApp वर पैसे परत आणण्यासाठी आगाऊ फी मागणारे सर्वजण फसवणूक करणारे असतात. फक्त 1930, cybercrime.gov.in आणि अधिकृत बँकेशीच संपर्क साधा.",
    builderToggle: "व्यवहार तपशील जोडा (मसुद्यात आपोआप जोडला जाईल)",
    utrLabel: "12-अंकी UTR क्रमांक",
    amountLabel: "गेलेली रक्कम (₹)",
    dateLabel: "तारीख व वेळ",
    bankLabel: "तुमची बँक / UPI अ‍ॅप",
    privacyNote: "हा तपशील फक्त तुमच्या ब्राउझरमध्ये राहतो.",
    npciLinkLabel: "NPCI UPI वाद",
    rbiLinkLabel: "RBI लोकपाल (30 दिवस)",
    openFullGuide: "पूर्ण रिकव्हरी गाइड",
    draftSectionHeader: "पीडिताचा व्यवहार तपशील",
    callNow1930: "आत्ताच 1930 कॉल करा",
    bankHelplinesTitle: "अधिकृत 24×7 बँक फ्रॉड हेल्पलाइन (भारत)",
    bankHelplinesNote:
      "घाईत गूगलवर कस्टमर केअर नंबर शोधू नका — बनावट जाहिराती फसव्या असतात. खालील किंवा कार्डच्या मागील अधिकृत नंबरच वापरा.",
    fraudLineLabel: "फ्रॉड / तक्रार",
    generalLineLabel: "24×7 मदत",
    draftFieldLabels: {
      utr: "UTR / Ref क्रमांक",
      amount: "गेलेली रक्कम",
      date: "तारीख व वेळ",
      bank: "बँक / UPI अ‍ॅप",
    },
  },
  ta: {
    triggerLabel: "ஏமாற்றப்பட்டீர்களா?",
    modalTitle: "பாதிக்கப்பட்டோர் மீட்பு வழிகாட்டி (இந்தியா)",
    modalSubtitle: "முதல் 1–2 மணி நேரத்திற்குள் ('கோல்டன் ஹவர்') செயல்பட்டால் பணத்தை முடக்கும் வாய்ப்பு அதிகம்.",
    closeLabel: "மூடு",
    goldenHourTitle: "உடனே செய்ய வேண்டிய 3 விஷயங்கள் (0–2 மணி நேரம்)",
    goldenHourSteps: [
      "அழைப்பைத் துண்டிக்கவும்: AnyDesk, TeamViewer, QuickSupport அல்லது RustDesk நிறுவியிருந்தால் இணையத்தை அணைத்து உடனே நீக்கவும்.",
      "வங்கிக் கணக்கை முடக்கவும்: உங்கள் வங்கி உதவி எண்ணுக்கு அழைத்து UPI/கார்டு/நெட்பேங்கிங்கைத் தடுத்து, வேறு சாதனத்தில் கடவுச்சொல் மாற்றவும்.",
      "உடனே 1930-க்கு அழைக்கவும்: துல்லியமான UTR, நேரம் மற்றும் தொகையைக் கூறி மோசடிக்காரர் கணக்கை முடக்கவும்.",
    ],
    portalsTitle: "எங்கே புகார் அளிப்பது (அதிகாரப்பூர்வ தளங்கள்)",
    portals: [
      { ...SHARED_PORTALS_EN[0], name: "1930 தேசிய உதவி எண்", badge: "24×7 இலவசம்", purpose: "மோசடிக்காரர் கணக்கில் பணத்தை உடனே முடக்க." },
      { ...SHARED_PORTALS_EN[1], badge: "ஆன்லைன் புகார்", purpose: "Financial Fraud கீழ் புகார் அளித்து ஒப்புகை எண் பெறவும்." },
      { ...SHARED_PORTALS_EN[2], badge: "UPI புகார்", purpose: "12-இலக்க UTR எண் கொண்டு UPI புகார் பதிவு செய்யவும்." },
      { ...SHARED_PORTALS_EN[3], badge: "எண் தடுப்பு", purpose: "மோசடி எண், SMS அல்லது WhatsApp கணக்கை புகார் செய்யவும்." },
      { ...SHARED_PORTALS_EN[4], badge: "30 நாட்களுக்குப் பிறகு", purpose: "வங்கி தீர்வு தரவில்லை எனில் RBI Ombudsman-ஐ அணுகவும்." },
    ],
    rbiTitle: "RBI 3-நாள் பூஜ்ஜிய பொறுப்பு விதி",
    rbiPoints: [
      "0–3 வேலை நாட்கள்: மூன்றாம் தரப்பு மீறலால் நடந்த அங்கீகாரமற்ற பரிவர்த்தனைக்கு பூஜ்ஜிய பொறுப்பு.",
      "4–7 வேலை நாட்கள்: RBI வரம்புக்குட்பட்ட பொறுப்பு.",
      "OTP/PIN பகிர்ந்தாலும் உடனே 1930-இல் புகார் அளிக்கவும் — கணக்கு முடக்கம் செயல்படும்.",
      "ஒப்புகை எண் மற்றும் வங்கி மின்னஞ்சல்களை பாதுகாக்கவும்.",
    ],
    checklistTitle: "ஆதாரப் பட்டியல்",
    checklistReady: "தயார்",
    checklistItems: [
      "12-இலக்க UTR எண் (ஒவ்வொரு பரிவர்த்தனைக்கும்)",
      "துல்லியமான தேதி, நேரம் மற்றும் தொகை (₹)",
      "உங்கள் வங்கி பெயர், கணக்கு எண், UPI ID",
      "மோசடிக்காரரின் UPI ID, QR, தொலைபேசி எண், SMS ஹெடர்",
      "நேரத்துடன் கூடிய முழு ஸ்கிரீன்ஷாட்கள்",
      "அழைப்புப் பதிவு அல்லது PDF பில் / GSTIN",
      "1930 ஒப்புகை எண் மற்றும் வங்கி டிக்கெட் எண்",
    ],
    warningTitle: "போலி மீட்பு முகவர்களிடம் எச்சரிக்கை",
    warningBody:
      "Telegram அல்லது WhatsApp-இல் பணத்தை மீட்டுத் தருவதாக முன்கூட்டியே பணம் கேட்பவர்கள் அனைவரும் மோசடிக்காரர்கள். 1930 மற்றும் cybercrime.gov.in மட்டுமே பயன்படுத்தவும்.",
    builderToggle: "பரிவர்த்தனை விவரங்களைச் சேர்க்கவும்",
    utrLabel: "12-இலக்க UTR எண்",
    amountLabel: "இழந்த தொகை (₹)",
    dateLabel: "தேதி & நேரம்",
    bankLabel: "உங்கள் வங்கி / UPI செயலி",
    privacyNote: "இந்தத் தகவல் உங்கள் உலாவியில் மட்டுமே இருக்கும்.",
    npciLinkLabel: "NPCI UPI புகார்",
    rbiLinkLabel: "RBI Ombudsman (30நா)",
    openFullGuide: "முழு மீட்பு வழிகாட்டி",
    draftSectionHeader: "பாதிக்கப்பட்டோர் பரிவர்த்தனை விவரம்",
    callNow1930: "உடனே 1930 அழைக்கவும்",
    bankHelplinesTitle: "அதிகாரப்பூர்வ 24×7 வங்கி மோசடி உதவி எண்கள்",
    bankHelplinesNote:
      "அவசரத்தில் Google-இல் உதவி எண்களைத் தேட வேண்டாம் — போலி எண்கள் அதிகம். கீழே உள்ள அல்லது கார்டு பின்புற எண்களை மட்டுமே அழைக்கவும்.",
    fraudLineLabel: "மோசடி புகார்",
    generalLineLabel: "24×7 உதவி",
    draftFieldLabels: {
      utr: "UTR / Ref எண்",
      amount: "இழந்த தொகை",
      date: "தேதி & நேரம்",
      bank: "வங்கி / UPI செயலி",
    },
  },
  te: {
    triggerLabel: "మోసపోయారా?",
    modalTitle: "బాధితుల రికవరీ మార్గదర్శి (భారతదేశం)",
    modalSubtitle: "మొదటి 1–2 గంటల్లో ('గోల్డెన్ అవర్') చర్య తీసుకుంటే డబ్బు ఫ్రీజ్ చేసే అవకాశం ఎక్కువ.",
    closeLabel: "మూసివేయి",
    goldenHourTitle: "వెంటనే చేయాల్సిన 3 పనులు (0–2 గంటలు)",
    goldenHourSteps: [
      "కాల్ కట్ చేయండి: AnyDesk, TeamViewer, QuickSupport లేదా RustDesk ఇన్‌స్టాల్ చేస్తే ఇంటర్నెట్ ఆపి వెంటనే తొలగించండి.",
      "బ్యాంక్ ఖాతాను బ్లాక్ చేయండి: బ్యాంక్ హెల్ప్‌లైన్‌కు కాల్ చేసి UPI/కార్డు/నెట్‌బ్యాంకింగ్ ఆపివేయండి.",
      "వెంటనే 1930 కు కాల్ చేయండి: ఖచ్చితమైన UTR, సమయం మరియు మొత్తం చెప్పి మోసగాడి ఖాతాను ఫ్రీజ్ చేయించండి.",
    ],
    portalsTitle: "ఎక్కడ ఫిర్యాదు చేయాలి (అధికారిక పోర్టళ్లు)",
    portals: [
      { ...SHARED_PORTALS_EN[0], name: "1930 జాతీయ హెల్ప్‌లైన్", badge: "24×7 ఉచితం", purpose: "మోసగాడి ఖాతాలో డబ్బును వెంటనే ఫ్రీజ్ చేయడానికి." },
      { ...SHARED_PORTALS_EN[1], badge: "ఆన్‌లైన్ ఫిర్యాదు", purpose: "Financial Fraud కింద ఫిర్యాదు చేసి రసీదు నంబర్ పొందండి." },
      { ...SHARED_PORTALS_EN[2], badge: "UPI వివాదం", purpose: "12-అంకెల UTR తో UPI ఫిర్యాదు నమోదు చేయండి." },
      { ...SHARED_PORTALS_EN[3], badge: "నంబర్ బ్లాక్", purpose: "మోసపూరిత కాల్స్, SMS, WhatsApp ను రిపోర్ట్ చేయండి." },
      { ...SHARED_PORTALS_EN[4], badge: "30 రోజుల తర్వాత", purpose: "బ్యాంక్ పరిష్కరించకపోతే RBI Ombudsman కు ఫిర్యాదు చేయండి." },
    ],
    rbiTitle: "RBI 3-రోజుల జీరో-లయబిలిటీ నియమం",
    rbiPoints: [
      "0–3 పని దినాలు: అనధికార లావాదేవీపై బ్యాంకుకు తెలియజేస్తే జీరో లయబిలిటీ.",
      "4–7 పని దినాలు: RBI పరిమిత బాధ్యత.",
      "OTP/PIN పంచినా వెంటనే 1930 కు కాల్ చేయండి — ఖాతా ఫ్రీజ్ ప్రక్రియ పనిచేస్తుంది.",
      "అన్ని ఈమెయిల్‌లు మరియు అక్నాలెడ్జ్‌మెంట్ నంబర్లు భద్రపరచండి.",
    ],
    checklistTitle: "బలమైన ఫిర్యాదు కోసం ఆధారాలు",
    checklistReady: "సిద్ధం",
    checklistItems: [
      "12-అంకెల UTR / రిఫరెన్స్ నంబర్",
      "ఖచ్చితమైన తేదీ, సమయం మరియు మొత్తం (₹)",
      "మీ బ్యాంక్ పేరు, ఖాతా నంబర్, UPI ID",
      "మోసగాడి UPI ID, QR, ఫోన్ నంబర్ మరియు SMS హెడర్",
      "సమయంతో కూడిన పూర్తి స్క్రీన్‌షాట్లు",
      "కాల్ రికార్డింగ్ లేదా PDF ఇన్‌వాయిస్ / GSTIN",
      "1930 రసీదు నంబర్ మరియు బ్యాంక్ టికెట్ ID",
    ],
    warningTitle: "నకిలీ రికవరీ ఏజెంట్లతో జాగ్రత్త",
    warningBody:
      "Telegram లేదా WhatsApp లో డబ్బు వెనక్కి తెప్పిస్తామని ముందస్తు ఫీజు అడిగేవారు మోసగాళ్లు. 1930 మరియు cybercrime.gov.in మాత్రమే ఉపయోగించండి.",
    builderToggle: "లావాదేవీ వివరాలను జోడించండి",
    utrLabel: "12-అంకెల UTR నంబర్",
    amountLabel: "పోయిన మొత్తం (₹)",
    dateLabel: "తేదీ & సమయం",
    bankLabel: "మీ బ్యాంక్ / UPI యాప్",
    privacyNote: "ఈ వివరాలు మీ బ్రౌజర్‌లో మాత్రమే ఉంటాయి.",
    npciLinkLabel: "NPCI UPI వివాదం",
    rbiLinkLabel: "RBI Ombudsman (30రో)",
    openFullGuide: "పూర్తి రికవరీ గైడ్",
    draftSectionHeader: "బాధితుడి లావాదేవీ వివరాలు",
    callNow1930: "ఇప్పుడే 1930 కాల్ చేయండి",
    bankHelplinesTitle: "అధికారిక 24×7 బ్యాంక్ ఫ్రాడ్ హెల్ప్‌లైన్లు",
    bankHelplinesNote:
      "అత్యవసర సమయాల్లో Google లో కస్టమర్ కేర్ నంబర్లు వెతకవద్దు — నకిలీ నంబర్లు ఉంటాయి. క్రింది లేదా కార్డు వెనుక ఉన్న నంబర్లనే వాడండి.",
    fraudLineLabel: "ఫ్రాడ్ రిపోర్ట్",
    generalLineLabel: "24×7 సేవ",
    draftFieldLabels: {
      utr: "UTR / Ref సంఖ్య",
      amount: "పోయిన మొత్తం",
      date: "తేదీ & సమయం",
      bank: "బ్యాంక్ / UPI యాప్",
    },
  },
  bn: {
    triggerLabel: "প্রতারিত হয়েছেন?",
    modalTitle: "ভুক্তভোগী উদ্ধার নির্দেশিকা (ভারত)",
    modalSubtitle: "প্রথম ১–২ ঘণ্টার ('গোল্ডেন আওয়ার') মধ্যে ব্যবস্থা নিলে টাকা ফ্রিজ করার সম্ভাবনা সবচেয়ে বেশি।",
    closeLabel: "বন্ধ করুন",
    goldenHourTitle: "এখনই এই ৩টি কাজ করুন (০–২ ঘণ্টা)",
    goldenHourSteps: [
      "কল কেটে দিন: AnyDesk, TeamViewer, QuickSupport বা RustDesk ইনস্টল থাকলে ইন্টারনেট বন্ধ করে সাথে সাথে মুছে ফেলুন।",
      "ব্যাংক অ্যাকাউন্ট লক করুন: ব্যাংকের অফিসিয়াল নম্বরে কল করে UPI/কার্ড/নেটব্যাংকিং ব্লক করুন এবং অন্য ডিভাইস থেকে পাসওয়ার্ড বদলান।",
      "এখনই 1930-এ কল করুন: সঠিক UTR, সময় ও টাকার পরিমাণ জানিয়ে প্রতারকের অ্যাকাউন্ট ফ্রিজ করুন।",
    ],
    portalsTitle: "কোথায় অভিযোগ করবেন (অফিসিয়াল পোর্টাল)",
    portals: [
      { ...SHARED_PORTALS_EN[0], name: "1930 জাতীয় হেল্পলাইন", badge: "২৪×৭ বিনামূল্যে", purpose: "প্রতারকের অ্যাকাউন্টে টাকা দ্রুত হোল্ড/ফ্রিজ করতে।" },
      { ...SHARED_PORTALS_EN[1], badge: "অনলাইন অভিযোগ", purpose: "Financial Fraud-এ অভিযোগ করে রসিদ নম্বর নিন।" },
      { ...SHARED_PORTALS_EN[2], badge: "UPI বিরোধ", purpose: "১২-অঙ্কের UTR দিয়ে UPI অভিযোগ করুন।" },
      { ...SHARED_PORTALS_EN[3], badge: "নম্বর ব্লক", purpose: "প্রতারক নম্বর, SMS বা WhatsApp রিপোর্ট করুন।" },
      { ...SHARED_PORTALS_EN[4], badge: "৩০ দিন পরে", purpose: "ব্যাংক সমাধান না করলে RBI Ombudsman-এ অভিযোগ করুন।" },
    ],
    rbiTitle: "RBI ৩-দিনের জিরো-লায়াবিলিটি নিয়ম",
    rbiPoints: [
      "০–৩ কার্যদিবস: অননুমোদিত লেনদেনের কথা ব্যাংককে জানালে জিরো লায়াবিলিটি।",
      "৪–৭ কার্যদিবস: RBI নিয়ম অনুযায়ী সীমিত দায়।",
      "OTP/PIN শেয়ার করলেও সাথে সাথে 1930-এ কল করুন — অ্যাকাউন্ট ফ্রিজ প্রক্রিয়া চালু থাকে।",
      "সব ইমেল ও অ্যাকনলেজমেন্ট নম্বর সংরক্ষণ করুন।",
    ],
    checklistTitle: "শক্তিশালী রিপোর্টের জন্য প্রমাণ",
    checklistReady: "প্রস্তুত",
    checklistItems: [
      "১২-অঙ্কের UTR / রেফারেন্স নম্বর",
      "সঠিক তারিখ, সময় এবং টাকার পরিমাণ (₹)",
      "আপনার ব্যাংকের নাম, অ্যাকাউন্ট নম্বর, UPI ID",
      "প্রতারকের UPI ID, QR, ফোন নম্বর ও SMS হেডার",
      "সময়সহ সম্পূর্ণ স্ক্রিনশট",
      "কল রেকর্ডিং বা PDF ইনভয়েস / GSTIN",
      "1930 রসিদ নম্বর এবং ব্যাংক টিকিট ID",
    ],
    warningTitle: "ভুয়া 'রিকভারি এজেন্ট' থেকে সাবধান",
    warningBody:
      "Telegram বা WhatsApp-এ টাকা উদ্ধারের নামে অগ্রিম ফি চাওয়া সবাই প্রতারক। শুধু 1930 এবং cybercrime.gov.in ব্যবহার করুন।",
    builderToggle: "লেনদেনের বিবরণ যোগ করুন",
    utrLabel: "১২-অঙ্কের UTR নম্বর",
    amountLabel: "ক্ষতিগ্রস্ত অর্থ (₹)",
    dateLabel: "তারিখ ও সময়",
    bankLabel: "আপনার ব্যাংক / UPI অ্যাপ",
    privacyNote: "এই তথ্য কেবল আপনার ব্রাউজারে থাকে।",
    npciLinkLabel: "NPCI UPI বিরোধ",
    rbiLinkLabel: "RBI Ombudsman (৩০দিন)",
    openFullGuide: "সম্পূর্ণ রিকভারি গাইড",
    draftSectionHeader: "ভুক্তভোগীর লেনদেনের বিবরণ",
    callNow1930: "এখনই 1930 কল করুন",
    bankHelplinesTitle: "অফিসিয়াল ২৪×৭ ব্যাংক ফ্রড হেল্পলাইন (ভারত)",
    bankHelplinesNote:
      "জরুরি মুহূর্তে Google-এ কাস্টমার কেয়ার নম্বর খুঁজবেন না — ভুয়া বিজ্ঞাপন থাকে। নিচের বা কার্ডের পেছনের আসল নম্বরই ব্যবহার করুন।",
    fraudLineLabel: "ফ্রড রিপোর্ট",
    generalLineLabel: "২৪×৭ সেবা",
    draftFieldLabels: {
      utr: "UTR / Ref নম্বর",
      amount: "ক্ষতিগ্রস্ত অর্থ",
      date: "তারিখ ও সময়",
      bank: "ব্যাংক / UPI অ্যাপ",
    },
  },
};

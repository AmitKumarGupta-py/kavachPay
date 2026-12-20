"""Multilingual localization module for KavachPay AI (14 Indian language modes).

Supported codes: en, hinglish, hi, mr, ta, te, bn, gu, kn, ml, pa, or, as, ur (RTL).
"""

import re
from typing import Literal

from app.schemas import IncidentReportDraft, RuleIndicator

LanguageCode = Literal[
    "en", "hinglish", "hi", "mr", "ta", "te", "bn", "gu", "kn", "ml", "pa", "or", "as", "ur"
]

SUPPORTED_LANGUAGES: dict[str, dict[str, str]] = {
    "en": {"name": "English", "native_name": "English", "bcp47": "en-IN", "iso639": "en"},
    "hinglish": {"name": "Hinglish (Simple)", "native_name": "Hinglish", "bcp47": "en-IN", "iso639": "hi"},
    "hi": {"name": "Hindi", "native_name": "हिन्दी", "bcp47": "hi-IN", "iso639": "hi"},
    "mr": {"name": "Marathi", "native_name": "मराठी", "bcp47": "mr-IN", "iso639": "mr"},
    "ta": {"name": "Tamil", "native_name": "தமிழ்", "bcp47": "ta-IN", "iso639": "ta"},
    "te": {"name": "Telugu", "native_name": "తెలుగు", "bcp47": "te-IN", "iso639": "te"},
    "bn": {"name": "Bengali", "native_name": "বাংলা", "bcp47": "bn-IN", "iso639": "bn"},
    "gu": {"name": "Gujarati", "native_name": "ગુજરાતી", "bcp47": "gu-IN", "iso639": "gu"},
    "kn": {"name": "Kannada", "native_name": "ಕನ್ನಡ", "bcp47": "kn-IN", "iso639": "kn"},
    "ml": {"name": "Malayalam", "native_name": "മലയാളം", "bcp47": "ml-IN", "iso639": "ml"},
    "pa": {"name": "Punjabi", "native_name": "ਪੰਜਾਬੀ", "bcp47": "pa-IN", "iso639": "pa"},
    "or": {"name": "Odia", "native_name": "ଓଡ଼ିଆ", "bcp47": "or-IN", "iso639": "or"},
    "as": {"name": "Assamese", "native_name": "অসমীয়া", "bcp47": "as-IN", "iso639": "as"},
    "ur": {"name": "Urdu", "native_name": "اردو", "bcp47": "ur-IN", "iso639": "ur"},
}

DEFAULT_LANGUAGE: LanguageCode = "en"

_ALLOWLIST_HOSTS_RE = re.compile(r"\(([^)]+)\)\s*$")


def normalize_language(raw: str | None) -> LanguageCode:
    """Validate and normalize a requested language code, defaulting to 'en'."""
    if not raw:
        return DEFAULT_LANGUAGE
    cleaned = raw.strip().lower().split("-")[0]
    if cleaned in SUPPORTED_LANGUAGES:
        return cleaned  # type: ignore[return-value]
    return DEFAULT_LANGUAGE


def build_language_instruction(language: str | None) -> str:
    """Return an instruction directing Gemini to write summaries in the target language."""
    lang = normalize_language(language)
    if lang == "en":
        return ""
    if lang == "hinglish":
        return (
            "\nOUTPUT LANGUAGE REQUIREMENT:\n"
            "- Write `input_summary` and every item in `uncertainties` in simple, friendly Hinglish (Hindi written in English/Latin letters, easy for everyday Indian families).\n"
            "- Keep `evidence_spans`, `urgency_quotes`, `transcript_excerpt`, URLs, UPI IDs, phone numbers, "
            "GSTINs, IFSC codes, and quoted numbers VERBATIM from the input artifact.\n"
        )
    meta = SUPPORTED_LANGUAGES[lang]
    return (
        f"\nOUTPUT LANGUAGE REQUIREMENT:\n"
        f"- Write `input_summary` and every item in `uncertainties` in {meta['native_name']} ({meta['name']}) using simple everyday words (avoid technical jargon).\n"
        f"- Keep `evidence_spans`, `urgency_quotes`, `transcript_excerpt`, URLs, UPI IDs, phone numbers, "
        f"GSTINs, IFSC codes, and quoted numbers VERBATIM in the exact language/script from the input artifact.\n"
    )


def build_simple_mode_instruction(enabled: bool = False) -> str:
    """Return an instruction directing Gemini to write calm, jargon-free explanations for elders/families."""
    if not enabled:
        return ""
    return (
        "\nSIMPLE / ELDER-FRIENDLY EXPLANATION MODE:\n"
        "- Write `input_summary` in 1 to 2 very short, calm, everyday sentences that a senior citizen or first-time smartphone user can understand immediately.\n"
        "- Avoid ALL technical jargon (never say 'vishing', 'phishing', 'typosquat', 'heuristics', 'defanged URL', 'BEC', 'DLT', 'grounding', or 'verification mismatch').\n"
        "- Clearly state in plain words what the message/caller is trying to do and whether it sounds risky.\n"
        "- Keep `uncertainties` short, calm, and jargon-free (max 2 bullets).\n"
    )


_DISCLAIMERS: dict[str, str] = {
    "hinglish": (
        "KavachPay AI sirf shuruati scam check (triage) help tool hai — ye koi legal faisla ya pakka probability nahi hai. "
        "Ye kabhi paise bhejta, rokta ya wapas nahi karta. Koi bhi payment karne se pehle apne official bank app mein khud check karein."
    ),
    "hi": (
        "KavachPay AI एक प्रारंभिक धोखाधड़ी-जांच (ट्रायाज) सहायक टूल है, यह सटीक धोखाधड़ी संभावना या कानूनी निर्णय नहीं है। "
        "यह कभी भी भुगतान शुरू, ब्लॉक या वापस नहीं करता। किसी भी लेन-देन से पहले आधिकारिक बैंक या मर्चेंट ऐप से स्वतंत्र रूप से पुष्टि करें।"
    ),
    "mr": (
        "KavachPay AI हे केवळ प्राथमिक फसवणूक-तपासणी (ट्रायाज) सहाय्यक साधन आहे; हे अचूक फसवणूक शक्यता किंवा कायदेशीर निर्णय नाही. "
        "हे कधीही पेमेंट सुरू, ब्लॉक किंवा परत करत नाही. कोणताही व्यवहार करण्यापूर्वी अधिकृत बँक किंवा मर्चंट अ‍ॅपद्वारे खात्री करा."
    ),
    "ta": (
        "KavachPay AI என்பது மோசடி அபாயத்தை ஆராயும் உதவி கருவி மட்டுமே; இது துல்லியமான மோசடி நிகழ்தகவு அல்லது சட்டத் தீர்மானம் அல்ல. "
        "இது எந்த கட்டணத்தையும் தொடங்கவோ, தடுக்கவோ, திருப்பி அனுப்பவோ செய்யாது. பணப் பரிவர்த்தனைக்கு முன் அதிகாரப்பூர்வ வங்கி/ஆப் மூலம் உறுதிப்படுத்தவும்."
    ),
    "te": (
        "KavachPay AI కేవలం ప్రాథమిక మోసం-విశ్లేషణ సహాయక సాధనం మాత్రమే; ఇది ఖచ్చితమైన మోసం సంభావ్యత లేదా చట్టపరమైన నిర్ణయం కాదు. "
        "ఇది ఎప్పుడూ చెల్లింపులను ప్రారంభించదు, బ్లాక్ చేయదు లేదా రివర్స్ చేయదు. లావాదేవీకి ముందు అధికారిక బ్యాంక్/యాప్ ద్వారా ధృవీకరించండి."
    ),
    "bn": (
        "KavachPay AI একটি প্রাথমিক জালিয়াতি-যাচাই সহায়ক টুল মাত্র; এটি কোনো নির্ভুল জালিয়াতির সম্ভাবনা বা আইনি সিদ্ধান্ত নয়। "
        "এটি কখনোই পেমেন্ট শুরু, ব্লক বা ফেরত দেয় না। লেনদেনের আগে সর্বদা অফিসিয়াল ব্যাংক বা মার্চেন্ট অ্যাপ থেকে নিজে যাচাই করুন।"
    ),
    "gu": (
        "KavachPay AI માત્ર પ્રારંભિક છેતરપિંડી તપાસ સહાયક ટૂલ છે; આ કોઈ કાનૂની નિર્ણય નથી. "
        "કોઈપણ ચુકવણી કરતા પહેલાં હંમેશા તમારી સત્તાવાર બેંક/UPI એપમાં જાતે ખાતરી કરો."
    ),
    "kn": (
        "KavachPay AI ಕೇವಲ ಪ್ರಾಥಮಿಕ ವಂಚನೆ-ಪರಿಶೀಲನಾ ಸಹಾಯಕ ಸಾಧನವಾಗಿದೆ; ಇದು ಕಾನೂನು ತೀರ್ಮಾನವಲ್ಲ. "
        "ಹಣ ಪಾವತಿಸುವ ಮೊದಲು ಯಾವಾಗಲೂ ನಿಮ್ಮ ಅಧಿಕೃತ ಬ್ಯಾಂಕ್/UPI ಆ್ಯಪ್‌ನಲ್ಲಿ ಪರಿಶೀಲಿಸಿ."
    ),
    "ml": (
        "KavachPay AI പ്രാഥമിക തട്ടിപ്പ്-പരിശോധനാ സഹായി മാത്രമാണ്; ഇത് നിയമപരമായ തീരുമാനമല്ല. "
        "പണമടയ്ക്കും മുൻപ് എല്ലായ്പ്പോഴും ഔദ്യോഗിക ബാങ്ക്/UPI ആപ്പിൽ നേരിട്ട് ഉറപ്പാക്കുക."
    ),
    "pa": (
        "KavachPay AI ਸਿਰਫ਼ ਸ਼ੁਰੂਆਤੀ ਠੱਗੀ-ਜਾਂਚ ਸਹਾਇਕ ਟੂਲ ਹੈ; ਇਹ ਕੋਈ ਕਾਨੂੰਨੀ ਫ਼ੈਸਲਾ ਨਹੀਂ ਹੈ। "
        "ਕੋਈ ਵੀ ਭੁਗਤਾਨ ਕਰਨ ਤੋਂ ਪਹਿਲਾਂ ਆਪਣੇ ਅਧਿਕਾਰਤ ਬੈਂਕ/UPI ਐਪ ਵਿੱਚ ਖੁਦ ਜਾਂਚ ਕਰੋ।"
    ),
    "or": (
        "KavachPay AI କେବଳ ପ୍ରାଥମିକ ଠକେଇ-ଯାଞ୍ଚ ସହାୟକ ଟୁଲ୍ ଅଟେ; ଏହା କୌଣସି ଆଇନଗତ ନିଷ୍ପତ୍ତି ନୁହେଁ। "
        "ଟଙ୍କା ପଠାଇବା ପୂର୍ବରୁ ସର୍ବଦା ଅଫିସିଆଲ୍ ବ୍ୟାଙ୍କ/UPI ଆପ୍‌ରେ ଯାଞ୍ଚ କରନ୍ତୁ।"
    ),
    "as": (
        "KavachPay AI কেৱল প্ৰাথমিক প্ৰৱঞ্চনা-পৰীক্ষা সহায়ক টুল; ই কোনো আইনী সিদ্ধান্ত নহয়। "
        "টকা পঠোৱাৰ আগতে সদায় অফিচিয়েল বেংক/UPI এপত নিজে পৰীক্ষা কৰক।"
    ),
    "ur": (
        "KavachPay AI صرف ابتدائی دھوکہ دہی جانچنے کا معاون ٹول ہے؛ یہ کوئی قانونی فیصلہ نہیں۔ "
        "کسی بھی ادائیگی سے پہلے ہمیشہ اپنی سرکاری بینک/UPI ایپ میں خود تصدیق کریں۔"
    ),
}

_HEURISTIC_LABELS: dict[str, dict[str, str]] = {
    "hinglish": {
        "HIGH_RISK": "Zyada Khatra (High Risk) — Savdhaan!",
        "VERIFY_INDEPENDENTLY": "Pehle Khud Verify Karein",
        "SAFE_LOOKING": "Koi Scam Signal Nahi Mila",
    },
    "hi": {
        "HIGH_RISK": "उच्च जोखिम संकेत मिले",
        "VERIFY_INDEPENDENTLY": "कार्रवाई से पहले स्वतंत्र पुष्टि करें",
        "SAFE_LOOKING": "कोई ज्ञात धोखाधड़ी संकेत नहीं मिला",
    },
    "mr": {
        "HIGH_RISK": "उच्च जोखीम संकेत आढळले",
        "VERIFY_INDEPENDENTLY": "कृती करण्यापूर्वी स्वतंत्र खात्री करा",
        "SAFE_LOOKING": "कोणतेही ज्ञात फसवणूक संकेत आढळले नाहीत",
    },
    "ta": {
        "HIGH_RISK": "அதிக ஆபத்து அறிகுறிகள் கண்டறியப்பட்டன",
        "VERIFY_INDEPENDENTLY": "நடவடிக்கை எடுக்கும் முன் சுயாதீனமாக சரிபார்க்கவும்",
        "SAFE_LOOKING": "அறியப்பட்ட மோசடி அறிகுறிகள் எதுவும் இல்லை",
    },
    "te": {
        "HIGH_RISK": "అధిక ప్రమాద సూచనలు గుర్తించబడ్డాయి",
        "VERIFY_INDEPENDENTLY": "చర్య తీసుకునే ముందు స్వతంత్రంగా ధృవీకరించండి",
        "SAFE_LOOKING": "తెలిసిన మోసం సూచనలు ఏవీ గుర్తించబడలేదు",
    },
    "bn": {
        "HIGH_RISK": "উচ্চ ঝুঁকির লক্ষণ পাওয়া গেছে",
        "VERIFY_INDEPENDENTLY": "পদক্ষেপ নেওয়ার আগে নিজে যাচাই করুন",
        "SAFE_LOOKING": "পরিচিত কোনো জালিয়াতির লক্ষণ পাওয়া যায়নি",
    },
    "gu": {
        "HIGH_RISK": "ઉચ્ચ જોખમ સંકેતો મળ્યા",
        "VERIFY_INDEPENDENTLY": "આગળ વધતા પહેલાં જાતે ખાતરી કરો",
        "SAFE_LOOKING": "કોઈ જાણીતા છેતરપિંડી સંકેતો મળ્યા નથી",
    },
    "kn": {
        "HIGH_RISK": "ಹೆಚ್ಚಿನ ಅಪಾಯದ ಸೂಚನೆಗಳು ಪತ್ತೆಯಾಗಿವೆ",
        "VERIFY_INDEPENDENTLY": "ಮುಂದುವರಿಯುವ ಮೊದಲು ಸ್ವತಃ ಪರಿಶೀಲಿಸಿ",
        "SAFE_LOOKING": "ತಿಳಿದ ವಂಚನೆ ಸೂಚನೆಗಳು ಕಂಡುಬಂದಿಲ್ಲ",
    },
    "ml": {
        "HIGH_RISK": "ഉയർന്ന അപകട സൂചനകൾ കണ്ടെത്തി",
        "VERIFY_INDEPENDENTLY": "പ്രവർത്തിക്കും മുൻപ് നേരിട്ട് ഉറപ്പാക്കുക",
        "SAFE_LOOKING": "തട്ടിപ്പ് സൂചനകൾ ഒന്നും കണ്ടില്ല",
    },
    "pa": {
        "HIGH_RISK": "ਉੱਚ ਜੋਖ਼ਮ ਸੰਕੇਤ ਮਿਲੇ",
        "VERIFY_INDEPENDENTLY": "ਅੱਗੇ ਵਧਣ ਤੋਂ ਪਹਿਲਾਂ ਖੁਦ ਜਾਂਚ ਕਰੋ",
        "SAFE_LOOKING": "ਕੋਈ ਜਾਣਿਆ ਠੱਗੀ ਸੰਕੇਤ ਨਹੀਂ ਮਿਲਿਆ",
    },
    "or": {
        "HIGH_RISK": "ଉଚ୍ଚ ବିପଦ ସଂକେତ ମିଳିଲା",
        "VERIFY_INDEPENDENTLY": "ପଦକ୍ଷେପ ନେବା ପୂର୍ବରୁ ନିଜେ ଯାଞ୍ଚ କରନ୍ତୁ",
        "SAFE_LOOKING": "କୌଣସି ଜଣାଶୁଣା ଠକେଇ ସଂକେତ ମିଳିନାହିଁ",
    },
    "as": {
        "HIGH_RISK": "উচ্চ বিপদৰ সংকেত পোৱা গৈছে",
        "VERIFY_INDEPENDENTLY": "আগবাঢ়ি যোৱাৰ আগতে নিজে পৰীক্ষা কৰক",
        "SAFE_LOOKING": "কোনো জনা প্ৰৱঞ্চনাৰ সংকেত পোৱা নাই",
    },
    "ur": {
        "HIGH_RISK": "زیادہ خطرے کے اشارے ملے",
        "VERIFY_INDEPENDENTLY": "عمل کرنے سے پہلے خود تصدیق کریں",
        "SAFE_LOOKING": "دھوکہ دہی کا کوئی معروف اشارہ نہیں ملا",
    },
}

_RULE_TRANSLATIONS: dict[str, dict[str, tuple[str, str]]] = {
    "hinglish": {
        "pin_to_receive_money": (
            "Paise lene ke liye UPI PIN / QR maanga gaya",
            "Paise ya refund receive karne ke liye kabhi UPI PIN daalne ya QR scan karne ki zaroorat nahi hoti. PIN daalne se hamesha paise KATTE hain.",
        ),
        "otp_or_credential_request": (
            "OTP, PIN ya banking password maanga gaya",
            "Asli bank, UPI app ya sarkari officer kabhi OTP, CVV, ATM PIN ya password nahi maangte.",
        ),
        "remote_access_app_request": (
            "Screen-share / Remote Access app install karne ko kaha",
            "Scammers AnyDesk, TeamViewer, QuickSupport ya RustDesk se aapka OTP dekh kar account khali kar sakte hain.",
        ),
        "vishing_coercion_or_impersonation": (
            "Fake Police / CBI / TRAI Call ('Digital Arrest' Scam)",
            "Asli Police, CBI, ED, TRAI ya bank officer kabhi 'Digital Arrest' nahi karte, call kaatne se mana nahi karte, ya 'safe account' mein paise nahi maangte. Turant call kaat dein.",
        ),
        "suspicious_apk_download": (
            "Nakli APK app download link",
            "Bijli bill, challan ya KYC ke naam par `.apk` file bhej kar SMS OTP churaya jata hai. Sirf official Play Store/App Store use karein.",
        ),
        "suspicious_upi_deeplink": (
            "Khatarnak UPI payment / AutoPay link",
            "`upi://pay` ya `upi://mandate` link se aapke account se paise jate hain — refund nahi aata. Approve karne se pehle dhyan se dekhein.",
        ),
        "urgency_or_fear_manipulation": (
            "Jaldbaazi ya darr dikhaya ja raha hai",
            "Scammers account block, KYC expiry ya police case ka darr dikha kar bina soche paise bhejne ka pressure dalte hain.",
        ),
        "suspicious_or_lookalike_url": (
            "Sandigdh ya nakli website link",
            "Ye link kisi asli Indian bank ya sarkari site (`.bank.in`, `.gov.in`) ka nahi lag raha. Is link ko mat kholein.",
        ),
        "invoice_gst_and_math_mismatch": (
            "Invoice mein GSTIN / IFSC ya hisaab ki gadbadi",
            "GSTIN check digit, IFSC format ya bill ke total/tax calculation mein galti mili — ye nakli bill ka bada sanket hai.",
        ),
        "beneficiary_mismatch": (
            "Company bill mein personal UPI/account",
            "Payment kisi personal UPI ID ya email par maanga ja raha hai jo company ke naam se match nahi karta.",
        ),
        "suspicious_pdf_action": (
            "PDF ke andar chhupa script / action",
            "Asli bank statement ya bill PDF mein JavaScript ya launch action nahi hota. Iske andar click na karein.",
        ),
        "investment_or_task_scam": (
            "Guaranteed profit / Prepaid Task scam",
            "Roz pakka munafa, VIP IPO/trading group ya Telegram task bol kar scammers paise fasa lete hain.",
        ),
        "suspicious_lure_file": (
            "Sandigdh attachment file (.zip / .html / .vcf)",
            "WhatsApp/email par aayi ajeeb file mat kholein — ye phone hack karne ya fake login dikhane ke liye hoti hai.",
        ),
        "bank_account_change_bec": (
            "Vendor bank account badalne ki urgent request",
            "Kisi naye account mein payment bhejne se pehle purane saved official number par call karke confirm karein.",
        ),
        "fake_payment_screenshot_warning": (
            "Payment screenshot par bharosa mat karein",
            "Fake PhonePe/GPay screenshot aur SMS aam hain. Maal dene se pehle apne bank/UPI app mein paisa aaya hai ya nahi zaroor dekhein.",
        ),
        "personal_number_bank_alert": (
            "Personal mobile / promo header se bank alert",
            "Asli bank alerts official `-S`/`-T`/`-G` header se aate hain, personal 10-digit number ya `-P` promo SMS se nahi.",
        ),
    },
    "hi": {
        "pin_to_receive_money": (
            "पैसे प्राप्त करने के लिए UPI PIN / QR मांगा गया",
            "पैसे या रिफंड पाने के लिए कभी भी UPI PIN डालने या QR कोड स्कैन करने की आवश्यकता नहीं होती। PIN डालने से हमेशा आपके खाते से पैसे कटते हैं।",
        ),
        "otp_or_credential_request": (
            "OTP, PIN या बैंकिंग पासवर्ड मांगा गया",
            "वैध बैंक, UPI ऐप या सरकारी संस्थाएं कभी भी आपसे OTP, CVV, ATM PIN या नेटबैंकिंग पासवर्ड साझा करने को नहीं कहतीं।",
        ),
        "remote_access_app_request": (
            "रिमोट एक्सेस या स्क्रीन-शेयरिंग ऐप की मांग",
            "ठग AnyDesk, TeamViewer, QuickSupport या RustDesk जैसे ऐप से आपका OTP देखकर बैंक खाते पर नियंत्रण कर लेते हैं।",
        ),
        "vishing_coercion_or_impersonation": (
            "वॉयस फ़िशिंग (विशिंग) धमकी या अधिकारी बनकर ठगी",
            "ठग पुलिस, CBI, ED, कस्टम्स, TRAI या बैंक अधिकारी बनकर 'डिजिटल अरेस्ट', कॉल न काटने, परिवार को न बताने या 'सेफ/RBI वेरिफिकेशन अकाउंट' में पैसे भेजने का दबाव बनाते हैं। तुरंत कॉल काट दें।",
        ),
        "suspicious_apk_download": (
            "अनाधिकृत APK ऐप डाउनलोड का लिंक",
            "ठग बिजली बिल, ट्रैफिक चालान या KYC अपडेट के नाम पर खतरनाक `.apk` फाइल भेजकर SMS OTP चुराते हैं। केवल आधिकारिक ऐप स्टोर से ऐप इंस्टॉल करें।",
        ),
        "suspicious_upi_deeplink": (
            "संदिग्ध UPI भुगतान डीप लिंक",
            "`upi://pay` लिंक से हमेशा आपके खाते से पैसे जाते हैं, रिफंड या क्रेडिट नहीं आता। अनुमति देने से पहले UPI ऐप में प्राप्तकर्ता और राशि जांचें।",
        ),
        "urgency_or_fear_manipulation": (
            "कृत्रिम जल्दबाजी या डर पैदा करने की कोशिश",
            "ठग खाता बंद होने, KYC समाप्ति, बिजली कटने या पुलिस/डिजिटल अरेस्ट की धमकी देकर आपको बिना जांचे कदम उठाने के लिए दबाव डालते हैं।",
        ),
        "suspicious_or_lookalike_url": (
            "संदिग्ध या नकली वेबसाइट लिंक",
            "यह लिंक किसी आधिकारिक भारतीय बैंक या सरकारी डोमेन से मेल नहीं खाता। इसे न खोलें और न ही इस पर कोई जानकारी दर्ज करें।",
        ),
        "invoice_gst_and_math_mismatch": (
            "इनवॉइस में GSTIN या गणितीय गड़बड़ी",
            "जांच में GSTIN फॉर्मेट/चेक-डिजिट या सबटोटल, टैक्स स्लैब और कुल राशि में अंतर पाया गया — यह नकली या बदले हुए बिल का मजबूत संकेत है।",
        ),
        "beneficiary_mismatch": (
            "भुगतान प्राप्तकर्ता (बेनिफिशियरी) का अंतर",
            "मांगा गया UPI ID या भुगतान खाता कंपनी या विक्रेता के आधिकारिक नाम से मेल नहीं खाता (जैसे कॉर्पोरेट बिल में व्यक्तिगत UPI)।",
        ),
        "suspicious_pdf_action": (
            "PDF में सक्रिय स्क्रिप्ट या छिपी हुई कार्रवाई",
            "असली बैंक स्टेटमेंट या बिल में शायद ही कभी JavaScript, ऑटो-ओपन या लॉन्च कमांड होते हैं। इस दस्तावेज़ के अंदर किसी बटन या प्रॉम्प्ट पर क्लिक न करें।",
        ),
        "investment_or_task_scam": (
            "गारंटीड रिटर्न निवेश या प्रीपेड टास्क ठगी",
            "ठग 'पक्का दैनिक मुनाफा', नकली VIP स्टॉक/IPO/क्रिप्टो ग्रुप या Telegram प्रीपेड टास्क का लालच देकर पैसे फंसाते हैं और निकासी के नाम पर और रकम मांगते हैं।",
        ),
        "suspicious_lure_file": (
            "संदिग्ध अटैचमेंट फ़ाइल (.zip / .html / .vcf)",
            "अज्ञात `.pdf.apk`, `.zip`, `.html` या `.vcf` फ़ाइल न खोलें — इनका उपयोग लॉगिन चुराने या मैलवेयर फैलाने में होता है।",
        ),
        "bank_account_change_bec": (
            "बैंक खाता बदलने की संदिग्ध मांग (BEC जोखिम)",
            "नए बैंक खाते में भुगतान करने से पहले पुराने आधिकारिक नंबर पर कॉल करके विक्रेता से पुष्टि करें।",
        ),
        "fake_payment_screenshot_warning": (
            "भुगतान स्क्रीनशॉट पर भरोसा न करें — ऐप में जांचें",
            "नकली PhonePe/GPay/Paytm स्क्रीनशॉट आम हैं। अपने स्वयं के बैंक/UPI ऐप में राशि आने की पुष्टि के बिना सामान न दें।",
        ),
        "personal_number_bank_alert": (
            "व्यक्तिगत नंबर या प्रमोशनल हेडर से बैंक अलर्ट",
            "असली बैंक अलर्ट आधिकारिक `-S`/`-T`/`-G` DLT हेडर से आते हैं, व्यक्तिगत 10-अंकीय नंबर या `-P` प्रमोशनल SMS से नहीं।",
        ),
    },
    "mr": {
        "pin_to_receive_money": (
            "पैसे मिळवण्यासाठी UPI PIN / QR ची मागणी",
            "पैसे किंवा रिफंड मिळवण्यासाठी कधीही UPI PIN टाकण्याची किंवा QR कोड स्कॅन करण्याची गरज नसते. PIN टाकल्याने नेहमी पैसे खात्यातून कट होतात.",
        ),
        "otp_or_credential_request": (
            "OTP, PIN किंवा बँकिंग पासवर्डची मागणी",
            "खऱ्या बँका, UPI अ‍ॅप्स किंवा सरकारी संस्था कधीही OTP, CVV, ATM PIN किंवा पासवर्ड विचारत नाहीत.",
        ),
        "remote_access_app_request": (
            "रिमोट अ‍ॅक्सेस किंवा स्क्रीन-शेअरिंग अ‍ॅपची मागणी",
            "फसवणूक करणारे AnyDesk, TeamViewer, QuickSupport किंवा RustDesk वापरून OTP पाहतात आणि बँक खात्याचा ताबा घेतात.",
        ),
        "vishing_coercion_or_impersonation": (
            "व्हॉइस फिशिंग (विशिंग) धमकी किंवा खोटा अधिकारी",
            "ठग पोलीस, CBI, ED, कस्टम्स, TRAI किंवा बँक अधिकारी असल्याचे भासवून 'डिजिटल अरेस्ट', कॉल न कापण्याची किंवा 'सेफ/RBI खात्यात' पैसे पाठवण्याची धमकी देतात. तात्काळ कॉल कट करा.",
        ),
        "suspicious_apk_download": (
            "अनधिकृत APK अ‍ॅप डाउनलोडची लिंक",
            "वीजबिल, चालान किंवा KYC च्या नावाखाली धोकादायक `.apk` फाईल पाठवून SMS OTP चोरला जातो. फक्त अधिकृत अ‍ॅप स्टोअर वापरा.",
        ),
        "suspicious_upi_deeplink": (
            "संशयास्पद UPI पेमेंट डीप लिंक",
            "`upi://pay` लिंकने नेहमी पैसे तुमच्या खात्यातून पाठवले जातात — रिफंड येत नाही. मंजुरी देण्यापूर्वी नाव आणि रक्कम काळजीपूर्वक तपासा.",
        ),
        "urgency_or_fear_manipulation": (
            "घाबरवण्याचा किंवा घाई करण्याचा प्रयत्न",
            "खाते बंद होण्याची, KYC संपण्याची किंवा पोलीस/डिजिटल अरेस्टची धमकी देऊन तुम्हाला तपासणी न करता पैसे पाठवायला भाग पाडले जाते.",
        ),
        "suspicious_or_lookalike_url": (
            "संशयास्पद किंवा बनावट वेबसाईट लिंक",
            "ही लिंक कोणत्याही अधिकृत भारतीय बँक किंवा सरकारी डोमेनशी जुळत नाही. यावर क्लिक करू नका किंवा माहिती भरू नका.",
        ),
        "invoice_gst_and_math_mismatch": (
            "इन्व्हॉइसमधील GSTIN किंवा गणितातील तफावत",
            "GSTIN क्रमांक/चेक-डिजिट किंवा सबटोटल, टॅक्स आणि एकूण रकमेत तफावत आढळली — हे बनावट बिलाचे मोठे लक्षण आहे.",
        ),
        "beneficiary_mismatch": (
            "पैसे स्वीकारणाऱ्या खात्यातील तफावत",
            "दिलेले UPI ID किंवा खाते कंपनीच्या अधिकृत ओळखीशी जुळत नाही (उदा. कंपनी बिलासाठी वैयक्तिक UPI).",
        ),
        "suspicious_pdf_action": (
            "PDF मध्ये सक्रिय स्क्रिप्ट किंवा लपलेली कृती",
            "खऱ्या बँक स्टेटमेंट किंवा बिलात JavaScript, ऑटो-ओपन किंवा लॉन्च कमांड नसतात. या दस्तऐवजातील बटणांवर क्लिक करू नका.",
        ),
        "investment_or_task_scam": (
            "हमी परतावा गुंतवणूक किंवा प्रीपेड टास्क फसवणूक",
            "ठग 'खात्रीशीर नफा', बनावट VIP स्टॉक/IPO ग्रुप किंवा Telegram टास्कचे आमिष दाखवून पैसे अडकवतात.",
        ),
        "suspicious_lure_file": (
            "संशयास्पद संलग्नक फाईल (.zip / .html / .vcf)",
            "अनोळखी `.pdf.apk`, `.zip`, `.html` किंवा `.vcf` फाईल उघडू नका.",
        ),
        "bank_account_change_bec": (
            "बँक खाते बदलण्याची संशयास्पद विनंती",
            "नवीन खात्यात पैसे पाठवण्यापूर्वी जुन्या अधिकृत नंबरवर कॉल करून खात्री करा.",
        ),
        "fake_payment_screenshot_warning": (
            "पेमेंट स्क्रीनशॉटवर विश्वास ठेवू नका",
            "बनावट PhonePe/GPay स्क्रीनशॉट सामान्य आहेत; स्वतःच्या बँक/UPI अ‍ॅपमध्ये रक्कम तपासा.",
        ),
        "personal_number_bank_alert": (
            "वैयक्तिक नंबर किंवा प्रोमो हेडरवरून बँक अलर्ट",
            "खरे बँक अलर्ट अधिकृत `-S`/`-T`/`-G` हेडरने येतात, वैयक्तिक 10-अंकी नंबरवरून नाही.",
        ),
    },
    "ta": {
        "pin_to_receive_money": (
            "பணம் பெற UPI PIN / QR கோரப்படுகிறது",
            "பணம் அல்லது ரீஃபண்ட் பெற UPI PIN உள்ளிடவோ QR கோடு ஸ்கேன் செய்யவோ தேவையில்லை. PIN உள்ளிட்டால் எப்போதும் உங்கள் கணக்கிலிருந்து பணம் கழிக்கப்படும்.",
        ),
        "otp_or_credential_request": (
            "OTP, PIN அல்லது வங்கி கடவுச்சொல் கோரிக்கை",
            "உண்மையான வங்கிகள், UPI செயலிகள் அல்லது அரசு நிறுவனங்கள் ஒருபோதும் OTP, CVV, ATM PIN அல்லது கடவுச்சொல்லைக் கேட்பதில்லை.",
        ),
        "remote_access_app_request": (
            "ரிமோட் ஆக்சஸ் / திரைப் பகிர்வு செயலி கோரிக்கை",
            "மோசடிக்காரர்கள் AnyDesk, TeamViewer, QuickSupport போன்ற செயலிகள் மூலம் OTP-ஐ பார்த்து வங்கிக் கணக்கைக் கைப்பற்றுவார்கள்.",
        ),
        "vishing_coercion_or_impersonation": (
            "குரல் மோசடி (விஷிங்) மிரட்டல் / போலி அதிகாரி",
            "போலீஸ், CBI, ED, சுங்கம், TRAI அல்லது வங்கி அதிகாரிகள் போல் நடித்து 'டிஜிட்டல் அரெஸ்ட்', அழைப்பைத் துண்டிக்கக் கூடாது என்ற மிரட்டல் மற்றும் 'பாதுகாப்புக் கணக்கில்' பணம் அனுப்பக் கோருவது மோசடி. உடனே அழைப்பைத் துண்டிக்கவும்.",
        ),
        "suspicious_apk_download": (
            "அங்கீகாரமற்ற APK செயலி பதிவிறக்க இணைப்பு",
            "மின் கட்டணம், அபராதம் அல்லது KYC பெயரில் ஆபத்தான `.apk` கோப்புகள் மூலம் SMS OTP திருடப்படுகிறது.",
        ),
        "suspicious_upi_deeplink": (
            "சந்தேகத்திற்குரிய UPI கட்டண இணைப்பு",
            "`upi://pay` இணைப்பு பணத்தை உங்கள் கணக்கிலிருந்து அனுப்பும்; ரீஃபண்ட் வராது. ஒப்புதல் அளிக்கும் முன் பெறுநரையும் தொகையையும் சரிபார்க்கவும்.",
        ),
        "urgency_or_fear_manipulation": (
            "செயற்கை அவசரம் அல்லது பயமுறுத்தல்",
            "கணக்கு முடக்கம், KYC காலாவதி அல்லது போலீஸ் மிரட்டல் மூலம் உங்களை யோசிக்கவிடாமல் உடனே செயல்பட வைக்க முயற்சிக்கின்றனர்.",
        ),
        "suspicious_or_lookalike_url": (
            "சந்தேகத்திற்குரிய அல்லது போலி இணைய இணைப்பு",
            "இந்த இணைப்பு அதிகாரப்பூர்வ வங்கி அல்லது அரசு டொமைனைச் சேர்ந்ததல்ல. இதைத் திறக்கவோ தகவல் உள்ளிடவோ வேண்டாம்.",
        ),
        "invoice_gst_and_math_mismatch": (
            "விலைப்பட்டியல் GSTIN அல்லது கணக்கீட்டுப் பிழை",
            "GSTIN வடிவம் அல்லது மொத்தத் தொகை/வரி கணக்கீட்டில் முரண்பாடு உள்ளது — இது போலி பில்லின் வலுவான அறிகுறியாகும்.",
        ),
        "beneficiary_mismatch": (
            "பணம் பெறுபவர் விவரம் பொருந்தவில்லை",
            "கேட்கப்பட்டுள்ள UPI ID அல்லது கணக்கு நிறுவனத்தின் அதிகாரப்பூர்வ பெயருடன் பொருந்தவில்லை.",
        ),
        "suspicious_pdf_action": (
            "PDF-இல் மறைந்திருக்கும் ஸ்கிரிப்ட் / செயல்",
            "உண்மையான வங்கி அறிக்கை அல்லது பில்களில் JavaScript அல்லது தானியங்கி செயல்கள் இருப்பதில்லை. இந்த ஆவணத்தின் உள்ளே எதையும் கிளிக் செய்ய வேண்டாம்.",
        ),
        "investment_or_task_scam": (
            "உறுதியான லாப முதலீடு / டாஸ்க் மோசடி",
            "உறுதியான தினசரி லாபம், போலி VIP பங்கு/IPO குழு அல்லது Telegram டாஸ்க் பெயரில் பணத்தைப் பறிக்கும் மோசடி.",
        ),
        "suspicious_lure_file": (
            "சந்தேகத்திற்குரிய இணைப்பு கோப்பு (.zip / .html / .vcf)",
            "அறியப்படாத `.pdf.apk`, `.zip`, `.html` அல்லது `.vcf` கோப்புகளைத் திறக்க வேண்டாம்.",
        ),
        "bank_account_change_bec": (
            "வங்கிக் கணக்கு மாற்றக் கோரிக்கை (BEC ஆபத்து)",
            "புதிய கணக்கில் பணம் அனுப்பும் முன் பழைய அதிகாரப்பூர்வ எண்ணில் அழைத்து உறுதிப்படுத்தவும்.",
        ),
        "fake_payment_screenshot_warning": (
            "கட்டண ஸ்கிரீன்ஷாட்டை மட்டும் நம்ப வேண்டாம்",
            "போலி PhonePe/GPay ஸ்கிரீன்ஷாட்கள் சாதாரணம்; உங்கள் வங்கி/UPI செயலியில் பணம் வந்ததை உறுதிசெய்யவும்.",
        ),
        "personal_number_bank_alert": (
            "தனிப்பட்ட எண்ணில் இருந்து வங்கி/KYC எச்சரிக்கை",
            "உண்மையான வங்கி அறிவிப்புகள் அதிகாரப்பூர்வ `-S`/`-T`/`-G` ஹெடர் வழியே மட்டுமே வரும்.",
        ),
    },
    "te": {
        "pin_to_receive_money": (
            "డబ్బు పొందడానికి UPI PIN / QR అడుగుతున్నారు",
            "డబ్బు లేదా రీఫండ్ అందుకోవడానికి ఎప్పుడూ UPI PIN నమోదు చేయాల్సిన లేదా QR కోడ్ స్కాన్ చేయాల్సిన అవసరం లేదు. PIN నమోదు చేస్తే మీ ఖాతా నుండి డబ్బు కట్ అవుతుంది.",
        ),
        "otp_or_credential_request": (
            "OTP, PIN లేదా బ్యాంకింగ్ పాస్‌వర్డ్ అడుగుతున్నారు",
            "నిజమైన బ్యాంకులు, UPI యాప్‌లు లేదా ప్రభుత్వ సంస్థలు ఎప్పుడూ OTP, CVV, ATM PIN లేదా పాస్‌వర్డ్‌లను అడగవు.",
        ),
        "remote_access_app_request": (
            "రిమోట్ యాక్సెస్ / స్క్రీన్ షేరింగ్ యాప్ అభ్యర్థన",
            "మోసగాళ్లు AnyDesk, TeamViewer, QuickSupport వంటి యాప్‌ల ద్వారా OTPలను చూసి బ్యాంక్ ఖాతాను నియంత్రిస్తారు.",
        ),
        "vishing_coercion_or_impersonation": (
            "వాయిస్ ఫిషింగ్ (విషింగ్) బెదిరింపు లేదా నకిలీ అధికారి",
            "పోలీస్, CBI, ED, కస్టమ్స్, TRAI లేదా బ్యాంక్ అధికారిగా నటిస్తూ 'డిజిటల్ అరెస్ట్', కాల్ కట్ చేయవద్దు అని బెదిరించి 'సేఫ్/RBI ఖాతాకు' డబ్బు పంపమనడం మోసం. వెంటనే కాల్ కట్ చేయండి.",
        ),
        "suspicious_apk_download": (
            "అనధికారిక APK యాప్ డౌన్‌లోడ్ లింక్",
            "విద్యుత్ బిల్లు, చలాన్ లేదా KYC పేరుతో హానికరమైన `.apk` ఫైల్స్ పంపి SMS OTPలను దొంగిలిస్తారు.",
        ),
        "suspicious_upi_deeplink": (
            "అనుమానాస్పద UPI చెల్లింపు డీప్ లింక్",
            "`upi://pay` లింక్ ద్వారా మీ ఖాతా నుండి డబ్బు బయటకు వెళుతుంది — రీఫండ్ రాదు. ఆమోదించే ముందు పేరు మరియు మొత్తం సరిచూసుకోండి.",
        ),
        "urgency_or_fear_manipulation": (
            "కృత్రిమ తొందరపాటు లేదా భయపెట్టే ప్రయత్నం",
            "ఖాతా బ్లాక్, KYC గడువు లేదా పోలీసు బెదిరింపుల ద్వారా మిమ్మల్ని ఆలోచించకుండా తక్షణమే చర్య తీసుకునేలా ఒత్తిడి చేస్తారు.",
        ),
        "suspicious_or_lookalike_url": (
            "అనుమానాస్పద లేదా నకిలీ వెబ్‌సైట్ లింక్",
            "ఈ లింక్ అధికారిక బ్యాంక్ లేదా ప్రభుత్వ డొమైన్‌కు చెందినది కాదు. దీనిని తెరవకండి మరియు వివరాలు నమోదు చేయకండి.",
        ),
        "invoice_gst_and_math_mismatch": (
            "ఇన్‌వాయిస్ GSTIN లేదా లెక్కల్లో తేడా",
            "GSTIN ఫార్మాట్ లేదా సబ్‌టోటల్, పన్ను, మొత్తం విలువలో తప్పులు కనిపించాయి — ఇది నకిలీ ఇన్‌వాయిస్‌కు బలమైన సంకేతం.",
        ),
        "beneficiary_mismatch": (
            "చెల్లింపు స్వీకర్త వివరాల అసమతుల్యత",
            "అడిగిన UPI ID లేదా ఖాతా సంస్థ యొక్క అధికారిక గుర్తింపుకు సరిపోలడం లేదు.",
        ),
        "suspicious_pdf_action": (
            "PDF లో అనుమానాస్పద స్క్రిప్ట్ లేదా చర్య",
            "నిజమైన బ్యాంక్ స్టేట్‌మెంట్లు లేదా బిల్లుల్లో JavaScript లేదా లాంచ్ కమాండ్లు ఉండవు. ఈ డాక్యుమెంట్‌లో దేనినీ క్లిక్ చేయకండి.",
        ),
        "investment_or_task_scam": (
            "గ్యారంటీ రిటర్న్ పెట్టుబడి / టాస్క్ మోసం",
            "నిశ్చిత రోజువారీ లాభాలు, నకిలీ VIP స్టాక్/IPO గ్రూపులు లేదా Telegram టాస్క్‌ల పేరుతో డబ్బు దోచే మోసం.",
        ),
        "suspicious_lure_file": (
            "అనుమానాస్పద ఫైల్ అటాచ్‌మెంట్ (.zip / .html / .vcf)",
            "తెలియని `.pdf.apk`, `.zip`, `.html`, `.vcf` ఫైల్స్ తెరవకండి.",
        ),
        "bank_account_change_bec": (
            "బ్యాంక్ ఖాతా మార్పు అభ్యర్థన (BEC ప్రమాదం)",
            "కొత్త ఖాతాకు డబ్బు పంపే ముందు పాత అధికారిక నంబర్‌కు కాల్ చేసి ధృవీకరించండి.",
        ),
        "fake_payment_screenshot_warning": (
            "పేమెంట్ స్క్రీన్‌షాట్‌ను మాత్రమే నమ్మకండి",
            "నకిలీ PhonePe/GPay స్క్రీన్‌షాట్‌లు సాధారణం; మీ బ్యాంక్/UPI యాప్‌లో డబ్బు క్రెడిట్ అయిందో చూడండి.",
        ),
        "personal_number_bank_alert": (
            "వ్యక్తిగత నంబర్ / ప్రోమో హెడర్ నుండి బ్యాంక్ అలర్ట్",
            "నిజమైన బ్యాంక్ అలర్ట్‌లు `-S`/`-T`/`-G` హెడర్లతో వస్తాయి, వ్యక్తిగత 10-అంకెల నంబర్ల నుండి కాదు.",
        ),
    },
    "bn": {
        "pin_to_receive_money": (
            "টাকা পাওয়ার জন্য UPI PIN / QR চাওয়া হয়েছে",
            "টাকা বা রিফান্ড পেতে কখনোই UPI PIN দিতে বা QR কোড স্ক্যান করতে হয় না। PIN দিলে সবসময় আপনার অ্যাকাউন্ট থেকে টাকা কেটে নেওয়া হয়।",
        ),
        "otp_or_credential_request": (
            "OTP, PIN বা ব্যাংকিং পাসওয়ার্ড চাওয়া হয়েছে",
            "আসল ব্যাংক, UPI অ্যাপ বা সরকারি সংস্থা কখনোই OTP, CVV, ATM PIN বা নেটব্যাংকিং পাসওয়ার্ড চায় না।",
        ),
        "remote_access_app_request": (
            "রিমোট অ্যাক্সেস বা স্ক্রিন-শেয়ারিং অ্যাপের অনুরোধ",
            "প্রতারকরা AnyDesk, TeamViewer, QuickSupport বা RustDesk অ্যাপ ব্যবহার করে OTP দেখে ব্যাংক অ্যাকাউন্ট দখল করে।",
        ),
        "vishing_coercion_or_impersonation": (
            "ভয়েস ফিশিং (ভিশিং) হুমকি বা ভুয়া কর্মকর্তা",
            "প্রতারকরা পুলিশ, CBI, ED, কাস্টমস, TRAI বা ব্যাংক কর্মকর্তা সেজে 'ডিজিটাল অ্যারেস্ট', কল না কাটার নির্দেশ ও 'সেফ/RBI অ্যাকাউন্টে' টাকা পাঠাতে বলে। সাথে সাথে কল কেটে দিন।",
        ),
        "suspicious_apk_download": (
            "অননুমোদিত APK অ্যাপ ডাউনলোড লিঙ্ক",
            "বিদ্যুৎ বিল, চালান বা KYC আপডেটের নামে ক্ষতিকর `.apk` ফাইল পাঠিয়ে SMS OTP চুরি করা হয়।",
        ),
        "suspicious_upi_deeplink": (
            "সন্দেহজনক UPI পেমেন্ট ডিপ লিঙ্ক",
            "`upi://pay` লিঙ্ক দিয়ে সবসময় টাকা আপনার অ্যাকাউন্ট থেকে বেরিয়ে যায় — রিফান্ড আসে না। অনুমোদনের আগে প্রাপকের নাম ও পরিমাণ যাচাই করুন।",
        ),
        "urgency_or_fear_manipulation": (
            "কৃত্রিম তাড়াহুড়ো বা ভয় দেখানোর চেষ্টা",
            "অ্যাকাউন্ট বন্ধ, KYC বাতিল বা পুলিশ/ডিজিটাল অ্যারেস্টের ভয় দেখিয়ে আপনাকে যাচাই না করে দ্রুত কাজ করতে চাপ দেওয়া হচ্ছে।",
        ),
        "suspicious_or_lookalike_url": (
            "সন্দেহজনক বা ভুয়া ওয়েবসাইট লিঙ্ক",
            "এই লিঙ্কটি কোনো আসল ভারতীয় ব্যাংক বা সরকারি ডোমেইনের নয়। এটি খুলবেন না বা কোনো তথ্য দেবেন না।",
        ),
        "invoice_gst_and_math_mismatch": (
            "ইনভয়েসে GSTIN বা হিসাবের গরমিল",
            "GSTIN ফরম্যাট/চেক-ডিজিট অথবা সাবটোটাল, ট্যাক্স এবং মোট টাকার হিসাবে অমিল পাওয়া গেছে — এটি ভুয়া বিলের জোরালো লক্ষণ।",
        ),
        "beneficiary_mismatch": (
            "পেমেন্ট প্রাপকের তথ্যে অমিল",
            "উল্লিখিত UPI ID বা অ্যাকাউন্ট প্রতিষ্ঠানের আসল নামের সাথে মিলছে না (যেমন কর্পোরেট বিলে ব্যক্তিগত UPI)।",
        ),
        "suspicious_pdf_action": (
            "PDF-এ সক্রিয় স্ক্রিপ্ট বা লুকানো অ্যাকশন",
            "আসল ব্যাংক স্টেটমেন্ট বা বিলে সাধারণত JavaScript বা লঞ্চ কমান্ড থাকে না। এই ফাইলের ভেতরের কোনো বাটনে ক্লিক করবেন না।",
        ),
        "investment_or_task_scam": (
            "নিশ্চিত লাভের বিনিয়োগ বা প্রিপেইড টাস্ক প্রতারণা",
            "প্রতারকরা 'নিশ্চিত দৈনিক লাভ', ভুয়া VIP স্টক/IPO গ্রুপ বা Telegram টাস্কের লোভ দেখিয়ে টাকা আটকে রাখে।",
        ),
        "suspicious_lure_file": (
            "সন্দেহজনক ফাইল অ্যাটাচমেন্ট (.zip / .html / .vcf)",
            "অচেনা `.pdf.apk`, `.zip`, `.html` বা `.vcf` ফাইল খুলবেন না।",
        ),
        "bank_account_change_bec": (
            "ব্যাংক অ্যাকাউন্ট পরিবর্তনের অনুরোধ (BEC ঝুঁকি)",
            "নতুন অ্যাকাউন্টে টাকা পাঠানোর আগে পুরনো অফিসিয়াল নম্বরে ফোন করে নিশ্চিত করুন।",
        ),
        "fake_payment_screenshot_warning": (
            "পেমেন্ট স্ক্রিনশট দেখে বিশ্বাস করবেন না",
            "ভুয়া PhonePe/GPay স্ক্রিনশট খুব সাধারণ; নিজের ব্যাংক/UPI অ্যাপে টাকা ঢুকেছে কিনা যাচাই করুন।",
        ),
        "personal_number_bank_alert": (
            "ব্যক্তিগত নম্বর বা প্রোমো হেডার থেকে ব্যাংক অ্যালার্ট",
            "আসল ব্যাংক অ্যালার্ট `-S`/`-T`/`-G` হেডার থেকে আসে, ব্যক্তিগত ১০-অঙ্কের নম্বর থেকে নয়।",
        ),
    },
}

_SAFE_SIGNALS: dict[str, dict[str, str]] = {
    "hinglish": {
        "no_cred": "Koi OTP, PIN ya password nahi maanga gaya",
        "no_remote": "Koi screen-share ya remote app nahi maanga gaya",
        "official_url": "Link official Indian bank/gov list se match karta hai",
        "no_bad_url": "Koi nakli ya sandigdh link nahi mila",
        "no_urgency": "Koi dhamki ya jaldbaazi nahi mili",
    },
    "hi": {
        "no_cred": "कोई OTP, PIN या गुप्त क्रेडेंशियल नहीं मांगा गया",
        "no_remote": "कोई रिमोट-एक्सेस या स्क्रीन-शेयरिंग अनुरोध नहीं मिला",
        "official_url": "संदर्भित डोमेन आधिकारिक भारतीय सूची से मेल खाता है",
        "no_bad_url": "कोई संदिग्ध या नकली लिंक नहीं मिला",
        "no_urgency": "कोई धमकी या कृत्रिम जल्दबाजी नहीं मिली",
    },
    "mr": {
        "no_cred": "कोणताही OTP, PIN किंवा पासवर्ड मागितलेला नाही",
        "no_remote": "रिमोट-अ‍ॅक्सेस किंवा स्क्रीन-शेअरिंगची मागणी नाही",
        "official_url": "दिलेले डोमेन अधिकृत भारतीय यादीशी जुळते",
        "no_bad_url": "कोणतीही संशयास्पद किंवा बनावट लिंक आढळली नाही",
        "no_urgency": "कोणतीही धमकी किंवा घाई आढळली नाही",
    },
    "ta": {
        "no_cred": "OTP, PIN அல்லது ரகசியத் தகவல் எதுவும் கேட்கப்படவில்லை",
        "no_remote": "ரிமோட்-ஆக்சஸ் அல்லது திரைப் பகிர்வு கோரிக்கை இல்லை",
        "official_url": "குறிப்பிடப்பட்ட டொமைன் அதிகாரப்பூர்வ இந்திய பட்டியலில் உள்ளது",
        "no_bad_url": "சந்தேகத்திற்குரிய அல்லது போலி இணைப்புகள் இல்லை",
        "no_urgency": "மிரட்டல் அல்லது செயற்கை அவசரம் கண்டறியப்படவில்லை",
    },
    "te": {
        "no_cred": "OTP, PIN లేదా రహస్య వివరాలు ఏవీ అడగలేదు",
        "no_remote": "రిమోట్-యాక్సెస్ లేదా స్క్రీన్-షేరింగ్ అభ్యర్థన లేదు",
        "official_url": "పేర్కొన్న డొమైన్ అధికారిక భారతీయ జాబితాతో సరిపోలింది",
        "no_bad_url": "అనుమానాస్పద లేదా నకిలీ లింకులు కనిపించలేదు",
        "no_urgency": "బెదిరింపులు లేదా కృత్రిమ తొందరపాటు కనిపించలేదు",
    },
    "bn": {
        "no_cred": "কোনো OTP, PIN বা গোপন তথ্য চাওয়া হয়নি",
        "no_remote": "কোনো রিমোট-অ্যাক্সেস বা স্ক্রিন-শেয়ারিং অনুরোধ নেই",
        "official_url": "উল্লিখিত ডোমেইনটি অফিসিয়াল ভারতীয় তালিকার সাথে মিলেছে",
        "no_bad_url": "কোনো সন্দেহজনক বা ভুয়া লিঙ্ক পাওয়া যায়নি",
        "no_urgency": "কোনো হুমকি বা কৃত্রিম তাড়াহুড়ো পাওয়া যায়নি",
    },
}

_ACTIONS: dict[str, dict[str, str]] = {
    "hinglish": {
        "hang_up": "TURANT CALL KAAT DEIN agar aap call ya video call par hain. Koi asli Police, CBI, ED, TRAI ya bank officer 'Digital Arrest' nahi karta.",
        "high_stop": "Paise MAT bhejein, QR scan MAT karein, link MAT kholein, aur OTP/PIN bilkul share MAT karein.",
        "high_remote": "Agar kisi ke kehne par AnyDesk, TeamViewer, QuickSupport ya RustDesk install kiya hai to turant uninstall karein.",
        "high_invoice": "Payment se pehle purane official record ke number par call karke vendor se confirm karein.",
        "high_1930": "Agar paise kat gaye hain ya OTP chala gaya hai, turant 1930 par call karein aur bank/UPI account block karwayein.",
        "high_report": "Number block/report karein, cybercrime.gov.in par complaint darj karein, aur Chakshu (sancharsaathi.gov.in) par report karein.",
        "verify_1": "Is message ke link, phone number ya UPI ID par seedha bharosa na karein.",
        "verify_2": "Apna official bank/UPI app khud khol kar check karein.",
        "verify_3": "Kisi bhi payment ya KYC request ko alag se official helpline se confirm karein.",
        "safe_1": "Koi common scam signal nahi mila, phir bhi official bank/UPI app mein cross-check karein.",
        "safe_2": "Agar koi anjaan transaction dikhe to card ke peeche likhe official bank number par turant call karein.",
    },
    "hi": {
        "hang_up": "अगर आप अभी कॉल या वीडियो कॉल पर हैं तो तुरंत कॉल काट दें। कोई भी असली पुलिस, CBI, ED, TRAI या बैंक अधिकारी 'डिजिटल अरेस्ट' नहीं करता या 'सेफ अकाउंट' में पैसे नहीं मांगता।",
        "high_stop": "पैसे न भेजें, QR कोड स्कैन न करें, लिंक पर क्लिक न करें और OTP/PIN बिल्कुल साझा न करें।",
        "high_remote": "यदि किसी के कहने पर AnyDesk, TeamViewer, QuickSupport या RustDesk इंस्टॉल किया है, तो उसे तुरंत अनइंस्टॉल करें।",
        "high_invoice": "भुगतान करने से पहले पुराने आधिकारिक रिकॉर्ड से प्राप्त विक्रेता के नंबर या ईमेल पर संपर्क करके पुष्टि करें।",
        "high_1930": "यदि पैसे कट गए हैं या जानकारी साझा हो गई है, तो तुरंत राष्ट्रीय साइबर क्राइम हेल्पलाइन 1930 पर कॉल करें और बैंक/UPI खाता फ्रीज़ करवाएं।",
        "high_report": "भेजने वाले को ब्लॉक व रिपोर्ट करें, cybercrime.gov.in पर शिकायत दर्ज करें और संदिग्ध कॉल/SMS की रिपोर्ट Chakshu (sancharsaathi.gov.in) पर करें।",
        "verify_1": "इस संदेश में दिए गए लिंक, फोन नंबर या UPI ID पर सीधे भरोसा न करें।",
        "verify_2": "अपना बैंक/UPI ऐप सीधे खोलें या आधिकारिक वेबसाइट का पता स्वयं टाइप करके जांचें।",
        "verify_3": "किसी भी भुगतान या KYC अनुरोध की पुष्टि आधिकारिक कस्टमर केयर से अलग से करें।",
        "safe_1": "कोई सामान्य धोखाधड़ी संकेत नहीं मिला, फिर भी लेन-देन अलर्ट की पुष्टि अपने आधिकारिक बैंक/UPI ऐप में जरूर करें।",
        "safe_2": "यदि कोई अनधिकृत लेन-देन दिखे, तो तुरंत अपने कार्ड के पीछे लिखे आधिकारिक नंबर पर बैंक को कॉल करें।",
    },
    "mr": {
        "hang_up": "तुम्ही अजूनही कॉल किंवा व्हिडिओ कॉलवर असाल तर तात्काळ कॉल कट करा. कोणतेही खरे पोलीस, CBI, ED, TRAI किंवा बँक अधिकारी 'डिजिटल अरेस्ट' करत नाहीत किंवा 'सेफ खात्यात' पैसे मागत नाहीत.",
        "high_stop": "पैसे पाठवू नका, QR स्कॅन करू नका, लिंक उघडू नका आणि OTP/PIN अजिबात शेअर करू नका.",
        "high_remote": "कोणाच्या सांगण्यावरून AnyDesk, TeamViewer, QuickSupport किंवा RustDesk इन्स्टॉल केले असल्यास ते लगेच काढून टाका.",
        "high_invoice": "पेमेंट करण्यापूर्वी पूर्वीच्या अधिकृत रेकॉर्डवरील विक्रेत्याच्या नंबरवर संपर्क करून खात्री करा.",
        "high_1930": "पैसे गेले असतील किंवा माहिती शेअर झाली असेल तर तात्काळ 1930 वर कॉल करा आणि बँक/UPI खाते फ्रीझ करा.",
        "high_report": "नंबर ब्लॉक व रिपोर्ट करा, cybercrime.gov.in वर तक्रार नोंदवा आणि Chakshu (sancharsaathi.gov.in) वर संशयास्पद कॉल/SMS ची माहिती द्या.",
        "verify_1": "या संदेशातील लिंक, फोन नंबर किंवा UPI ID वर थेट कृती करू नका.",
        "verify_2": "तुमचे अधिकृत बँक/UPI अ‍ॅप स्वतः उघडून किंवा वेबसाईट स्वतः टाईप करून तपासा.",
        "verify_3": "कोणतीही पेमेंट किंवा KYC विनंती अधिकृत कस्टमर केअरकडून स्वतंत्रपणे तपासा.",
        "safe_1": "कोणतेही फसवणुकीचे संकेत आढळले नाहीत; तरीही अधिकृत बँक/UPI अ‍ॅपमध्ये व्यवहार तपासा.",
        "safe_2": "अनधिकृत व्यवहार दिसल्यास कार्डच्या मागील अधिकृत हेल्पलाइन नंबरवर त्वरित बँकेशी संपर्क साधा.",
    },
    "ta": {
        "hang_up": "நீங்கள் இன்னும் அழைப்பில் அல்லது வீடியோ அழைப்பில் இருந்தால் உடனே துண்டிக்கவும். எந்த உண்மையான போலீஸ், CBI, ED, TRAI அல்லது வங்கி அதிகாரியும் 'டிஜிட்டல் அரெஸ்ட்' செய்யவோ 'பாதுகாப்புக் கணக்கில்' பணம் கேட்கவோ மாட்டார்கள்.",
        "high_stop": "பணம் அனுப்ப வேண்டாம், QR கோடு ஸ்கேன் செய்ய வேண்டாம், இணைப்புகளைத் திறக்க வேண்டாம், OTP/PIN பகிர வேண்டாம்.",
        "high_remote": "யாராவது சொல்லி AnyDesk, TeamViewer, QuickSupport அல்லது RustDesk நிறுவியிருந்தால் உடனே நீக்கவும்.",
        "high_invoice": "பணம் செலுத்தும் முன் பழைய அதிகாரப்பூர்வ பதிவுகளில் உள்ள விற்பனையாளர் எண்ணை நேரடியாகத் தொடர்புகொண்டு உறுதிசெய்யவும்.",
        "high_1930": "ஏற்கனவே பணம் இழந்திருந்தால் உடனே 1930 என்ற தேசிய சைபர் குற்ற உதவி எண்ணுக்கு அழைத்து கணக்கை முடக்கவும்.",
        "high_report": "அனுப்புநரை பிளாக்/புகார் செய்து, cybercrime.gov.in மற்றும் Chakshu (sancharsaathi.gov.in) தளங்களில் புகார் அளிக்கவும்.",
        "verify_1": "இந்தச் செய்தியில் உள்ள இணைப்புகள், எண்கள் அல்லது UPI ID-ஐ நேரடியாக நம்ப வேண்டாம்.",
        "verify_2": "உங்கள் அதிகாரப்பூர்வ வங்கி/UPI செயலியை நேரடியாகத் திறந்து சரிபார்க்கவும்.",
        "verify_3": "கட்டணம் அல்லது KYC கோரிக்கையை அதிகாரப்பூர்வ வாடிக்கையாளர் சேவை மூலம் உறுதிப்படுத்தவும்.",
        "safe_1": "பொதுவான மோசடி அறிகுறிகள் இல்லை; இருப்பினும் உங்கள் அதிகாரப்பூர்வ வங்கி/UPI செயலியில் பரிவர்த்தனையைச் சரிபார்க்கவும்.",
        "safe_2": "நீங்கள் செய்யாத பரிவர்த்தனை இருந்தால் உடனே வங்கியின் அதிகாரப்பூர்வ உதவி எண்ணுக்கு அழைக்கவும்.",
    },
    "te": {
        "hang_up": "మీరు ఇంకా కాల్ లేదా వీడియో కాల్‌లో ఉంటే వెంటనే కట్ చేయండి. ఏ నిజమైన పోలీస్, CBI, ED, TRAI లేదా బ్యాంక్ అధికారి 'డిజిటల్ అరెస్ట్' చేయరు లేదా 'సేఫ్ ఖాతాకు' డబ్బు పంపమని అడగరు.",
        "high_stop": "డబ్బు పంపకండి, QR కోడ్ స్కాన్ చేయకండి, లింకులు తెరవకండి మరియు OTP/PIN ఎట్టి పరిస్థితుల్లోనూ పంచుకోకండి.",
        "high_remote": "ఎవరైనా చెప్పి AnyDesk, TeamViewer, QuickSupport లేదా RustDesk ఇన్‌స్టాల్ చేస్తే వెంటనే తొలగించండి.",
        "high_invoice": "చెల్లింపుకు ముందు పాత అధికారిక రికార్డుల్లో ఉన్న విక్రేత నంబర్‌కు నేరుగా కాల్ చేసి ధృవీకరించండి.",
        "high_1930": "ఇప్పటికే డబ్బు పోయినా లేదా వివరాలు ఇచ్చినా వెంటనే 1930 కు కాల్ చేసి మీ బ్యాంక్/UPI ఖాతాను ఫ్రీజ్ చేయించండి.",
        "high_report": "పంపినవారిని బ్లాక్ చేసి cybercrime.gov.in మరియు Chakshu (sancharsaathi.gov.in) లో ఫిర్యాదు చేయండి.",
        "verify_1": "ఈ సందేశంలోని లింకులు, ఫోన్ నంబర్లు లేదా UPI ID లపై నేరుగా చర్య తీసుకోకండి.",
        "verify_2": "మీ అధికారిక బ్యాంక్/UPI యాప్‌ను నేరుగా తెరిచి లేదా వెబ్‌సైట్‌ను స్వయంగా టైప్ చేసి తనిఖీ చేయండి.",
        "verify_3": "చెల్లింపు లేదా KYC అభ్యర్థనను అధికారిక కస్టమర్ కేర్ ద్వారా స్వతంత్రంగా నిర్ధారించుకోండి.",
        "safe_1": "సాధారణ మోసం సూచనలు కనిపించలేదు; అయినా మీ అధికారిక బ్యాంక్/UPI యాప్‌లో లావాదేవీని సరిచూసుకోండి.",
        "safe_2": "మీరు చేయని లావాదేవీ కనిపిస్తే కార్డు వెనుక ఉన్న అధికారిక నంబర్‌లో బ్యాంకును సంప్రదించండి.",
    },
    "bn": {
        "hang_up": "আপনি এখনো কল বা ভিডিও কলে থাকলে সাথে সাথে কেটে দিন। কোনো আসল পুলিশ, CBI, ED, TRAI বা ব্যাংক কর্মকর্তা 'ডিজিটাল অ্যারেস্ট' করেন না বা 'সেফ অ্যাকাউন্টে' টাকা পাঠাতে বলেন না।",
        "high_stop": "টাকা পাঠাবেন না, QR কোড স্ক্যান করবেন না, লিঙ্কে ক্লিক করবেন না এবং OTP/PIN কখনোই শেয়ার করবেন না।",
        "high_remote": "কারো কথায় AnyDesk, TeamViewer, QuickSupport বা RustDesk ইনস্টল করে থাকলে এখনই আনইনস্টল করুন।",
        "high_invoice": "টাকা দেওয়ার আগে আগের অফিসিয়াল রেকর্ড থেকে বিক্রেতার আসল নম্বরে যোগাযোগ করে নিশ্চিত করুন।",
        "high_1930": "টাকা কাটা গেলে বা তথ্য দিয়ে ফেললে সাথে সাথে ১৯৩০ (1930) হেল্পলাইনে কল করুন এবং ব্যাংক/UPI অ্যাকাউন্ট ফ্রিজ করুন।",
        "high_report": "প্রেরককে ব্লক ও রিপোর্ট করুন, cybercrime.gov.in-এ অভিযোগ করুন এবং Chakshu (sancharsaathi.gov.in)-এ সন্দেহজনক কল/SMS রিপোর্ট করুন।",
        "verify_1": "এই বার্তার লিঙ্ক, ফোন নম্বর বা UPI ID-তে সরাসরি বিশ্বাস করবেন না।",
        "verify_2": "আপনার আসল ব্যাংক/UPI অ্যাপ সরাসরি খুলে বা ওয়েবসাইট নিজে টাইপ করে যাচাই করুন।",
        "verify_3": "যেকোনো পেমেন্ট বা KYC অনুরোধ অফিসিয়াল কাস্টমার কেয়ারে আলাদাভাবে যাচাই করুন।",
        "safe_1": "পরিচিত কোনো জালিয়াতির লক্ষণ পাওয়া যায়নি; তবুও আপনার অফিসিয়াল ব্যাংক/UPI অ্যাপে লেনদেন মিলিয়ে দেখুন।",
        "safe_2": "অপরিচিত কোনো লেনদেন দেখলে কার্ডের পেছনের অফিসিয়াল নম্বরে অবিলম্বে ব্যাংকে জানান।",
    },
}

_FALLBACK_SUMMARIES: dict[str, str] = {
    "hi": "तुरंत सुरक्षा नियमों द्वारा विश्लेषित (AI सेवा अस्थायी रूप से अनुपलब्ध थी)।",
    "mr": "तात्काळ सुरक्षा नियमांद्वारे तपासले (AI सेवा तात्पुरती अनुपलब्ध होती).",
    "ta": "உடனடி பாதுகாப்பு விதிகள் மூலம் பகுப்பாய்வு செய்யப்பட்டது (AI சேவை தற்காலிகமாக கிடைக்கவில்லை).",
    "te": "తక్షణ భద్రతా నియమాల ద్వారా విశ్లేషించబడింది (AI సేవ తాత్కాలికంగా అందుబాటులో లేదు).",
    "bn": "তাৎক্ষণিক নিরাপত্তা নিয়মে বিশ্লেষণ করা হয়েছে (AI সেবা সাময়িকভাবে অনুপলব্ধ ছিল)।",
}

_FALLBACK_UNCERTAINTIES: dict[str, str] = {
    "hi": "Gemini AI निष्कर्षण अस्थायी रूप से अनुपलब्ध था, इसलिए केवल निर्धारित सुरक्षा नियम, URL पार्सिंग और GSTIN जांच चलाई गईं।",
    "mr": "Gemini AI तात्पुरते अनुपलब्ध असल्यामुळे केवळ सुरक्षा नियम, URL तपासणी आणि GSTIN पडताळणी चालवली गेली.",
    "ta": "Gemini AI தற்காலிகமாக கிடைக்காததால், பாதுகாப்பு விதிகள், URL மற்றும் GSTIN சரிபார்ப்புகள் மட்டுமே இயக்கப்பட்டன.",
    "te": "Gemini AI తాత్కాలికంగా అందుబాటులో లేనందున, భద్రతా నియమాలు, URL మరియు GSTIN తనిఖీలు మాత్రమే జరిగాయి.",
    "bn": "Gemini AI সাময়িকভাবে অনুপলব্ধ থাকায় কেবল নিরাপত্তা নিয়ম, URL ও GSTIN যাচাই চালানো হয়েছে।",
}

_FALLBACK_VERIFICATION_SUMMARIES: dict[str, str] = {
    "hi": "AI निष्कर्षण अस्थायी रूप से अनुपलब्ध रहने के कारण लाइव वेब सत्यापन छोड़ा गया।",
    "mr": "AI सेवा तात्पुरती अनुपलब्ध असल्यामुळे थेट वेब पडताळणी वगळली.",
    "ta": "AI சேவை தற்காலிகமாக கிடைக்காததால் நேரடி இணைய சரிபார்ப்பு தவிர்க்கப்பட்டது.",
    "te": "AI సేవ తాత్కాలికంగా అందుబాటులో లేనందున లైవ్ వెబ్ ధృవీకరణ నిలిపివేయబడింది.",
    "bn": "AI সেবা সাময়িকভাবে অনুপলব্ধ থাকায় লাইভ ওয়েব যাচাই বাদ দেওয়া হয়েছে।",
}

_REPORT_LABELS: dict[str, dict[str, str]] = {
    "hi": {
        "subject": "संदिग्ध वित्तीय धोखाधड़ी / फ़िशिंग रिपोर्ट",
        "type": "प्रकार: संदिग्ध डिजिटल भुगतान / फ़िशिंग / इनवॉइस / कॉल धोखाधड़ी",
        "category": "जांच श्रेणी",
        "org": "दावा की गई संस्था/भेजने वाला",
        "summary": "सारांश",
        "urls": "मिले URL",
        "upis": "मिले UPI ID",
        "phones": "मिले फोन नंबर",
        "indicators": "मिले जोखिम संकेत",
        "action": "अनुरोधित कार्रवाई: कृपया इस संदिग्ध धोखाधड़ी प्रयास की जांच और ब्लॉक करने हेतु दर्ज करें। मूल स्क्रीनशॉट, SMS हेडर, UTR/लेन-देन आईडी और बैंक स्टेटमेंट संलग्न करें।",
    },
    "mr": {
        "subject": "संशयास्पद आर्थिक फसवणूक / फिशिंग अहवाल",
        "type": "प्रकार: संशयास्पद डिजिटल पेमेंट / फिशिंग / इन्व्हॉइस / कॉल फसवणूक",
        "category": "तपासणी वर्ग",
        "org": "दावा केलेली संस्था/प्रेषक",
        "summary": "सारांश",
        "urls": "आढळलेले URL",
        "upis": "आढळलेले UPI ID",
        "phones": "आढळलेले फोन नंबर",
        "indicators": "आढळलेले जोखीम संकेत",
        "action": "विनंती केलेली कृती: कृपया हा संशयास्पद फसवणूक प्रयत्न ब्लॉक/तपासासाठी नोंदवा. मूळ स्क्रीनशॉट, SMS हेडर, UTR क्रमांक आणि बँक स्टेटमेंट जोडा.",
    },
    "ta": {
        "subject": "சந்தேகத்திற்குரிய நிதி மோசடி / ஃபிஷிங் புகார்",
        "type": "வகை: சந்தேகத்திற்குரிய டிஜிட்டல் கட்டணம் / ஃபிஷிங் / அழைப்பு மோசடி",
        "category": "ஆய்வு வகை",
        "org": "கூறப்பட்ட நிறுவனம்/அனுப்புநர்",
        "summary": "சுருக்கம்",
        "urls": "காணப்பட்ட URLகள்",
        "upis": "காணப்பட்ட UPI IDகள்",
        "phones": "காணப்பட்ட தொலைபேசி எண்கள்",
        "indicators": "கண்டறியப்பட்ட ஆபத்து அறிகுறிகள்",
        "action": "வேண்டுகோள்: இந்த மோசடி முயற்சியைத் தடுத்து விசாரிக்கப் பதிவு செய்யவும். அசல் ஸ்கிரீன்ஷாட், SMS விவரம், UTR எண் மற்றும் வங்கி அறிக்கையை இணைக்கவும்.",
    },
    "te": {
        "subject": "అనుమానాస్పద ఆర్థిక మోసం / ఫిషింగ్ నివేదిక",
        "type": "రకం: అనుమానాస్పద డిజిటల్ చెల్లింపు / ఫిషింగ్ / కాల్ మోసం",
        "category": "పరిశీలన వర్గం",
        "org": "పేర్కొన్న సంస్థ/పంపినవారు",
        "summary": "సారాంశం",
        "urls": "గుర్తించిన URLలు",
        "upis": "గుర్తించిన UPI IDలు",
        "phones": "గుర్తించిన ఫోన్ నంబర్లు",
        "indicators": "గుర్తించిన ప్రమాద సూచనలు",
        "action": "కోరిన చర్య: దయచేసి ఈ మోసపూరిత ప్రయత్నాన్ని బ్లాక్/విచారణ కోసం నమోదు చేయండి. అసలు స్క్రీన్‌షాట్, SMS వివరాలు, UTR సంఖ్య మరియు బ్యాంక్ స్టేట్‌మెంట్ జతచేయండి.",
    },
    "bn": {
        "subject": "সন্দেহজনক আর্থিক জালিয়াতি / ফিশিং রিপোর্ট",
        "type": "ধরন: সন্দেহজনক ডিজিটাল পেমেন্ট / ফিশিং / কল জালিয়াতি",
        "category": "যাচাইয়ের ধরন",
        "org": "দাবিকৃত প্রতিষ্ঠান/প্রেরক",
        "summary": "সারাংশ",
        "urls": "প্রাপ্ত URL",
        "upis": "প্রাপ্ত UPI ID",
        "phones": "প্রাপ্ত ফোন নম্বর",
        "indicators": "শনাক্ত ঝুঁকির লক্ষণ",
        "action": "অনুরোধিত পদক্ষেপ: অনুগ্রহ করে এই জালিয়াতির চেষ্টাটি ব্লক/তদন্তের জন্য নথিভুক্ত করুন। মূল স্ক্রিনশট, SMS হেডার, UTR নম্বর ও ব্যাংক স্টেটমেন্ট সংযুক্ত করুন।",
    },
}


def get_disclaimer(language: str, default_en: str) -> str:
    lang = normalize_language(language)
    return _DISCLAIMERS.get(lang, default_en)


def get_heuristic_label(risk_category: str, language: str, default_en: str) -> str:
    lang = normalize_language(language)
    return _HEURISTIC_LABELS.get(lang, {}).get(risk_category, default_en)


def get_fallback_summary(language: str, default_en: str) -> str:
    lang = normalize_language(language)
    return _FALLBACK_SUMMARIES.get(lang, default_en)


def get_fallback_uncertainty(language: str, default_en: str) -> str:
    lang = normalize_language(language)
    return _FALLBACK_UNCERTAINTIES.get(lang, default_en)


def get_fallback_verification_summary(language: str, default_en: str) -> str:
    lang = normalize_language(language)
    return _FALLBACK_VERIFICATION_SUMMARIES.get(lang, default_en)


def localize_indicators(
    indicators: list[RuleIndicator], language: str
) -> list[RuleIndicator]:
    """Translate indicator titles and explanations while keeping verbatim evidence."""
    lang = normalize_language(language)
    if lang == "en":
        return indicators
    table = _RULE_TRANSLATIONS.get(lang, {})
    localized: list[RuleIndicator] = []
    for ind in indicators:
        translated = table.get(ind.code)
        if translated is None:
            localized.append(ind)
        else:
            title, explanation = translated
            localized.append(
                ind.model_copy(update={"title": title, "explanation": explanation})
            )
    return localized


def localize_safe_signals(
    safe_signals: list[str], language: str
) -> list[str]:
    """Translate deterministic safe-signal strings while preserving matched official hosts."""
    lang = normalize_language(language)
    if lang == "en":
        return safe_signals
    table = _SAFE_SIGNALS.get(lang, {})
    localized: list[str] = []
    for sig in safe_signals:
        if sig.startswith("No OTP, PIN"):
            localized.append(table["no_cred"])
        elif sig.startswith("No remote-access"):
            localized.append(table["no_remote"])
        elif sig.startswith("Referenced domain matches official Indian allowlist"):
            match = _ALLOWLIST_HOSTS_RE.search(sig)
            hosts = match.group(1) if match else ""
            localized.append(f"{table['official_url']} ({hosts})" if hosts else table["official_url"])
        elif sig.startswith("No suspicious or lookalike links"):
            localized.append(table["no_bad_url"])
        elif sig.startswith("No coercive threat"):
            localized.append(table["no_urgency"])
        else:
            localized.append(sig)
    return localized


def localize_recommended_actions(
    risk_category: str,
    codes: set[str],
    language: str,
    default_en: list[str],
) -> list[str]:
    """Return localized actionable safety guidance."""
    lang = normalize_language(language)
    if lang == "en":
        return default_en
    t = _ACTIONS.get(lang)
    if t is None:
        return default_en
    actions: list[str] = []
    if risk_category == "HIGH_RISK":
        if "vishing_coercion_or_impersonation" in codes:
            actions.append(t["hang_up"])
        actions.append(t["high_stop"])
        if "remote_access_app_request" in codes:
            actions.append(t["high_remote"])
        if "invoice_gst_and_math_mismatch" in codes or "beneficiary_mismatch" in codes:
            actions.append(t["high_invoice"])
        actions.append(t["high_1930"])
        actions.append(t["high_report"])
    elif risk_category == "VERIFY_INDEPENDENTLY":
        actions.extend([t["verify_1"], t["verify_2"], t["verify_3"]])
    else:
        actions.extend([t["safe_1"], t["safe_2"]])
    return actions


def localize_report_draft(
    draft: IncidentReportDraft | None,
    *,
    risk_category: str,
    org: str,
    summary: str,
    urls: str,
    upis: str,
    phones: str,
    indicator_lines: str,
    language: str,
) -> IncidentReportDraft | None:
    """Localize 1930 incident report draft labels while preserving exact identifiers."""
    if draft is None:
        return None
    lang = normalize_language(language)
    if lang == "en":
        return draft
    lbl = _REPORT_LABELS.get(lang)
    if lbl is None:
        return draft
    body = (
        f"{lbl['type']}\n"
        f"{lbl['category']}: {risk_category}\n"
        f"{lbl['org']}: {org}\n"
        f"{lbl['summary']}: {summary}\n"
        f"{lbl['urls']}: {urls}\n"
        f"{lbl['upis']}: {upis}\n"
        f"{lbl['phones']}: {phones}\n\n"
        f"{lbl['indicators']}:\n"
        f"{indicator_lines}\n\n"
        f"{lbl['action']}"
    )
    return IncidentReportDraft(
        helpline="1930 / cybercrime.gov.in",
        subject=f"{lbl['subject']} ({org})",
        body=body,
    )

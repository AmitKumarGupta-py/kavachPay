import type { SampleScenario } from "../types";

export const SAMPLE_SCENARIOS: SampleScenario[] = [
  {
    id: "upi-pin-receive",
    label: "UPI PIN / QR Receive Trap",
    badge: "UPI Scam",
    verificationRecommended: false,
    content:
      "Hi bro I am sending Rs 12,000 advance for the sofa on OLX. Scan this QR code and enter your UPI PIN to receive the amount immediately.",
    localizedContent: {
      hinglish:
        "Bhai OLX sofa ke liye ₹12,000 advance bhej raha hoon. Ye QR scan karo aur UPI PIN dalo paise milenge turant.",
      hi: "नमस्ते, मैं OLX पर सोफे के लिए ₹12,000 एडवांस भेज रहा हूँ। पैसे प्राप्त करने के लिए यह QR कोड स्कैन करें और अपना UPI PIN डालें।",
      mr: "नमस्कार, मी OLX सोफ्यासाठी ₹12,000 अ‍ॅडव्हान्स पाठवत आहे. पैसे मिळवण्यासाठी हा QR कोड स्कॅन करून तुमचा UPI PIN टाका.",
      ta: "வணக்கம், OLX சோபாவிற்கு ₹12,000 முன்பணம் அனுப்புகிறேன். பணம் பெற இந்த QR கோடை ஸ்கேன் செய்து UPI PIN உள்ளிடவும்.",
      te: "నమస్కారం, OLX సోఫా కోసం ₹12,000 అడ్వాన్స్ పంపుతున్నాను. డబ్బు పొందడానికి ఈ QR కోడ్ స్కాన్ చేసి UPI PIN నమోదు చేయండి.",
      bn: "নমস্কার, OLX সোফার জন্য ₹12,000 অগ্রিম পাঠাচ্ছি। টাকা পেতে এই QR কোড স্ক্যান করে আপনার UPI PIN দিন।",
    },
  },
  {
    id: "sbi-kyc-phishing",
    label: "Fake Bank KYC Phishing SMS",
    badge: "Phishing",
    verificationRecommended: true,
    content:
      "URGENT: Dear SBI customer your YONO KYC expires in 2 hours! Update PAN now at http://sbi-kyc-verify88.xyz/update or account will be frozen.",
    localizedContent: {
      hinglish:
        "URGENT: SBI customer aapka YONO KYC 2 ghante mein band hone wala hai! PAN update karein http://sbi-kyc-verify88.xyz/update par.",
      hi: "जरूरी: प्रिय SBI ग्राहक, आपका YONO KYC 2 घंटे में समाप्त हो रहा है! खाता बंद होने से बचाने के लिए http://sbi-kyc-verify88.xyz/update पर PAN अपडेट करें।",
      mr: "तात्काळ: प्रिय SBI ग्राहक, तुमचे YONO KYC 2 तासांत बंद होईल! http://sbi-kyc-verify88.xyz/update वर PAN अपडेट करा.",
      ta: "அவசரம்: SBI வாடிக்கையாளரே, உங்கள் YONO KYC 2 மணி நேரத்தில் காலாவதியாகிறது! http://sbi-kyc-verify88.xyz/update இல் புதுப்பிக்கவும்.",
      te: "అత్యవసరం: SBI ఖాతాదారుడా, మీ YONO KYC 2 గంటల్లో ముగుస్తుంది! http://sbi-kyc-verify88.xyz/update లో PAN అప్‌డేట్ చేయండి.",
      bn: "জরুরি: প্রিয় SBI গ্রাহক, আপনার YONO KYC ২ ঘণ্টায় শেষ হবে! http://sbi-kyc-verify88.xyz/update-এ PAN আপডেট করুন।",
    },
  },
  {
    id: "digital-arrest-vishing",
    label: "TRAI / CBI 'Digital Arrest' Call",
    badge: "Voice Phishing",
    verificationRecommended: false,
    content:
      "Automated TRAI call: Your mobile number will be disconnected in 2 hours. Press 1 now to speak to officer. Officer: This is Mumbai Police CBI cyber cell. Your Aadhaar is linked to a money laundering parcel. You are under digital arrest — do not disconnect the video call, don't tell your family, and transfer ₹50,000 to RBI verification account immediately.",
    localizedContent: {
      hinglish:
        "TRAI call: Aapka number 2 ghante mein band hoga. Mumbai Police CBI se bol raha hoon, aap Digital Arrest mein hain — phone mat kaatna, kisi ko mat batana, aur ₹50,000 RBI safe account mein transfer karo.",
      hi: "यह मुंबई पुलिस CBI साइबर सेल है। आपका आधार मनी लॉन्ड्रिंग पार्सल से जुड़ा है। आप डिजिटल अरेस्ट में हैं — फोन मत काटना, किसी को मत बताना और ₹50,000 तुरंत सेफ/RBI अकाउंट में ट्रांसफर करें।",
      mr: "मी मुंबई पोलीस CBI मधून बोलत आहे. तुम्ही डिजिटल अरेस्ट मध्ये आहात — कॉल कट करू नका, कोणालाही सांगू नका आणि ₹50,000 सुरक्षित खात्यात पाठवा.",
      ta: "நான் மும்பை போலீஸ் CBI அதிகாரி. நீங்கள் டிஜிட்டல் அரெஸ்ட் செய்யப்பட்டீர்கள் — அழைப்பைத் துண்டிக்க வேண்டாம், யாருக்கும் சொல்ல வேண்டாம், ₹50,000 RBI பாதுகாப்புக் கணக்கில் அனுப்பவும்.",
      te: "నేను ముంబై పోలీస్ CBI అధికారిని. మీరు డిజిటల్ అరెస్ట్‌లో ఉన్నారు — కాల్ కట్ చేయవద్దు, ఎవరికీ చెప్పవద్దు, ₹50,000 RBI సేఫ్ ఖాతాకు పంపండి.",
      bn: "আমি মুম্বাই পুলিশ CBI থেকে বলছি। আপনি ডিজিটাল অ্যারেস্ট আছেন — কল কাটবেন না, কাউকে বলবেন না এবং ₹50,000 RBI সেফ অ্যাকাউন্টে পাঠান।",
    },
  },
  {
    id: "doctored-invoice",
    label: "Doctored Vendor Invoice",
    badge: "Invoice Fraud",
    verificationRecommended: true,
    content:
      "TAX INVOICE #INV-409 | Apex Tech Solutions | GSTIN: 27ABCDE1234F1Z | Web Design: ₹10,000 + Server Setup: ₹5,000 | Subtotal: ₹15,000 | GST (18%): ₹4,500 | Grand Total: ₹21,500 | Pay urgently to personal UPI: rahul.vendor99@okaxis",
  },
  {
    id: "legit-bank-alert",
    label: "Legitimate Bank Alert (Safe)",
    badge: "Safe Control",
    verificationRecommended: true,
    content:
      "Alert: INR 1,250.00 debited from A/c XX4821 on 12-Dec-26 via UPI to ZOMATO. Ref 634712908112. If not done by you, call 1800-11-1109 or visit sbi.co.in.",
  },
];

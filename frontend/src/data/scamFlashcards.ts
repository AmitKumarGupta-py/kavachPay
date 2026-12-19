/** Bite-sized 60-second Indian scam awareness flashcards for families. */

export interface ScamFlashcard {
  id: string;
  title: string;
  badge: string;
  hook: string;
  goldenRule: string;
}

export const SCAM_FLASHCARDS: ScamFlashcard[] = [
  {
    id: "digital-arrest",
    title: "Digital Arrest Video Call",
    badge: "Vishing",
    hook: "Caller claims Mumbai Police/CBI/TRAI says your Aadhaar is linked to drugs and tells you not to hang up or tell family.",
    goldenRule: "Police never arrest or interrogate people on WhatsApp/Skype video calls. Hang up immediately and call 1930.",
  },
  {
    id: "olx-qr",
    title: "OLX / Marketplace QR Trap",
    badge: "UPI Scam",
    hook: "Buyer agrees instantly with no bargaining and sends a QR code saying 'Scan and enter UPI PIN to receive your advance.'",
    goldenRule: "UPI PIN ONLY sends money OUT of your account. Never scan a QR or enter PIN to receive money or refunds.",
  },
  {
    id: "electricity-apk",
    title: "Electricity Bill / Challan .APK",
    badge: "Malware",
    hook: "SMS from a 10-digit personal number warns power will be cut tonight and sends a WhatsApp `.apk` file to 'pay ₹10'.",
    goldenRule: "Never install `.apk` files from WhatsApp or SMS — they read your SMS OTPs silently. Check bills in official apps only.",
  },
  {
    id: "prepaid-task",
    title: "VIP Trading / Telegram Task",
    badge: "Investment",
    hook: "Offers ₹2,000/day for liking videos or 'guaranteed daily IPO profit', pays ₹150 first, then asks for 'deposit to unlock'.",
    goldenRule: "Guaranteed high daily returns don't exist. Walk away the moment anyone asks for a prepaid deposit to withdraw earnings.",
  },
  {
    id: "fake-helpline",
    title: "Fake Google-Ad Customer Care",
    badge: "Impersonation",
    hook: "You search a bank's phone number on Google, call a top ad result, and they ask you to install AnyDesk/QuickSupport.",
    goldenRule: "Only use numbers from the back of your card or the bank's official `.bank.in` site (or inside KavachPay AI's Recovery Guide).",
  },
];

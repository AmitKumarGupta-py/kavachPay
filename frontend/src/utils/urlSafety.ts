/** Client-side URL validation, official-domain checks, and link defanging helpers. */

const OFFICIAL_EXACT_OR_SUFFIX_DOMAINS: readonly string[] = [
  "bank.in",
  "gov.in",
  "nic.in",
  "sbi.co.in",
  "onlinesbi.sbi",
  "hdfcbank.com",
  "icicibank.com",
  "axisbank.com",
  "kotak.com",
  "kotak811.com",
  "pnbindia.in",
  "bankofbaroda.in",
  "bankofindia.co.in",
  "indianbank.in",
  "canarabank.com",
  "unionbankofindia.co.in",
  "idfcfirstbank.com",
  "indusind.com",
  "yesbank.in",
  "federalbank.co.in",
  "paytm.com",
  "phonepe.com",
  "pay.google.com",
  "bhimupi.org.in",
  "razorpay.com",
  "bharatpe.com",
  "npci.org.in",
  "rbi.org.in",
  "irctc.co.in",
];

export interface ParsedSafeUrl {
  safe: boolean;
  hostname: string;
}

export function parseSafeHttpUrl(rawUrl: string): ParsedSafeUrl {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { safe: false, hostname: "" };
    }
    if (!parsed.hostname || parsed.username || parsed.password) {
      return { safe: false, hostname: "" };
    }
    return { safe: true, hostname: parsed.hostname.toLowerCase() };
  } catch {
    return { safe: false, hostname: "" };
  }
}

export function isOfficialIndianHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  if (!host || host.includes("xn--")) return false;
  for (let i = 0; i < host.length; i += 1) {
    if (host.charCodeAt(i) > 127) return false;
  }
  return OFFICIAL_EXACT_OR_SUFFIX_DOMAINS.some(
    (allowed) => host === allowed || host.endsWith(`.${allowed}`)
  );
}

/** Defang a single HTTP/HTTPS URL so chat/email apps do not turn it clickable. */
export function defangUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  const match = trimmed.match(/^(https?):\/\/([^/?#\s]+)(.*)$/i);
  if (!match) {
    return trimmed.replace(/\./g, "[.]");
  }
  const scheme = match[1].toLowerCase() === "https" ? "hxxps" : "hxxp";
  const host = match[2].replace(/\./g, "[.]");
  const rest = match[3] ?? "";
  return `${scheme}://${host}${rest}`;
}

/** Defang HTTP/HTTPS links inside arbitrary alert/report text without altering normal punctuation. */
export function defangUrlsInText(text: string): string {
  return text.replace(/https?:\/\/[^\s"'<>),\]]+/gi, (match) => {
    const trailing = match.match(/[.,;!?]+$/)?.[0] ?? "";
    const core = trailing ? match.slice(0, -trailing.length) : match;
    return `${defangUrl(core)}${trailing}`;
  });
}

/** Redact long digit sequences (account/UTR/phone/OTP) before writing short labels to session history. */
export function redactDigitsForHistory(label: string): string {
  return label
    .replace(/\b(?:\d[\s-]?){6,}\d\b/g, "[••••]")
    .replace(/\b[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9]{2,32}\b/g, "[upi-id]");
}

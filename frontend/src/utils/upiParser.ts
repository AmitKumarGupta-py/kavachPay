/** Pure-TS parser for upi://pay, upi://collect, and upi://mandate links. */

export interface ParsedUpiLink {
  raw: string;
  kind: "pay" | "collect" | "mandate";
  payee: string;
  payeeName: string;
  amount: string;
  note: string;
  deceptive: boolean;
}

const DECEPTIVE_KEYWORDS = [
  "refund",
  "receive",
  "cashback",
  "kyc",
  "reward",
  "prize",
  "credit",
  "claim",
  "lottery",
];

export function parseUpiLink(rawUrl: string): ParsedUpiLink | null {
  const cleaned = rawUrl.replace(/&amp;/gi, "&").trim().replace(/[.,;!?"')]+$/, "");
  const match = cleaned.match(/^upi:\/\/(pay|collect|mandate)\?(.+)$/i);
  if (!match) return null;
  const kind = match[1].toLowerCase() as "pay" | "collect" | "mandate";
  const params = new URLSearchParams(match[2]);
  const payee = (params.get("pa") ?? "").trim() || "unknown";
  const payeeName = (params.get("pn") ?? "").trim();
  const amount = (params.get("am") ?? "").trim();
  const note = (params.get("tn") ?? "").trim();
  const combined = `${payeeName} ${note}`.toLowerCase();
  const deceptive = DECEPTIVE_KEYWORDS.some((kw) => combined.includes(kw));
  return { raw: cleaned, kind, payee, payeeName, amount, note, deceptive };
}

export function extractUpiLinks(texts: string[]): ParsedUpiLink[] {
  const seen = new Set<string>();
  const links: ParsedUpiLink[] = [];
  for (const text of texts) {
    if (!text) continue;
    const unescaped = text.replace(/&amp;/gi, "&");
    const matches = unescaped.match(/upi:\/\/(?:pay|collect|mandate)\?[^\s<>"')\]]+/gi) ?? [];
    for (const m of matches) {
      const parsed = parseUpiLink(m);
      if (parsed && !seen.has(parsed.raw)) {
        seen.add(parsed.raw);
        links.push(parsed);
      }
    }
  }
  return links;
}

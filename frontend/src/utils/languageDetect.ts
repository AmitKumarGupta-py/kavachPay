import type { AppLanguage } from "../i18n";

/** Fast offline Unicode-block detector to suggest switching explanation language. */
export function detectInputLanguage(text: string): AppLanguage | null {
  if (!text || text.trim().length < 4) return null;
  const counts: Record<string, number> = {
    devanagari: 0,
    bengali: 0,
    gujarati: 0,
    gurmukhi: 0,
    odia: 0,
    tamil: 0,
    telugu: 0,
    kannada: 0,
    malayalam: 0,
    arabic: 0,
  };
  for (let i = 0; i < text.length; i += 1) {
    const cp = text.charCodeAt(i);
    if (cp >= 0x0900 && cp <= 0x097f) counts.devanagari += 1;
    else if (cp >= 0x0980 && cp <= 0x09ff) counts.bengali += 1;
    else if (cp >= 0x0a00 && cp <= 0x0a7f) counts.gurmukhi += 1;
    else if (cp >= 0x0a80 && cp <= 0x0aff) counts.gujarati += 1;
    else if (cp >= 0x0b00 && cp <= 0x0b7f) counts.odia += 1;
    else if (cp >= 0x0b80 && cp <= 0x0bff) counts.tamil += 1;
    else if (cp >= 0x0c00 && cp <= 0x0c7f) counts.telugu += 1;
    else if (cp >= 0x0c80 && cp <= 0x0cff) counts.kannada += 1;
    else if (cp >= 0x0d00 && cp <= 0x0d7f) counts.malayalam += 1;
    else if (cp >= 0x0600 && cp <= 0x06ff) counts.arabic += 1;
  }

  let bestScript = "";
  let bestCount = 0;
  for (const [script, count] of Object.entries(counts)) {
    if (count > bestCount) {
      bestCount = count;
      bestScript = script;
    }
  }
  if (bestCount < 3) return null;
  if (bestScript === "devanagari") {
    const marathiHints = ["ळ", "आहे", "आहेत", "तुमचे", "तुम्ही", "करा", "नका", "नाही"];
    return marathiHints.some((tok) => text.includes(tok)) ? "mr" : "hi";
  }
  if (bestScript === "bengali") {
    return text.includes("ৰ") || text.includes("ৱ") ? "as" : "bn";
  }
  const map: Record<string, AppLanguage> = {
    gujarati: "gu",
    gurmukhi: "pa",
    odia: "or",
    tamil: "ta",
    telugu: "te",
    kannada: "kn",
    malayalam: "ml",
    arabic: "ur",
  };
  return map[bestScript] ?? null;
}

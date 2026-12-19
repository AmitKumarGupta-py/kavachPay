import type { AnalysisResponse } from "../types";
import { defangUrlsInText } from "./urlSafety";

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

/** Generate a shareable PNG Family Scam-Alert Poster locally using HTML Canvas (never uploaded). */
export function downloadAlertPosterPng(
  result: AnalysisResponse,
  headline: string,
  actionLine: string
): void {
  const width = 1080;
  const height = 640;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const palette =
    result.risk_category === "HIGH_RISK"
      ? { bg: "#fff1f2", bar: "#be123c", accent: "#9f1239", chip: "#fecdd3" }
      : result.risk_category === "VERIFY_INDEPENDENTLY"
      ? { bg: "#fffbeb", bar: "#d97706", accent: "#92400e", chip: "#fde68a" }
      : { bg: "#ecfdf5", bar: "#059669", accent: "#065f46", chip: "#a7f3d0" };

  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = palette.bar;
  ctx.fillRect(0, 0, width, 128);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 28px system-ui, -apple-system, sans-serif";
  ctx.fillText("KavachPay AI — Family Safety Alert", 48, 52);

  ctx.font = "bold 36px system-ui, -apple-system, sans-serif";
  ctx.fillText(headline.slice(0, 48), 48, 102);

  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 26px system-ui, -apple-system, sans-serif";
  const summaryLines = wrapTextLines(ctx, defangUrlsInText(result.summary), width - 96, 3);
  let y = 190;
  for (const line of summaryLines) {
    ctx.fillText(line, 48, y);
    y += 38;
  }

  y += 18;
  ctx.fillStyle = palette.accent;
  ctx.font = "bold 22px system-ui, -apple-system, sans-serif";
  ctx.fillText(
    result.indicators.length > 0
      ? `Top Red Flags (${result.indicators.length}):`
      : "Checks Passed:",
    48,
    y
  );
  y += 36;

  ctx.fillStyle = "#1e293b";
  ctx.font = "22px system-ui, -apple-system, sans-serif";
  const bullets =
    result.indicators.length > 0
      ? result.indicators.slice(0, 3).map((i) => `• [${i.severity.toUpperCase()}] ${i.title}`)
      : result.safe_signals.slice(0, 3).map((s) => `✓ ${s}`);
  for (const b of bullets) {
    ctx.fillText(b.slice(0, 68), 58, y);
    y += 34;
  }

  // Action box
  ctx.fillStyle = palette.chip;
  ctx.fillRect(48, 430, width - 96, 106);
  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 24px system-ui, -apple-system, sans-serif";
  const actionLines = wrapTextLines(ctx, actionLine, width - 136, 2);
  actionLines.forEach((line, idx) => {
    ctx.fillText(line, 68, 474 + idx * 34);
  });

  // Footer
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, height - 68, width, 68);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 24px system-ui, -apple-system, sans-serif";
  ctx.fillText("Emergency: Call 1930  •  cybercrime.gov.in  •  Never share OTP / UPI PIN", 48, height - 25);

  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = `kavachpay-alert-${result.analysis_id.slice(0, 8)}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

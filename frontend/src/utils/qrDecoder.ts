import jsQR from "jsqr";

interface BarcodeDetectorLike {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
}
type BarcodeDetectorCtor = new (opts?: { formats?: string[] }) => BarcodeDetectorLike;

function decodeWithJsQrCanvas(bitmap: ImageBitmap): string | null {
  const maxDim = 1024;
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height, 1));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(bitmap, 0, 0, width, height);
  const imgData = ctx.getImageData(0, 0, width, height);
  const code = jsQR(imgData.data, width, height, { inversionAttempts: "attemptBoth" });
  return code?.data?.trim() || null;
}

/** Universal offline QR decoder: native BarcodeDetector (Chrome/Edge/Android) + jsQR fallback (Firefox/Safari). */
export async function decodeQrFromImageFile(file: File): Promise<string[]> {
  if (typeof window === "undefined" || !file.type.startsWith("image/")) {
    return [];
  }
  if (typeof createImageBitmap !== "function") {
    return [];
  }
  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(file);
    const values: string[] = [];
    const seen = new Set<string>();

    const Ctor = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor })
      .BarcodeDetector;
    if (Ctor) {
      try {
        const detector = new Ctor({ formats: ["qr_code"] });
        const results = await detector.detect(bitmap);
        for (const item of results) {
          const val = (item.rawValue ?? "").trim();
          if (val && !seen.has(val)) {
            seen.add(val);
            values.push(val.slice(0, 1000));
          }
        }
      } catch {
        // Fall through to jsQR
      }
    }

    if (values.length === 0) {
      const fallbackVal = decodeWithJsQrCanvas(bitmap);
      if (fallbackVal && !seen.has(fallbackVal)) {
        values.push(fallbackVal.slice(0, 1000));
      }
    }
    return values.slice(0, 5);
  } catch {
    return [];
  } finally {
    bitmap?.close();
  }
}

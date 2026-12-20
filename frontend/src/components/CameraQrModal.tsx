import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { Camera, X, AlertCircle } from "lucide-react";

interface CameraQrModalProps {
  open: boolean;
  onClose: () => void;
  onDetected: (payload: string) => void;
}

export function CameraQrModal({ open, onClose, onDetected }: CameraQrModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [camError, setCamError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return undefined;
    let active = true;
    let rafId = 0;
    let stream: MediaStream | null = null;
    setCamError(null);

    const stopAll = () => {
      if (rafId) cancelAnimationFrame(rafId);
      stream?.getTracks().forEach((t) => t.stop());
      stream = null;
    };

    const start = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCamError("Camera access is not available in this browser.");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
          audio: false,
        });
        if (!active) {
          stopAll();
          return;
        }
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();

        const scanFrame = () => {
          if (!active || !videoRef.current || !canvasRef.current) return;
          const v = videoRef.current;
          const c = canvasRef.current;
          if (v.readyState === v.HAVE_ENOUGH_DATA && v.videoWidth > 0) {
            c.width = v.videoWidth;
            c.height = v.videoHeight;
            const ctx = c.getContext("2d", { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(v, 0, 0, c.width, c.height);
              const imgData = ctx.getImageData(0, 0, c.width, c.height);
              const code = jsQR(imgData.data, imgData.width, imgData.height);
              if (code?.data?.trim()) {
                const payload = code.data.trim().slice(0, 1000);
                stopAll();
                onDetected(payload);
                onClose();
                return;
              }
            }
          }
          rafId = requestAnimationFrame(scanFrame);
        };
        rafId = requestAnimationFrame(scanFrame);
      } catch {
        if (active) {
          setCamError("Camera permission denied or unavailable. You can upload a QR screenshot instead.");
        }
      }
    };

    void start();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      active = false;
      window.removeEventListener("keydown", onKey);
      stopAll();
    };
  }, [open, onClose, onDetected]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#061826]/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Offline Camera QR Inspector"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white overflow-hidden shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between kavach-modal-header text-white px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Camera className="h-4 w-4 text-teal-300" />
            <span>Safe QR Inspector (Never Opens Link)</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg bg-white/10 hover:bg-white/20 p-1"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          {camError ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{camError}</span>
            </div>
          ) : (
            <div className="relative rounded-xl overflow-hidden bg-slate-950 aspect-square">
              <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
              <div className="pointer-events-none absolute inset-10 border-2 border-emerald-400/90 rounded-2xl shadow-[0_0_0_9999px_rgba(15,23,42,0.45)]" />
              <canvas ref={canvasRef} className="hidden" />
            </div>
          )}
          <p className="text-xs text-slate-600 text-center">
            Point at a QR code to read its exact payee/URL safely offline — KavachPay never opens or pays it.
          </p>
        </div>
      </div>
    </div>
  );
}

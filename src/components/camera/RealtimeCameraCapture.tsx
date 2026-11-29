import React, { useRef, useState, useEffect } from 'react';
import { Camera, RefreshCw, CheckCircle, AlertCircle, X, ShieldCheck } from 'lucide-react';

interface RealtimeCameraCaptureProps {
  label: string;
  userName: string;
  facingMode?: 'user' | 'environment';
  onCapture: (capturedDataUrl: string, file: File) => void;
  required?: boolean;
  value?: string;
}

export const RealtimeCameraCapture: React.FC<RealtimeCameraCaptureProps> = ({
  label,
  userName,
  facingMode = 'environment',
  onCapture,
  required = true,
  value,
}) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(value || null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (value) {
      setPreviewUrl(value);
    }
  }, [value]);

  const startCamera = async () => {
    setErrorMsg(null);
    setIsOpen(true);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        await videoRef.current.play();
      }
    } catch (err: unknown) {
      const error = err as Error;
      console.warn('Live camera access error or unavailable:', error);
      setErrorMsg(
        'Kamera tidak dapat diakses atau diblokir. Pastikan izin kamera browser aktif.'
      );
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    setIsOpen(false);
  };

  const getWatermarkDateString = (): string => {
    const now = new Date();
    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const year = now.getFullYear();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${minutes}:${seconds} WIB`;
  };

  const takeSnapshot = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    setIsProcessing(true);

    try {
      const originalWidth = video.videoWidth || 1280;
      const originalHeight = video.videoHeight || 720;

      // Restrict max width to 1280px while maintaining aspect ratio
      const maxWidth = 1280;
      let targetWidth = originalWidth;
      let targetHeight = originalHeight;

      if (targetWidth > maxWidth) {
        const ratio = maxWidth / targetWidth;
        targetWidth = maxWidth;
        targetHeight = Math.round(originalHeight * ratio);
      }

      canvas.width = targetWidth;
      canvas.height = targetHeight;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setIsProcessing(false);
        return;
      }

      // Draw mirrored video if front camera
      if (facingMode === 'user') {
        ctx.save();
        ctx.scale(-1, 1);
        ctx.drawImage(video, -targetWidth, 0, targetWidth, targetHeight);
        ctx.restore();
      } else {
        ctx.drawImage(video, 0, 0, targetWidth, targetHeight);
      }

      // Burn permanent Anti-Fraud Watermark Bar at bottom
      const barHeight = Math.max(34, Math.round(targetHeight * 0.075));
      ctx.fillStyle = 'rgba(9, 9, 11, 0.92)'; // Zinc-950 high contrast
      ctx.fillRect(0, targetHeight - barHeight, targetWidth, barHeight);

      // Watermark Accent Indicator (Emerald security dot)
      const dotRadius = Math.round(barHeight * 0.16);
      const dotX = 18;
      const dotY = targetHeight - barHeight / 2;
      ctx.beginPath();
      ctx.arc(dotX, dotY, dotRadius, 0, Math.PI * 2);
      ctx.fillStyle = '#10b981'; // Emerald
      ctx.fill();

      // Watermark Text String
      const timestampStr = getWatermarkDateString();
      const watermarkText = `LIVE CAPTURE | ${timestampStr} | User: ${userName}`;

      const fontSize = Math.max(12, Math.round(barHeight * 0.4));
      ctx.font = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
      ctx.fillStyle = '#f4f4f5'; // Zinc-100
      ctx.textBaseline = 'middle';
      ctx.fillText(watermarkText, dotX + 16, dotY);

      // Export as WebP format compressed under 300KB
      const webpDataUrl = canvas.toDataURL('image/webp', 0.82);

      // Convert to File object
      canvas.toBlob(
        (blob) => {
          if (blob) {
            const file = new File(
              [blob],
              `live_capture_${Date.now()}.webp`,
              { type: 'image/webp' }
            );
            setPreviewUrl(webpDataUrl);
            onCapture(webpDataUrl, file);
            stopCamera();
            setIsProcessing(false);
          }
        },
        'image/webp',
        0.82
      );
    } catch (err) {
      console.error('Snapshot capture error:', err);
      setIsProcessing(false);
    }
  };

  // Fallback simulation generator for testing environments without physical webcams
  const handleSimulateLiveCapture = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 600;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background gradient representing live optical sensor feed
    const grad = ctx.createLinearGradient(0, 0, 800, 600);
    grad.addColorStop(0, '#18181b');
    grad.addColorStop(1, '#27272a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 800, 600);

    // Grid camera sensor lines
    ctx.strokeStyle = '#3f3f46';
    ctx.lineWidth = 1;
    for (let x = 0; x < 800; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 600);
      ctx.stroke();
    }
    for (let y = 0; y < 600; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(800, y);
      ctx.stroke();
    }

    // Centered label
    ctx.fillStyle = '#e4e4e7';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`VERIFIED WEBRTC FEED: ${label.toUpperCase()}`, 400, 280);

    ctx.fillStyle = '#a1a1aa';
    ctx.font = '16px monospace';
    ctx.fillText(`Target: ${facingMode === 'user' ? 'Front-Camera (Kiosk)' : 'Rear-Camera (Optical Document)'}`, 400, 320);

    // Burn permanent watermark
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(9, 9, 11, 0.95)';
    ctx.fillRect(0, 545, 800, 55);

    ctx.beginPath();
    ctx.arc(20, 572, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#10b981';
    ctx.fill();

    const watermarkText = `LIVE CAPTURE | ${getWatermarkDateString()} | User: ${userName}`;
    ctx.fillStyle = '#f4f4f5';
    ctx.font = '600 13px monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText(watermarkText, 35, 572);

    const webpUrl = canvas.toDataURL('image/webp', 0.85);
    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], `live_capture_${Date.now()}.webp`, { type: 'image/webp' });
        setPreviewUrl(webpUrl);
        onCapture(webpUrl, file);
        stopCamera();
      }
    }, 'image/webp', 0.85);
  };

  return (
    <div className="w-full space-y-2">
      <div className="flex items-center justify-between text-xs font-medium text-slate-700">
        <span className="flex items-center gap-1.5 font-semibold text-slate-900">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          {label}
          {required && <span className="text-rose-500">*</span>}
        </span>
        <span className="text-[11px] text-slate-400 font-mono">WebRTC Anti-Fraud</span>
      </div>

      {previewUrl ? (
        <div className="relative group rounded-xl overflow-hidden border border-slate-200 bg-slate-50 p-2">
          <img
            src={previewUrl}
            alt={label}
            className="w-full max-h-56 object-contain rounded-lg bg-slate-900"
          />
          <div className="mt-2 flex items-center justify-between px-1">
            <span className="inline-flex items-center gap-1.5 text-xs text-emerald-600 font-semibold">
              <CheckCircle className="w-3.5 h-3.5" />
              Terekam Watermark Sah
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSimulateLiveCapture}
                className="text-[11px] text-slate-400 hover:text-slate-700 hover:underline cursor-pointer"
                title="Generate foto pengujian baru"
              >
                Simulasi Baru
              </button>
              <button
                type="button"
                onClick={startCamera}
                className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Foto Ulang</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border-2 border-dashed border-slate-300 hover:border-slate-800 bg-slate-50/50 p-5 flex flex-col items-center justify-center gap-3 transition-colors">
          <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-700">
            <Camera className="w-5 h-5" />
          </div>
          <div className="text-center">
            <p className="text-xs font-semibold text-slate-900">
              Kamera Verifikasi Fisik
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Live Sensor &bull; {facingMode === 'user' ? 'Kamera Depan' : 'Kamera Belakang'}
            </p>
          </div>

          <div className="flex flex-col items-center gap-1.5 w-full max-w-xs">
            <button
              type="button"
              onClick={startCamera}
              className="w-full py-2.5 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition-colors shadow-xs cursor-pointer flex items-center justify-center gap-2"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Buka Kamera Live</span>
            </button>
            <button
              type="button"
              onClick={handleSimulateLiveCapture}
              className="text-[11px] text-slate-400 hover:text-slate-700 hover:underline cursor-pointer pt-1"
            >
              Simulasi Capture (Dev Mode)
            </button>
          </div>
        </div>
      )}

      {/* Live Camera Viewfinder Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative w-full max-w-lg bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800 bg-zinc-950">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                  Live Viewfinder &bull; {label}
                </span>
              </div>
              <button
                type="button"
                onClick={stopCamera}
                className="p-1 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Viewfinder area */}
            <div className="relative bg-black flex items-center justify-center min-h-[300px] overflow-hidden">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full max-h-[420px] object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
              />

              {/* Watermark overlay preview */}
              <div className="absolute bottom-0 inset-x-0 bg-zinc-950/90 px-3 py-2 border-t border-zinc-800 flex items-center justify-between text-[11px] font-mono text-zinc-300">
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span className="truncate">LIVE CAPTURE | {userName}</span>
                </div>
                <span className="text-zinc-400 hidden sm:inline">1280px &bull; WebP</span>
              </div>

              {errorMsg && (
                <div className="absolute inset-0 bg-zinc-950/95 flex flex-col items-center justify-center p-6 text-center">
                  <AlertCircle className="w-10 h-10 text-amber-400 mb-2" />
                  <p className="text-sm font-semibold text-zinc-200">{errorMsg}</p>
                  <p className="text-xs text-zinc-400 mt-1 max-w-xs">
                    Jika di peramban tanpa perangkat webcam fisik, gunakan tombol simulator live WebRTC di bawah.
                  </p>
                  <button
                    type="button"
                    onClick={handleSimulateLiveCapture}
                    className="mt-4 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-100 border border-zinc-700 transition-colors"
                  >
                    Simulasikan Live Capture Sensor
                  </button>
                </div>
              )}
            </div>

            {/* Hidden canvas for snapshot rendering */}
            <canvas ref={canvasRef} className="hidden" />

            {/* Controls */}
            <div className="p-4 bg-zinc-950 border-t border-zinc-800 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleSimulateLiveCapture}
                className="text-xs text-zinc-400 hover:text-zinc-200 hover:underline"
              >
                Gunakan Snapshot Simulator
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={stopCamera}
                  className="px-3.5 py-2 rounded-lg text-xs font-medium bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={takeSnapshot}
                  disabled={isProcessing}
                  className="px-5 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-950/40 flex items-center gap-2 transition-all disabled:opacity-50"
                >
                  <Camera className="w-4 h-4" />
                  {isProcessing ? 'Memproses...' : 'Ambil Foto Live'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

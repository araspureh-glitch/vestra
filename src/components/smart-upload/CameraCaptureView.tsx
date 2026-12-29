import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Check, RefreshCw, RotateCcw, Upload } from 'lucide-react';

interface CameraCaptureViewProps {
  onConfirmCapture: (blob: Blob, previewUrl: string) => void;
  onFallbackGallery: () => void;
  onBack: () => void;
}

type CameraStatus = 'initializing' | 'ready' | 'captured' | 'denied' | 'unsupported';

export const CameraCaptureView: React.FC<CameraCaptureViewProps> = ({
  onConfirmCapture,
  onFallbackGallery,
  onBack,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement>(null);

  const [status, setStatus] = useState<CameraStatus>('initializing');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [errorDetail, setErrorDetail] = useState('');
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const startCamera = useCallback(
    async (mode: 'environment' | 'user') => {
      stopStream();
      setErrorDetail('');

      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setStatus('unsupported');
        setErrorDetail(
          'Live camera access requires a supported browser on HTTPS or localhost.'
        );
        return;
      }

      setStatus('initializing');
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1280 },
            height: { ideal: 1600 },
          },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setStatus('ready');
      } catch (err) {
        const name = err instanceof Error ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setStatus('denied');
          setErrorDetail(
            'Camera permission was denied. Allow camera access in your browser settings or use the native camera/gallery option below.'
          );
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setStatus('unsupported');
          setErrorDetail('No camera was detected on this device.');
        } else {
          setStatus('unsupported');
          setErrorDetail(
            'Unable to open the live camera stream. You can still take a photo with your device camera picker or upload from gallery.'
          );
        }
      }
    },
    [stopStream]
  );

  useEffect(() => {
    startCamera(facingMode);
    return () => {
      stopStream();
    };
  }, [facingMode, startCamera, stopStream]);

  useEffect(() => {
    return () => {
      if (capturedUrl) URL.revokeObjectURL(capturedUrl);
    };
  }, [capturedUrl]);

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        stopStream();
        if (capturedUrl) URL.revokeObjectURL(capturedUrl);
        const url = URL.createObjectURL(blob);
        setCapturedBlob(blob);
        setCapturedUrl(url);
        setStatus('captured');
      },
      'image/jpeg',
      0.92
    );
  };

  const handleRetake = () => {
    if (capturedUrl) URL.revokeObjectURL(capturedUrl);
    setCapturedUrl(null);
    setCapturedBlob(null);
    startCamera(facingMode);
  };

  const handleNativeCameraFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopStream();
    if (capturedUrl) URL.revokeObjectURL(capturedUrl);
    const url = URL.createObjectURL(file);
    setCapturedBlob(file);
    setCapturedUrl(url);
    setStatus('captured');
    e.target.value = '';
  };

  return (
    <div className="grid gap-3.5">
      {/* Minimal Photography Guide Banner */}
      <div className="glass-surface rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed text-muted">
        <span className="font-semibold text-ink">Photography guide:</span> Lay clothing flat
        or hang against a plain wall in even natural light. Keep the entire garment inside the
        frame.
      </div>

      {/* Camera Viewport / Preview */}
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[26px] border border-white/80 bg-[#1c1c1e]">
        {status === 'captured' && capturedUrl ? (
          <img
            src={capturedUrl}
            alt="Captured garment preview"
            className="h-full w-full object-cover"
          />
        ) : status === 'ready' || status === 'initializing' ? (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`h-full w-full object-cover ${
                facingMode === 'user' ? '-scale-x-100' : ''
              }`}
            />

            {/* Subtle Dashed Garment Framing Guide */}
            <div className="pointer-events-none absolute inset-6 rounded-[22px] border border-dashed border-white/65" />
            <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
              <span className="rounded-full bg-black/45 px-3 py-1 text-[10px] font-medium tracking-wide text-white/95 backdrop-blur-md">
                {status === 'initializing'
                  ? 'Opening camera…'
                  : 'Center garment inside frame'}
              </span>
            </div>

            {/* Flip Camera Button */}
            {status === 'ready' && (
              <button
                type="button"
                onClick={() =>
                  setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
                }
                aria-label="Switch camera"
                className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-black/45 text-white backdrop-blur-md transition-colors hover:bg-black/65"
              >
                <RefreshCw className="h-4 w-4" strokeWidth={1.6} />
              </button>
            )}
          </>
        ) : (
          /* Permission Denied / Unsupported Fallback */
          <div className="flex h-full flex-col items-center justify-center bg-stone/90 p-6 text-center text-ink">
            <div className="glass-pill grid h-12 w-12 place-items-center rounded-full text-ink">
              <Camera className="h-5 w-5" strokeWidth={1.6} />
            </div>
            <p className="mt-3 text-sm font-semibold">
              {status === 'denied' ? 'Camera Permission Needed' : 'Live Camera Unavailable'}
            </p>
            <p className="mt-1.5 max-w-[260px] text-xs leading-relaxed text-muted">
              {errorDetail}
            </p>

            <input
              ref={nativeCameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleNativeCameraFile}
              className="hidden"
            />

            <div className="mt-4 flex flex-col gap-2 w-full max-w-[240px]">
              <button
                type="button"
                onClick={() => nativeCameraInputRef.current?.click()}
                className="glass-dark inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-xs font-semibold text-white"
              >
                <Camera className="h-4 w-4" strokeWidth={1.6} />
                Open Device Camera
              </button>
              <button
                type="button"
                onClick={onFallbackGallery}
                className="glass-pill inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full px-4 text-xs font-semibold text-ink"
              >
                <Upload className="h-3.5 w-3.5" strokeWidth={1.6} />
                Upload from Gallery
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Controls */}
      {status === 'captured' && capturedBlob && capturedUrl ? (
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleRetake}
            className="glass-pill inline-flex min-h-12 items-center justify-center gap-1.5 rounded-full px-4 text-xs font-semibold text-ink"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.6} />
            Retake
          </button>
          <button
            type="button"
            onClick={() => onConfirmCapture(capturedBlob, capturedUrl)}
            className="glass-dark inline-flex min-h-12 items-center justify-center gap-1.5 rounded-full px-4 text-xs font-semibold text-white"
          >
            <Check className="h-4 w-4" strokeWidth={1.8} />
            Process Garment
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="glass-pill inline-flex min-h-12 items-center justify-center rounded-full px-5 text-xs font-semibold text-ink"
          >
            Back
          </button>
          {status === 'ready' && (
            <button
              type="button"
              onClick={handleCapture}
              className="glass-dark inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold text-white"
            >
              <Camera className="h-4 w-4" strokeWidth={1.7} />
              Capture Photo
            </button>
          )}
        </div>
      )}
    </div>
  );
};

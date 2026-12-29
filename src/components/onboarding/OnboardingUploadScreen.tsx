import { useRef, useState } from 'react';
import { SmartImage } from '../SmartImage';
import { saveOriginalImageFile } from '../../utils/imageStorage';

export type OnboardingPhotos = [string | null, string | null, string | null];

interface OnboardingUploadScreenProps {
  initialPhotos?: OnboardingPhotos;
  onComplete: (photos: [string, string, string]) => void;
  onBack?: () => void;
  backLabel?: string;
}

const media = `${import.meta.env.BASE_URL}wardrobe/`;

const SLOT_META = [
  {
    label: 'Photo 01',
    bgClass: 'bg-[#D4B591]',
    pillLabel: false,
  },
  {
    label: 'Photo 02',
    bgClass: 'bg-[#CFD6DA]',
    pillLabel: true,
  },
  {
    label: 'Photo 03',
    bgClass: 'bg-[#B4D4D6]',
    pillLabel: false,
  },
] as const;

/**
 * Screen One — Personalise Your VESTRA
 * Clean editorial 3-slot photo upload screen with colour-blocked cards,
 * untouched photo previews, replace/remove controls, and the वestra logo.
 */
export function OnboardingUploadScreen({
  initialPhotos = [null, null, null],
  onComplete,
  onBack,
  backLabel = 'Back to VESTRA',
}: OnboardingUploadScreenProps) {
  const [photos, setPhotos] = useState<OnboardingPhotos>(initialPhotos);
  const [readingSlot, setReadingSlot] = useState<number | null>(null);
  const [error, setError] = useState<string>('');
  const inputRefs = [
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
  ];

  const completedCount = photos.filter(Boolean).length;
  const allUploaded = completedCount === 3;

  const triggerPicker = (index: number) => {
    setError('');
    inputRefs[index].current?.click();
  };

  const handleFileChange = async (
    index: number,
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file from your gallery.');
      return;
    }

    setReadingSlot(index);
    setError('');
    try {
      const { idbRef } = await saveOriginalImageFile(file);
      setPhotos((prev) => {
        const next: OnboardingPhotos = [prev[0], prev[1], prev[2]];
        next[index] = idbRef;
        return next;
      });
    } catch {
      setError(
        `Could not read ${SLOT_META[index].label}. Please try a JPEG, PNG, or WebP photograph.`
      );
    } finally {
      setReadingSlot(null);
    }
  };

  const handleRemove = (index: number) => {
    setError('');
    setPhotos((prev) => {
      const next: OnboardingPhotos = [prev[0], prev[1], prev[2]];
      next[index] = null;
      return next;
    });
  };

  const handleCreateMagazine = () => {
    if (!photos[0] || !photos[1] || !photos[2]) return;
    onComplete([photos[0], photos[1], photos[2]]);
  };

  const renderSlot = (index: number, isHero = false) => {
    const photo = photos[index];
    const meta = SLOT_META[index];
    const isReading = readingSlot === index;

    return (
      <div
        key={meta.label}
        className="flex flex-col overflow-hidden rounded-[24px] border border-black/[0.06] bg-white shadow-[0_8px_24px_-14px_rgba(23,23,23,0.12)] transition-all duration-300"
      >
        <input
          ref={inputRefs[index]}
          type="file"
          accept="image/*"
          className="hidden"
          aria-label={`Upload ${meta.label}`}
          onChange={(e) => handleFileChange(index, e)}
        />

        {/* Upper Visual Card Area */}
        {photo ? (
          <div
            className={`relative w-full overflow-hidden bg-stone/60 ${
              isHero ? 'aspect-[16/10.5]' : 'aspect-[4/4.5]'
            }`}
          >
            <SmartImage
              src={photo}
              alt={`${meta.label} preview`}
              className="animate-photo-reveal h-full w-full object-cover object-[center_20%]"
            />
            <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-white/92 px-2.5 py-1 text-[11px] font-semibold text-ink shadow-sm backdrop-blur-md">
              {meta.label}
            </span>
          </div>
        ) : (
          <button
            type="button"
            disabled={isReading}
            onClick={() => triggerPicker(index)}
            className={`group relative flex w-full flex-col justify-between p-3.5 text-left transition-opacity active:opacity-95 ${
              meta.bgClass
            } ${isHero ? 'aspect-[16/10.5]' : 'aspect-[4/4.5]'}`}
          >
            {/* Card Top Row: Slot label + white circular '+' icon */}
            <div className="flex w-full items-start justify-between gap-2">
              {meta.pillLabel ? (
                <span className="inline-flex items-center rounded-full bg-white px-3 py-1 text-[12px] font-semibold text-[#171717] shadow-[0_2px_8px_-4px_rgba(0,0,0,0.12)]">
                  {meta.label}
                </span>
              ) : (
                <span className="pt-1 pl-0.5 text-[13px] font-semibold text-[#171717]">
                  {meta.label}
                </span>
              )}

              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-[#171717] shadow-[0_4px_12px_-4px_rgba(0,0,0,0.14)] transition-transform duration-200 group-hover:scale-105">
                {isReading ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-[1.7px] border-ink/20 border-t-ink" />
                ) : (
                  <svg
                    aria-hidden="true"
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                )}
              </span>
            </div>

            {/* Card Bottom-Left: Solid Black 'Choose from gallery' Pill */}
            <div className="pt-4">
              <span
                className={`inline-flex items-center bg-[#0E0E10] text-white shadow-[0_6px_16px_-6px_rgba(0,0,0,0.35)] transition-transform duration-200 group-hover:scale-[1.02] ${
                  isHero
                    ? 'rounded-full px-4 py-2 text-[12.5px] font-semibold'
                    : 'rounded-[18px] px-3.5 py-2 text-[11.5px] font-semibold leading-[1.25]'
                }`}
              >
                {isReading ? 'Opening photo…' : 'Choose from gallery'}
              </span>
            </div>
          </button>
        )}

        {/* Crisp White Footer Bar */}
        <div className="flex items-center justify-between gap-2 bg-white px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-1.5">
            {photo ? (
              <>
                <span
                  aria-hidden="true"
                  className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-[#0E0E10] text-white"
                >
                  <svg
                    width="10"
                    height="10"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </span>
                <span className="truncate text-[12px] font-semibold text-[#171717]">
                  Added
                </span>
              </>
            ) : (
              <>
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-full border-[1.4px] border-[#8b8d94]"
                />
                <span className="truncate text-[12px] text-[#6d6f78]">Empty</span>
              </>
            )}
          </div>

          {photo ? (
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => triggerPicker(index)}
                aria-label={`Replace ${meta.label}`}
                className="rounded-full bg-[#F3F3F5] px-2.5 py-1 text-[11px] font-semibold text-[#171717] transition-colors hover:bg-[#E7E7EB]"
              >
                Replace
              </button>
              <button
                type="button"
                onClick={() => handleRemove(index)}
                aria-label={`Remove ${meta.label}`}
                title={`Remove ${meta.label}`}
                className="grid h-6 w-6 place-items-center rounded-full text-[#6d6f78] transition-colors hover:bg-[#F3F3F5] hover:text-[#171717]"
              >
                <svg
                  aria-hidden="true"
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => triggerPicker(index)}
              className="text-[12.5px] font-bold text-[#171717] transition-opacity hover:opacity-70"
            >
              Add
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <section
      aria-label="Personalise Your VESTRA"
      className="animate-editorial-in relative flex min-h-dvh w-full flex-col bg-[#F5F5F6] text-[#151520] sm:h-full sm:min-h-0"
    >
      {/* Scrollable Body */}
      <div className="relative z-10 flex-1 px-4 pt-[max(0.9rem,env(safe-area-inset-top))] pb-6 no-scrollbar sm:overflow-y-auto sm:overscroll-contain sm:pt-2">
        {/* Top Brand Bar with वestra logo + Back to VESTRA pill */}
        <header className="flex items-center justify-between border-b border-black/[0.06] pb-3.5">
          <img
            src={`${media}vestra-logo.png`}
            alt="वestra"
            className="h-[26px] w-auto select-none object-contain"
          />

          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-9 items-center rounded-full border border-black/[0.05] bg-white px-4 py-1.5 text-[12px] font-semibold text-[#171717] shadow-[0_2px_10px_-4px_rgba(0,0,0,0.08)] transition-colors hover:bg-[#FAF9F6]"
            >
              {backLabel}
            </button>
          )}
        </header>

        {/* Hero Pill Badge + Bold Heading + Supporting Text */}
        <div className="animate-type-in mt-5">
          <span className="inline-flex items-center rounded-full bg-[#0E0E10] px-4 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-white">
            PERSONAL EDITION
          </span>

          <h1 className="mt-3.5 text-[clamp(2.1rem,9.5vw,2.45rem)] font-bold leading-[1.06] tracking-[-0.045em] text-[#151520]">
            Let&apos;s make this
            <br />
            personal.
          </h1>

          <p className="mt-3 max-w-[32ch] text-[13.5px] leading-[1.55] text-[#6d6f78]">
            Three pictures. A little personality. Your own{' '}
            <span className="font-medium text-[#151520]">अंदाज़</span>.
          </p>
        </div>

        {/* 3-Dash Progress Row */}
        <div className="mt-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {[0, 1, 2].map((idx) => (
              <span
                key={idx}
                className={`h-[3.5px] w-4 rounded-full transition-colors duration-300 ${
                  photos[idx] ? 'bg-[#0E0E10]' : 'bg-[#C8CAD0]'
                }`}
              />
            ))}
          </div>
          <span className="text-[12.5px] font-medium text-[#151520]">
            {completedCount} of 3 selected
          </span>
        </div>

        {/* Three Editorial Photo Upload Cards */}
        <div className="mt-3.5 grid gap-3">
          {renderSlot(0, true)}
          <div className="grid grid-cols-2 gap-3">
            {renderSlot(1, false)}
            {renderSlot(2, false)}
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="mt-3 rounded-2xl border border-[#8b392f]/20 bg-[#8b392f]/5 px-3.5 py-2.5 text-xs font-medium text-[#8b392f]"
          >
            {error}
          </p>
        )}
      </div>

      {/* Sticky Bottom Action Bar */}
      <div className="sticky bottom-0 z-20 border-t border-black/[0.06] bg-[#F5F5F6]/92 px-4 pt-3 pb-[max(1.2rem,calc(env(safe-area-inset-bottom)+0.75rem))] backdrop-blur-md sm:relative">
        <button
          type="button"
          disabled={!allUploaded || readingSlot !== null}
          onClick={handleCreateMagazine}
          className={`flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold transition-all duration-200 ${
            allUploaded && readingSlot === null
              ? 'bg-[#0E0E10] text-white shadow-[0_10px_24px_-10px_rgba(0,0,0,0.45)] hover:bg-black active:scale-[0.985]'
              : 'cursor-not-allowed bg-[#E5E5E8] text-[#8E9098]'
          }`}
        >
          <span>Create my magazine</span>
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 12h14m-6-6 6 6-6 6" />
          </svg>
        </button>
      </div>
    </section>
  );
}

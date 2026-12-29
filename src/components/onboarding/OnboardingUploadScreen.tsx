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

const SLOT_META = [
  { label: 'Photo 01', hint: 'Lead portrait' },
  { label: 'Photo 02', hint: 'Second frame' },
  { label: 'Photo 03', hint: 'Final frame' },
] as const;

/**
 * Screen One — Personalise Your VESTRA
 * Lets users upload 3 untouched personal photos from their device gallery
 * to generate their personalised fashion-magazine reveal.
 */
export function OnboardingUploadScreen({
  initialPhotos = [null, null, null],
  onComplete,
  onBack,
  backLabel = 'Back',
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
        className={`flex flex-col overflow-hidden rounded-[22px] transition-all duration-300 ${
          photo
            ? 'border border-ink/15 bg-white shadow-[0_10px_28px_-16px_rgba(23,23,23,0.16)]'
            : 'border border-dashed border-ink/20 bg-[#FAF9F6]/90 hover:border-ink/40 hover:bg-white'
        }`}
      >
        <input
          ref={inputRefs[index]}
          type="file"
          accept="image/*"
          className="hidden"
          aria-label={`Upload ${meta.label}`}
          onChange={(e) => handleFileChange(index, e)}
        />

        {/* Visual Frame Area */}
        {photo ? (
          <div
            className={`relative w-full overflow-hidden bg-stone/60 ${
              isHero ? 'aspect-[16/10]' : 'aspect-[4/5]'
            }`}
          >
            <SmartImage
              src={photo}
              alt={`${meta.label} preview`}
              className="animate-photo-reveal h-full w-full object-cover object-[center_20%]"
            />
          </div>
        ) : (
          <button
            type="button"
            disabled={isReading}
            onClick={() => triggerPicker(index)}
            className={`group flex w-full flex-col items-center justify-center gap-2.5 px-3 text-center transition-colors ${
              isHero ? 'aspect-[16/10]' : 'aspect-[4/5]'
            }`}
          >
            <span className="grid h-11 w-11 place-items-center rounded-full border border-line bg-white text-ink/75 shadow-[0_4px_12px_-6px_rgba(23,23,23,0.14)] transition-transform duration-300 group-hover:scale-105 group-hover:text-ink">
              {isReading ? (
                <span className="h-4 w-4 animate-spin rounded-full border-[1.5px] border-ink/20 border-t-ink" />
              ) : (
                <svg
                  aria-hidden="true"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
              )}
            </span>
            <div className="space-y-0.5">
              <p className="text-[12px] font-semibold tracking-tight text-ink">
                {isReading ? 'Opening photo…' : meta.label}
              </p>
              <p className="text-[11px] text-muted">
                {isReading ? 'Preserving original' : 'Choose from gallery'}
              </p>
            </div>
          </button>
        )}

        {/* Slot Footer Bar — cleanly separates slot status and Replace/Remove from the image */}
        <div
          className={`flex items-center justify-between gap-2 border-t px-3 py-2 ${
            photo ? 'border-line bg-white' : 'border-ink/10 bg-[#F7F6F2]/70'
          }`}
        >
          <div className="flex min-w-0 items-center gap-1.5">
            {photo ? (
              <span
                aria-hidden="true"
                className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-ink text-white"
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
            ) : (
              <span
                aria-hidden="true"
                className="h-2 w-2 shrink-0 rounded-full border border-ink/30"
              />
            )}
            <span className="truncate text-[11px] font-semibold tracking-[0.02em] text-ink">
              {meta.label}
            </span>
            {!photo && (
              <span className="hidden text-[10px] text-muted min-[380px]:inline">
                · Empty
              </span>
            )}
          </div>

          {photo ? (
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => triggerPicker(index)}
                aria-label={`Replace ${meta.label}`}
                className="rounded-full border border-line bg-bg px-2.5 py-1 text-[10.5px] font-semibold text-ink transition-colors hover:border-ink/30 hover:bg-stone/70"
              >
                Replace
              </button>
              <button
                type="button"
                onClick={() => handleRemove(index)}
                aria-label={`Remove ${meta.label}`}
                className="grid h-6 w-6 place-items-center rounded-full text-muted transition-colors hover:bg-stone/80 hover:text-ink"
                title={`Remove ${meta.label}`}
              >
                <svg
                  aria-hidden="true"
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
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
              className="text-[10.5px] font-semibold text-editorial-accent underline-offset-2 hover:text-ink hover:underline"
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
      className="animate-editorial-in relative flex min-h-dvh w-full flex-col bg-bg text-ink sm:h-full sm:min-h-0"
    >
      {/* Subtle warm editorial backdrop glow */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -right-16 -top-12 h-56 w-56 rounded-full bg-[#e6dccb]/45 blur-3xl" />
        <div className="absolute -left-20 bottom-16 h-60 w-60 rounded-full bg-[#ded6c9]/35 blur-3xl" />
      </div>

      {/* Scrollable Editorial Body */}
      <div className="relative z-10 flex-1 px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-6 no-scrollbar sm:overflow-y-auto sm:overscroll-contain sm:pt-3">
        {/* Top Masthead Bar */}
        <header className="flex items-center justify-between border-b border-line pb-3.5">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-ink"
            >
              <svg
                aria-hidden="true"
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
              <span>{backLabel}</span>
            </button>
          ) : (
            <span className="text-[11px] font-bold tracking-[0.26em] text-ink">VESTRA</span>
          )}
          <span className="font-magazine text-[13px] italic text-muted">
            Wear Your <span className="not-italic font-medium text-ink">अंदाज़</span>.
          </span>
        </header>

        {/* Editorial Heading */}
        <div className="animate-type-in mt-6">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-editorial-accent">
            Personal Edition
          </p>
          <h1 className="mt-2 font-magazine text-[clamp(2.15rem,9vw,2.6rem)] font-medium leading-[1.06] tracking-[-0.02em] text-ink">
            Let&apos;s make this personal.
          </h1>
          <p className="mt-2.5 max-w-[30ch] text-[13.5px] leading-relaxed text-muted">
            Three pictures. A little personality. Your own{' '}
            <span className="font-medium text-ink">अंदाज़</span>.
          </p>
        </div>

        {/* Completion Progress Strip */}
        <div className="mt-5 flex items-center justify-between gap-3">
          <div className="flex flex-1 items-center gap-1.5" aria-hidden="true">
            {[0, 1, 2].map((idx) => (
              <span
                key={idx}
                className={`h-[3px] flex-1 rounded-full transition-colors duration-300 ${
                  photos[idx] ? 'bg-ink' : 'bg-ink/12'
                }`}
              />
            ))}
          </div>
          <span className="shrink-0 text-[11px] font-medium text-muted">
            {completedCount} of 3 selected
          </span>
        </div>

        {/* Three Photo Upload Slots — all visible on the same screen */}
        <div className="mt-4 grid gap-3">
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

        <p className="mt-3.5 text-center text-[11px] leading-relaxed text-muted">
          Your original photographs are preserved untouched — no filters or edits applied.
        </p>
      </div>

      {/* Sticky Bottom Action Bar */}
      <div className="sticky bottom-0 z-20 border-t border-line/80 bg-bg/92 px-5 pt-3.5 pb-[max(1.25rem,calc(env(safe-area-inset-bottom)+0.75rem))] backdrop-blur-md sm:relative">
        <button
          type="button"
          disabled={!allUploaded || readingSlot !== null}
          onClick={handleCreateMagazine}
          className={`flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold transition-all duration-200 ${
            allUploaded && readingSlot === null
              ? 'glass-dark text-white hover:bg-black active:scale-[0.985]'
              : 'cursor-not-allowed border border-line bg-stone/80 text-muted/75'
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
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 12h14m-6-6 6 6-6 6" />
          </svg>
        </button>
        {!allUploaded && (
          <p className="mt-2 text-center text-[11px] text-muted">
            Add {3 - completedCount} more {3 - completedCount === 1 ? 'photo' : 'photos'} to
            continue
          </p>
        )}
      </div>
    </section>
  );
}

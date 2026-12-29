import { useEffect, useRef, useState, type ReactNode } from 'react';
import { SmartImage } from '../SmartImage';

interface PersonalisedMagazineRevealProps {
  photos: [string, string, string];
  onEnterVestra: () => void;
  onEditPhotos?: () => void;
  statusBar?: ReactNode;
}

const SLIDES = [
  {
    eyebrow: 'THE STYLE EDIT',
    headline: 'Wear it your way.',
    line1: 'Jo dikhta hai, woh sirf libaas hai;',
    line2: 'Jo rehta hai, woh mera अंदाज़ hai.',
  },
  {
    eyebrow: 'INDIVIDUALITY',
    headline: 'Own every look.',
    line1: 'Na trend ki talaash, na bheed ka khayaal;',
    line2: "I dress like myself, and that's the whole style.",
  },
  {
    eyebrow: 'ARTISTIC EXPRESSION',
    headline: 'Wear Your अंदाज़.',
    line1: 'Har din ek naya rang, har rang ki apni baat;',
    line2: 'Some days are outfits, some become art.',
  },
] as const;

/**
 * Personalised Full-Bleed Editorial Onboarding Reveal
 * Displays the user's three exact untouched photographs as a swipeable,
 * auto-advancing 3-slide full-bleed fashion story with bottom dark vignette,
 * eyebrow + dash indicators, bold white headline, Hindi-English shayari,
 * and warm-ivory "Get started" pill CTA.
 */
export function PersonalisedMagazineReveal({
  photos,
  onEnterVestra,
  onEditPhotos,
  statusBar,
}: PersonalisedMagazineRevealProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoPlayPaused, setAutoPlayPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  // Smooth auto-advance across all 3 slides unless paused by user interaction
  useEffect(() => {
    if (autoPlayPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SLIDES.length);
    }, 4800);
    return () => window.clearInterval(timer);
  }, [autoPlayPaused]);

  const goToSlide = (idx: number) => {
    setActiveIndex((idx + SLIDES.length) % SLIDES.length);
    setAutoPlayPaused(true);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;

    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      goToSlide(dx < 0 ? activeIndex + 1 : activeIndex - 1);
    }
  };

  const handlePhotoAreaClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    if (clickX < rect.width * 0.35) {
      goToSlide(activeIndex - 1);
    } else {
      goToSlide(activeIndex + 1);
    }
  };

  const slide = SLIDES[activeIndex];

  return (
    <section
      aria-label="Personalised VESTRA Onboarding"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="animate-fade-in relative flex h-full min-h-dvh w-full flex-col overflow-hidden bg-[#0c0c0c] text-white select-none sm:min-h-0"
    >
      {/* Full-Bleed Untouched User Photographs — smooth crossfade, ZERO CSS filters */}
      {photos.map((photoSrc, idx) => (
        <div
          key={`${photoSrc}-${idx}`}
          aria-hidden={idx !== activeIndex}
          className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ease-out ${
            idx === activeIndex ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <SmartImage
            src={photoSrc}
            alt={`Personal portrait 0${idx + 1}`}
            className="h-full w-full object-cover object-[center_20%]"
          />
        </div>
      ))}

      {/* Seamless Bottom Dark Vignette Scrim (keeps upper portrait 100% clear and unedited) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0) 24%, rgba(0,0,0,0.15) 48%, rgba(0,0,0,0.72) 69%, rgba(8,8,8,0.95) 86%, rgba(6,6,6,1) 100%)',
        }}
      />

      {/* Optional Desktop Frame Status Bar overlaid cleanly at top */}
      {statusBar}

      {/* Minimal unobtrusive top-left Edit Photos button */}
      {onEditPhotos && (
        <div className="relative z-20 flex items-center justify-between px-5 pt-[max(1rem,env(safe-area-inset-top))] sm:pt-1">
          <button
            type="button"
            onClick={onEditPhotos}
            className="inline-flex items-center gap-1 rounded-full bg-black/25 px-3 py-1.5 text-[11px] font-medium text-white/85 backdrop-blur-md transition-colors hover:bg-black/45 hover:text-white"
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
              <path d="m15 18-6-6 6-6" />
            </svg>
            <span>Edit Photos</span>
          </button>
        </div>
      )}

      {/* Tappable Upper Photo Zone to step through the 3 portraits */}
      <div
        onClick={handlePhotoAreaClick}
        aria-label="Tap to switch slide"
        className="relative z-10 flex-1 cursor-pointer"
      />

      {/* Bottom Editorial Typography & Warm-Ivory Pill CTA — Exact Reference Format */}
      <div className="relative z-20 px-6 pb-[max(1.85rem,calc(env(safe-area-inset-bottom)+1.1rem))]">
        {/* Eyebrow Left + Three Horizontal Slide Dashes Right */}
        <div className="flex items-center justify-between gap-4">
          <p
            key={`eyebrow-${activeIndex}`}
            className="animate-type-in text-[11px] font-semibold uppercase tracking-[0.2em] text-white/80"
          >
            {slide.eyebrow}
          </p>

          <div
            role="tablist"
            aria-label="Onboarding slides"
            className="flex items-center gap-1.5"
          >
            {SLIDES.map((s, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <button
                  key={s.eyebrow}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={`Slide ${idx + 1} of ${SLIDES.length}`}
                  onClick={() => goToSlide(idx)}
                  className="py-2"
                >
                  <span
                    className={`block h-[2.5px] rounded-full transition-all duration-300 ${
                      isCurrent ? 'w-6 bg-white' : 'w-2.5 bg-white/35 hover:bg-white/60'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Bold Editorial Display Headline */}
        <h1
          key={`headline-${activeIndex}`}
          className="animate-type-in mt-3 text-[clamp(2.25rem,10vw,2.68rem)] font-bold leading-[1.06] tracking-[-0.035em] text-white"
        >
          {slide.headline}
        </h1>

        {/* Two-Line Hindi-English Shayari */}
        <blockquote
          key={`shayari-${activeIndex}`}
          className="animate-type-in mt-3.5 text-[15px] font-normal leading-[1.55] text-white/85"
        >
          <p>{slide.line1}</p>
          <p className="mt-0.5">{slide.line2}</p>
        </blockquote>

        {/* Full-Width Warm Ivory-White Pill CTA */}
        <button
          type="button"
          onClick={onEnterVestra}
          className="mt-7 flex min-h-[56px] w-full items-center justify-center rounded-full bg-[#FAF8F3] px-6 text-[15px] font-semibold tracking-[-0.01em] text-[#171717] shadow-[0_14px_32px_-12px_rgba(0,0,0,0.5)] transition-all hover:bg-white active:scale-[0.985]"
        >
          Get started
        </button>
      </div>
    </section>
  );
}

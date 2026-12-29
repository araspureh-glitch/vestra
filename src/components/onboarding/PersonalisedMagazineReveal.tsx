import { useEffect, useRef, useState } from 'react';
import { SmartImage } from '../SmartImage';

interface PersonalisedMagazineRevealProps {
  photos: [string, string, string];
  userName?: string;
  onEnterVestra: () => void;
  onEditPhotos?: () => void;
}

const SLIDES = [
  {
    line1: 'Jo dikhta hai, woh sirf libaas hai;',
    line2: 'Jo rehta hai, woh mera अंदाज़ hai.',
    alt: 'Personal editorial portrait 01',
  },
  {
    line1: 'Na trend ki talaash, na bheed ka khayaal;',
    line2: "I dress like myself, and that's the whole style.",
    alt: 'Personal editorial portrait 02',
  },
  {
    line1: 'Har din ek naya rang, har rang ki apni baat;',
    line2: 'Some days are outfits, some become art.',
    alt: 'Personal editorial portrait 03',
  },
] as const;

/**
 * Screen Two — Personalised Full-Bleed Editorial Reveal
 * Exact 3-slide full-bleed format where only the user's untouched photo
 * and Hindi-English shayari change across slides 01, 02, and 03.
 */
export function PersonalisedMagazineReveal({
  photos,
  onEnterVestra,
  onEditPhotos,
}: PersonalisedMagazineRevealProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const goNext = () => {
    if (activeIndex < SLIDES.length - 1) {
      setActiveIndex((prev) => prev + 1);
    } else {
      onEnterVestra();
    }
  };

  const goPrev = () => {
    if (activeIndex > 0) {
      setActiveIndex((prev) => prev - 1);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => Math.min(SLIDES.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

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
      if (dx < 0 && activeIndex < SLIDES.length - 1) {
        setActiveIndex((prev) => prev + 1);
      } else if (dx > 0 && activeIndex > 0) {
        setActiveIndex((prev) => prev - 1);
      }
    }
  };

  const currentSlide = SLIDES[activeIndex];

  return (
    <section
      aria-label="Personalised VESTRA Editorial Onboarding"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="animate-fade-in relative flex h-full min-h-dvh w-full flex-col overflow-hidden bg-[#0c0c0c] text-white select-none sm:min-h-0"
    >
      {/* Full-bleed untouched user photographs with smooth crossfade */}
      {photos.map((photoSrc, idx) => (
        <div
          key={`${photoSrc}-${idx}`}
          aria-hidden={idx !== activeIndex}
          className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ease-out ${
            idx === activeIndex ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <SmartImage
            src={photoSrc}
            alt={SLIDES[idx].alt}
            className="h-full w-full object-cover object-[center_20%]"
          />
        </div>
      ))}

      {/* Smooth dark lower scrim matching the reference (leaves upper portrait untouched) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0) 24%, rgba(0,0,0,0) 46%, rgba(8,8,8,0.58) 66%, rgba(8,8,8,0.92) 82%, rgba(6,6,6,0.99) 100%)',
        }}
      />

      {/* Subtle tap zones on upper image area to navigate prev / next slide */}
      <div className="relative z-10 flex flex-1">
        <button
          type="button"
          aria-label="Previous photo"
          onClick={goPrev}
          disabled={activeIndex === 0}
          className="h-full w-1/3 cursor-pointer bg-transparent disabled:cursor-default"
        />
        <button
          type="button"
          aria-label="Next photo"
          onClick={() => {
            if (activeIndex < SLIDES.length - 1) {
              setActiveIndex((prev) => prev + 1);
            }
          }}
          className="h-full w-2/3 cursor-pointer bg-transparent"
        />
      </div>

      {/* Minimal top-left Edit Photos back control */}
      {onEditPhotos && (
        <button
          type="button"
          onClick={onEditPhotos}
          aria-label="Edit photos"
          className="absolute left-4 top-[max(0.9rem,env(safe-area-inset-top))] z-20 grid h-9 w-9 place-items-center rounded-full bg-black/25 text-white/85 backdrop-blur-md transition-colors hover:bg-black/45 hover:text-white sm:top-12"
        >
          <svg
            aria-hidden="true"
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>
      )}

      {/* Exact Bottom Editorial Content Block (format stays identical; photo + shayari change) */}
      <div className="relative z-20 mt-auto px-5 pb-[max(1.75rem,calc(env(safe-area-inset-bottom)+1rem))]">
        {/* Row 1: THE STYLE EDIT + 3-dash slide indicator */}
        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/80">
            THE STYLE EDIT
          </span>

          <div
            role="tablist"
            aria-label="Onboarding slides"
            className="flex items-center gap-1.5"
          >
            {SLIDES.map((_, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Slide ${idx + 1} of 3`}
                  onClick={() => setActiveIndex(idx)}
                  className={`h-[2.5px] rounded-full transition-all duration-300 ${
                    isActive
                      ? 'w-5 bg-white'
                      : 'w-2.5 bg-white/35 hover:bg-white/60'
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* Row 2: Bold Headline */}
        <h1 className="mt-3 text-[clamp(2.05rem,9.2vw,2.35rem)] font-bold leading-[1.06] tracking-[-0.03em] text-white">
          Wear it your way.
        </h1>

        {/* Row 3: 2-line Shayari (re-animates gently when slide changes) */}
        <div
          key={activeIndex}
          className="animate-type-in mt-3.5 min-h-[3.25rem] text-[14.5px] font-normal leading-[1.6] text-white/85"
        >
          <p>{currentSlide.line1}</p>
          <p>{currentSlide.line2}</p>
        </div>

        {/* Row 4: Full-Width Warm Cream Pill Button */}
        <button
          type="button"
          onClick={goNext}
          className="mt-6 flex min-h-[54px] w-full items-center justify-center rounded-full bg-[#FAF6EE] px-6 text-[15px] font-semibold tracking-[-0.01em] text-[#171717] shadow-[0_10px_28px_-10px_rgba(0,0,0,0.45)] transition-all hover:bg-white active:scale-[0.985]"
        >
          Get started
        </button>
      </div>
    </section>
  );
}

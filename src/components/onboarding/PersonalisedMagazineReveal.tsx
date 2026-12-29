import { useRef } from 'react';
import { SmartImage } from '../SmartImage';

interface PersonalisedMagazineRevealProps {
  photos: [string, string, string];
  userName?: string;
  onEnterVestra: () => void;
  onEditPhotos?: () => void;
  ctaLabel?: string;
}

/**
 * Screen Two — Personalised Magazine Reveal
 * Presents the user's exact untouched photographs across three unique
 * fashion-magazine editorial compositions, each paired with its Hindi-English shayari.
 *
 * Original Photo Preservation:
 * - Zero filters, zero color grading, zero AI modification, zero overlays covering images.
 */
export function PersonalisedMagazineReveal({
  photos,
  userName = 'Personal',
  onEnterVestra,
  onEditPhotos,
  ctaLabel = 'Enter VESTRA →',
}: PersonalisedMagazineRevealProps) {
  const spreadRefs = [
    useRef<HTMLElement>(null),
    useRef<HTMLElement>(null),
    useRef<HTMLElement>(null),
  ];

  const scrollToSpread = (idx: number) => {
    spreadRefs[idx].current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      aria-label="Personalised VESTRA Magazine Reveal"
      className="animate-editorial-in relative flex min-h-dvh w-full flex-col bg-bg text-ink sm:h-full sm:min-h-0"
    >
      {/* Minimal Sticky Editorial Top Navigation */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line/85 bg-bg/90 px-5 pt-[max(0.85rem,env(safe-area-inset-top))] pb-3 backdrop-blur-md sm:pt-3">
        {onEditPhotos ? (
          <button
            type="button"
            onClick={onEditPhotos}
            className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-muted transition-colors hover:text-ink"
          >
            <svg
              aria-hidden="true"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m15 18-6-6 6-6" />
            </svg>
            <span>Edit Photos</span>
          </button>
        ) : (
          <span className="text-[11px] font-bold tracking-[0.26em] text-ink">VESTRA</span>
        )}

        {/* Quick Spread Index: 01 / 02 / 03 */}
        <nav aria-label="Magazine spreads" className="flex items-center gap-2 text-[11px]">
          {(['01', '02', '03'] as const).map((num, idx) => (
            <button
              key={num}
              type="button"
              onClick={() => scrollToSpread(idx)}
              className="rounded-full px-2 py-0.5 font-medium tracking-[0.14em] text-muted transition-colors hover:bg-stone hover:text-ink"
            >
              {num}
            </button>
          ))}
        </nav>
      </header>

      {/* Scrollable Magazine Pages */}
      <div className="flex-1 no-scrollbar sm:overflow-y-auto sm:overscroll-contain">
        {/* OPENING EDITORIAL MASTHEAD */}
        <div className="animate-type-in px-5 pt-7 pb-6">
          <div className="flex items-center justify-between text-[10px] font-medium uppercase tracking-[0.22em] text-muted">
            <span>{userName} Edition</span>
            <span>Issue 01</span>
          </div>

          <div className="my-3.5 border-y border-ink/15 py-4 text-center">
            <p className="font-magazine text-[clamp(2.65rem,12.5vw,3.35rem)] font-medium leading-[0.92] tracking-[0.2em] text-ink">
              VESTRA
            </p>
            <p className="mt-2 font-magazine text-[14.5px] italic tracking-[0.04em] text-editorial-accent">
              Wear Your <span className="not-italic font-medium text-ink">अंदाज़</span>.
            </p>
          </div>

          <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-muted">
            <span>Three Portraits</span>
            <span>01 — 03</span>
          </div>
        </div>

        {/* ================================================================
            MAGAZINE 01 — QUIET CONFIDENCE
            Asymmetric Lead Portrait + Staggered Gallery Diptych
           ================================================================ */}
        <article
          ref={spreadRefs[0]}
          aria-label="Magazine 01 — Quiet Confidence"
          className="animate-editorial-in px-5 pt-4 pb-11"
        >
          {/* Spread Header */}
          <div className="mb-5 flex items-baseline justify-between border-b border-line pb-2.5">
            <span className="font-magazine text-[15px] tracking-[0.18em] text-ink">
              01 <span className="text-muted/60">/ 03</span>
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted">
              Quiet Confidence
            </span>
          </div>

          {/* Asymmetric Editorial Collage 01 — exact untouched photos */}
          <div className="space-y-4">
            {/* Row 1: Dominant Left Portrait + Quiet Architectural Whitespace Caption */}
            <div className="grid grid-cols-12 items-end gap-3">
              <figure className="col-span-9 overflow-hidden bg-stone/40">
                <div className="aspect-[3/4] w-full overflow-hidden border border-line/80 bg-white p-1.5">
                  <SmartImage
                    src={photos[0]}
                    alt="Personal editorial portrait 01"
                    className="h-full w-full object-cover object-[center_20%]"
                  />
                </div>
              </figure>

              <div className="col-span-3 flex flex-col items-end justify-end pb-1 text-right">
                <span className="font-magazine text-[28px] leading-none text-ink/20">01</span>
                <span className="mt-2 h-8 w-px bg-ink/15" aria-hidden="true" />
                <p className="mt-2 text-[9px] font-medium uppercase leading-relaxed tracking-[0.18em] text-muted">
                  Quiet
                  <br />
                  Presence
                </p>
              </div>
            </div>

            {/* Row 2: Offset Asymmetric Pair below — never overlapping */}
            <div className="grid grid-cols-12 items-start gap-3.5 pt-1">
              <figure className="col-span-5 pt-5">
                <div className="aspect-[4/5] w-full overflow-hidden border border-line/80 bg-white p-1">
                  <SmartImage
                    src={photos[1]}
                    alt="Personal editorial portrait 02"
                    className="h-full w-full object-cover object-[center_20%]"
                  />
                </div>
              </figure>

              <figure className="col-span-7">
                <div className="aspect-[4/3] w-full overflow-hidden border border-line/80 bg-white p-1">
                  <SmartImage
                    src={photos[2]}
                    alt="Personal editorial portrait 03"
                    className="h-full w-full object-cover object-[center_20%]"
                  />
                </div>
                <p className="mt-2 text-right text-[9.5px] uppercase tracking-[0.18em] text-muted">
                  Archive · Frame I–III
                </p>
              </figure>
            </div>
          </div>

          {/* Shayari 01 — Cleanly placed below photos, never covering imagery */}
          <footer className="animate-type-in mt-8 border-t border-ink/12 pt-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-editorial-accent">
                01 · Quiet Confidence
              </span>
              <span className="text-[10px] tracking-[0.14em] text-muted">
                Wear Your अंदाज़.
              </span>
            </div>
            <blockquote className="font-magazine text-[21.5px] font-normal leading-[1.52] tracking-[-0.005em] text-ink">
              <p>Jo dikhta hai, woh sirf libaas hai;</p>
              <p className="mt-1">
                Jo rehta hai, woh mera <span className="font-medium">अंदाज़</span> hai.
              </p>
            </blockquote>
          </footer>
        </article>

        {/* ================================================================
            MAGAZINE 02 — INDIVIDUALITY
            Warm Uncoated Paper Spread · Two-Column Editorial Architecture
           ================================================================ */}
        <article
          ref={spreadRefs[1]}
          aria-label="Magazine 02 — Individuality"
          className="border-y border-[#E3DFD6] bg-[#EFECE5]/75 px-5 py-11"
        >
          {/* Spread Header */}
          <div className="mb-5 flex items-baseline justify-between border-b border-ink/12 pb-2.5">
            <span className="font-magazine text-[15px] tracking-[0.18em] text-ink">
              02 <span className="text-muted/60">/ 03</span>
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted">
              Individuality
            </span>
          </div>

          {/* Asymmetric Editorial Collage 02 — 2-Column Architectural Spread */}
          <div className="grid grid-cols-12 items-start gap-3.5">
            {/* Left Column: Upper Portrait + Minimal Graphic Note + Crisp Square Inset */}
            <div className="col-span-5 flex flex-col gap-4">
              <figure>
                <div className="aspect-[4/5] w-full overflow-hidden bg-white p-1 shadow-[0_6px_20px_-14px_rgba(23,23,23,0.18)]">
                  <SmartImage
                    src={photos[1]}
                    alt="Personal editorial portrait 02"
                    className="h-full w-full object-cover object-[center_20%]"
                  />
                </div>
              </figure>

              <div className="border-l border-ink/20 pl-2.5 py-0.5">
                <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-muted">
                  Edition Notes
                </p>
                <p className="mt-1 font-magazine text-[13px] italic leading-snug text-ink/80">
                  Unfiltered.
                  <br />
                  Unmistakably yours.
                </p>
              </div>

              <figure>
                <div className="aspect-square w-full overflow-hidden bg-white p-1 shadow-[0_6px_20px_-14px_rgba(23,23,23,0.18)]">
                  <SmartImage
                    src={photos[0]}
                    alt="Personal editorial portrait 01"
                    className="h-full w-full object-cover object-[center_20%]"
                  />
                </div>
              </figure>
            </div>

            {/* Right Column: Tall Commanding Editorial Feature Photo */}
            <div className="col-span-7 pt-5">
              <figure>
                <div className="aspect-[3/4.7] w-full overflow-hidden bg-white p-1.5 shadow-[0_12px_28px_-16px_rgba(23,23,23,0.2)]">
                  <SmartImage
                    src={photos[2]}
                    alt="Personal editorial portrait 03"
                    className="h-full w-full object-cover object-[center_20%]"
                  />
                </div>
              </figure>
              <div className="mt-3 flex items-center justify-between text-[9.5px] uppercase tracking-[0.18em] text-muted">
                <span>Series 02</span>
                <span>VESTRA</span>
              </div>
            </div>
          </div>

          {/* Shayari 02 — Cleanly placed below photos */}
          <footer className="mt-8 border-t border-ink/12 pt-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-editorial-accent">
                02 · Individuality
              </span>
              <span className="text-[10px] tracking-[0.14em] text-muted">
                Wear Your अंदाज़.
              </span>
            </div>
            <blockquote className="font-magazine text-[21.5px] font-normal leading-[1.52] tracking-[-0.005em] text-ink">
              <p>Na trend ki talaash, na bheed ka khayaal;</p>
              <p className="mt-1 italic">
                I dress like myself, and that&apos;s the whole style.
              </p>
            </blockquote>
          </footer>
        </article>

        {/* ================================================================
            MAGAZINE 03 — ARTISTIC EXPRESSION
            Exhibition Mat Centerpiece + Staggered Art-Book Diptych
           ================================================================ */}
        <article
          ref={spreadRefs[2]}
          aria-label="Magazine 03 — Artistic Expression"
          className="px-5 pt-11 pb-8"
        >
          {/* Spread Header */}
          <div className="mb-5 flex items-baseline justify-between border-b border-line pb-2.5">
            <span className="font-magazine text-[15px] tracking-[0.18em] text-ink">
              03 <span className="text-muted/60">/ 03</span>
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted">
              Artistic Expression
            </span>
          </div>

          {/* Asymmetric Editorial Collage 03 — Gallery Triptych */}
          <div className="space-y-4">
            {/* Full-Width Matted Exhibition Centerpiece */}
            <figure className="border border-line bg-white p-2.5 shadow-[0_10px_28px_-18px_rgba(23,23,23,0.16)]">
              <div className="aspect-[4/3] w-full overflow-hidden bg-stone/30">
                <SmartImage
                  src={photos[2]}
                  alt="Personal editorial portrait 03"
                  className="h-full w-full object-cover object-[center_20%]"
                />
              </div>
              <figcaption className="mt-2 flex items-center justify-between px-0.5 text-[9.5px] uppercase tracking-[0.18em] text-muted">
                <span>Plate 03</span>
                <span>Original Print</span>
              </figcaption>
            </figure>

            {/* Asymmetric Staggered Diptych */}
            <div className="grid grid-cols-12 items-start gap-3.5">
              <figure className="col-span-7">
                <div className="aspect-[4/5] w-full overflow-hidden border border-line bg-white p-1.5">
                  <SmartImage
                    src={photos[0]}
                    alt="Personal editorial portrait 01"
                    className="h-full w-full object-cover object-[center_20%]"
                  />
                </div>
              </figure>

              <div className="col-span-5 flex flex-col">
                <div className="mb-3 flex items-center justify-between pt-2 text-[9.5px] uppercase tracking-[0.18em] text-muted">
                  <span>01 / 02</span>
                  <span className="h-px w-8 bg-ink/20" aria-hidden="true" />
                </div>
                <figure>
                  <div className="aspect-[3/4] w-full overflow-hidden border border-line bg-white p-1.5">
                    <SmartImage
                      src={photos[1]}
                      alt="Personal editorial portrait 02"
                      className="h-full w-full object-cover object-[center_20%]"
                    />
                  </div>
                </figure>
              </div>
            </div>
          </div>

          {/* Shayari 03 — Cleanly placed below photos */}
          <footer className="mt-8 border-t border-ink/12 pt-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-editorial-accent">
                03 · Artistic Expression
              </span>
              <span className="text-[10px] tracking-[0.14em] text-muted">
                Wear Your अंदाज़.
              </span>
            </div>
            <blockquote className="font-magazine text-[21.5px] font-normal leading-[1.52] tracking-[-0.005em] text-ink">
              <p>Har din ek naya rang, har rang ki apni baat;</p>
              <p className="mt-1 italic">Some days are outfits, some become art.</p>
            </blockquote>
          </footer>
        </article>

        {/* CLOSING COLOPHON & FINAL CTA */}
        <div className="px-5 pt-4 pb-[max(2.25rem,calc(env(safe-area-inset-bottom)+1.5rem))]">
          <div className="rounded-[28px] border border-line bg-white/80 px-5 py-7 text-center shadow-[0_12px_32px_-18px_rgba(23,23,23,0.14)]">
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-ink">
              VESTRA
            </p>
            <p className="mt-1.5 font-magazine text-[17px] italic text-editorial-accent">
              Wear Your <span className="not-italic font-medium text-ink">अंदाज़</span>.
            </p>
            <p className="mx-auto mt-2.5 max-w-[26ch] text-xs leading-relaxed text-muted">
              Your three portraits are saved to your style profile whenever you wish to revisit
              them.
            </p>

            <button
              type="button"
              onClick={onEnterVestra}
              className="glass-dark mt-6 inline-flex min-h-[52px] w-full items-center justify-center rounded-full px-6 text-sm font-semibold text-white transition-all hover:bg-black active:scale-[0.985]"
            >
              {ctaLabel}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

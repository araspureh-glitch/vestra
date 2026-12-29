import { useRef, useState, type FormEvent } from 'react';
import { SmartImage } from '../SmartImage';

export interface AboutYouPreferences {
  name: string;
  styles: string[];
  colors: string[];
  goals: string[];
}

interface OnboardingAboutYouScreenProps {
  photos?: [string, string, string];
  initialPreferences?: Partial<AboutYouPreferences>;
  onComplete: (prefs: AboutYouPreferences) => void;
  onBack?: () => void;
}

const media = `${import.meta.env.BASE_URL}wardrobe/`;

const STYLE_OPTIONS = [
  'Minimal',
  'Streetwear',
  'Casual',
  'Old Money',
  'Sporty',
  'Ethnic Fusion',
  'Smart Casual',
  'Experimental',
] as const;

const COLOR_OPTIONS = [
  'Neutrals',
  'Black & White',
  'Pastels',
  'Earthy Tones',
  'Bright Colours',
] as const;

const GOAL_OPTIONS = [
  'Daily Outfits',
  'New Combinations',
  'Find My Style',
  'Occasion Wear',
  'Wardrobe Management',
] as const;

/**
 * Screen Three — Personalisation ("A little about you.")
 * Appears immediately after the three-photo magazine reveal and before the VESTRA home screen.
 * Collects name, style preferences, favourite colours, and styling goals on one editorial page.
 */
export function OnboardingAboutYouScreen({
  photos,
  initialPreferences,
  onComplete,
  onBack,
}: OnboardingAboutYouScreenProps) {
  const [name, setName] = useState(initialPreferences?.name ?? '');
  const [styles, setStyles] = useState<string[]>(initialPreferences?.styles ?? []);
  const [colors, setColors] = useState<string[]>(initialPreferences?.colors ?? []);
  const [goals, setGoals] = useState<string[]>(initialPreferences?.goals ?? []);
  const [nameError, setNameError] = useState('');

  const nameInputRef = useRef<HTMLInputElement>(null);

  const toggleOption = (
    value: string,
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setter((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
    );
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setNameError('Please enter your name to continue.');
      nameInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      nameInputRef.current?.focus();
      return;
    }

    setNameError('');
    onComplete({
      name: trimmed,
      styles,
      colors,
      goals,
    });
  };

  const renderPillGroup = (
    options: readonly string[],
    selected: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    groupLabel: string
  ) => (
    <div
      role="group"
      aria-label={groupLabel}
      className="mt-3.5 flex flex-wrap gap-2"
    >
      {options.map((option) => {
        const isSelected = selected.includes(option);
        return (
          <button
            key={option}
            type="button"
            aria-pressed={isSelected}
            onClick={() => toggleOption(option, setter)}
            className={`min-h-10 rounded-full border px-4 py-2 text-[13px] font-medium transition-all duration-200 active:scale-[0.97] ${
              isSelected
                ? 'border-[#0E0E10] bg-[#0E0E10] text-white shadow-[0_6px_16px_-8px_rgba(0,0,0,0.45)]'
                : 'border-black/[0.08] bg-[#F3F3F5] text-[#171717] hover:border-black/20 hover:bg-[#EAEAEF]'
            }`}
          >
            {option}
          </button>
        );
      })}
    </div>
  );

  return (
    <section
      aria-label="A little about you"
      className="animate-editorial-in relative flex min-h-dvh w-full flex-col bg-[#F5F5F6] text-[#151520] sm:h-full sm:min-h-0"
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex min-h-dvh flex-1 flex-col sm:min-h-0"
      >
        {/* Scrollable Editorial Page */}
        <div className="relative z-10 flex-1 px-4 pt-[max(0.9rem,env(safe-area-inset-top))] pb-7 no-scrollbar sm:overflow-y-auto sm:overscroll-contain sm:pt-2">
          {/* Minimal Brand Bar */}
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
                className="inline-flex min-h-9 items-center gap-1 rounded-full border border-black/[0.06] bg-white px-3.5 py-1.5 text-[12px] font-semibold text-[#171717] shadow-[0_2px_10px_-4px_rgba(0,0,0,0.08)] transition-colors hover:bg-[#FAF9F6]"
              >
                <svg
                  aria-hidden="true"
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m15 18-6-6 6-6" />
                </svg>
                <span>Magazine</span>
              </button>
            )}
          </header>

          {/* Magazine-Continuation Hero Header with Layered Editorial Mini-Triptych */}
          <div className="animate-type-in mt-5 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="inline-flex items-center rounded-full bg-[#0E0E10] px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white">
                STYLE PROFILE
              </span>
              <h1 className="mt-3 text-[clamp(2.15rem,9.5vw,2.55rem)] font-bold leading-[1.04] tracking-[-0.045em] text-[#151520]">
                A little
                <br />
                about you.
              </h1>
              <p className="mt-2.5 text-[13.5px] leading-[1.5] text-[#6d6f78]">
                Your style, your choices, your{' '}
                <span className="font-medium text-[#151520]">अंदाज़</span>.
              </p>
            </div>

            {photos && (
              <div
                aria-hidden="true"
                className="relative mt-1 h-[92px] w-[108px] shrink-0"
              >
                <div className="absolute left-0 top-3 h-[74px] w-[54px] -rotate-[8deg] overflow-hidden rounded-xl border-2 border-white bg-[#E5E5E8] shadow-sm">
                  <SmartImage
                    src={photos[0]}
                    alt=""
                    className="h-full w-full object-cover object-[center_20%]"
                  />
                </div>
                <div className="absolute left-[26px] top-0.5 z-10 h-[78px] w-[56px] rotate-[2deg] overflow-hidden rounded-xl border-2 border-white bg-[#E5E5E8] shadow-md">
                  <SmartImage
                    src={photos[1]}
                    alt=""
                    className="h-full w-full object-cover object-[center_20%]"
                  />
                </div>
                <div className="absolute right-0 top-3.5 z-20 h-[72px] w-[52px] rotate-[10deg] overflow-hidden rounded-xl border-2 border-white bg-[#E5E5E8] shadow-md">
                  <SmartImage
                    src={photos[2]}
                    alt=""
                    className="h-full w-full object-cover object-[center_20%]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Editorial Sections: 01 — 04 */}
          <div className="mt-6 space-y-4">
            {/* 01 — Your Name */}
            <section className="rounded-[24px] border border-black/[0.06] bg-white p-4 shadow-[0_6px_20px_-14px_rgba(23,23,23,0.1)]">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#7c7e87]">
                01 — Your Name
              </p>
              <label
                htmlFor="vestra-onboarding-name"
                className="mt-1.5 block text-[17px] font-bold tracking-[-0.025em] text-[#151520]"
              >
                What should we call you?
              </label>
              <input
                ref={nameInputRef}
                id="vestra-onboarding-name"
                type="text"
                autoComplete="given-name"
                maxLength={50}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (nameError) setNameError('');
                }}
                placeholder="Enter your name"
                aria-invalid={Boolean(nameError)}
                className={`mt-3 min-h-[48px] w-full rounded-2xl border bg-[#F7F7F8] px-4 text-[15px] font-medium text-[#151520] outline-none transition-colors placeholder:font-normal placeholder:text-[#8e9099] focus:bg-white ${
                  nameError
                    ? 'border-[#b43c32] focus:border-[#b43c32]'
                    : 'border-black/[0.08] focus:border-[#0E0E10]'
                }`}
              />
              {nameError && (
                <p
                  role="alert"
                  className="mt-2 text-[12px] font-medium text-[#b43c32]"
                >
                  {nameError}
                </p>
              )}
            </section>

            {/* 02 — Your Style */}
            <section className="rounded-[24px] border border-black/[0.06] bg-white p-4 shadow-[0_6px_20px_-14px_rgba(23,23,23,0.1)]">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#7c7e87]">
                  02 — Your Style
                </p>
                {styles.length > 0 && (
                  <span className="text-[11px] font-semibold text-[#151520]">
                    {styles.length} selected
                  </span>
                )}
              </div>
              <h2 className="mt-1.5 text-[17px] font-bold tracking-[-0.025em] text-[#151520]">
                What&apos;s your kind of <span className="font-semibold">अंदाज़</span>?
              </h2>
              {renderPillGroup(STYLE_OPTIONS, styles, setStyles, 'Your Style')}
            </section>

            {/* 03 — Favourite Colours */}
            <section className="rounded-[24px] border border-black/[0.06] bg-white p-4 shadow-[0_6px_20px_-14px_rgba(23,23,23,0.1)]">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#7c7e87]">
                  03 — Favourite Colours
                </p>
                {colors.length > 0 && (
                  <span className="text-[11px] font-semibold text-[#151520]">
                    {colors.length} selected
                  </span>
                )}
              </div>
              <h2 className="mt-1.5 text-[17px] font-bold tracking-[-0.025em] text-[#151520]">
                Which colours do you usually wear?
              </h2>
              {renderPillGroup(COLOR_OPTIONS, colors, setColors, 'Favourite Colours')}
            </section>

            {/* 04 — Your Styling Goal */}
            <section className="rounded-[24px] border border-black/[0.06] bg-white p-4 shadow-[0_6px_20px_-14px_rgba(23,23,23,0.1)]">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#7c7e87]">
                  04 — Your Styling Goal
                </p>
                {goals.length > 0 && (
                  <span className="text-[11px] font-semibold text-[#151520]">
                    {goals.length} selected
                  </span>
                )}
              </div>
              <h2 className="mt-1.5 text-[17px] font-bold tracking-[-0.025em] text-[#151520]">
                What should VESTRA help you with?
              </h2>
              {renderPillGroup(GOAL_OPTIONS, goals, setGoals, 'Your Styling Goal')}
            </section>
          </div>
        </div>

        {/* Sticky Bottom Full-Width Black Pill CTA */}
        <div className="sticky bottom-0 z-20 border-t border-black/[0.06] bg-[#F5F5F6]/92 px-4 pt-3 pb-[max(1.2rem,calc(env(safe-area-inset-bottom)+0.75rem))] backdrop-blur-md sm:relative">
          <button
            type="submit"
            className="flex min-h-[54px] w-full items-center justify-center rounded-full bg-[#0E0E10] px-6 text-[15px] font-semibold tracking-[-0.01em] text-white shadow-[0_10px_26px_-10px_rgba(0,0,0,0.48)] transition-all hover:bg-black active:scale-[0.985]"
          >
            Let&apos;s Get Started →
          </button>
        </div>
      </form>
    </section>
  );
}

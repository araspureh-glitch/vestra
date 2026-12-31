import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { SmartImage } from './components/SmartImage';
import { SmartUploadFlow } from './components/smart-upload/SmartUploadFlow';
import {
  OnboardingUploadScreen,
  type OnboardingPhotos,
} from './components/onboarding/OnboardingUploadScreen';
import { PersonalisedMagazineReveal } from './components/onboarding/PersonalisedMagazineReveal';
import {
  OnboardingAboutYouScreen,
  type AboutYouPreferences,
} from './components/onboarding/OnboardingAboutYouScreen';
import {
  processImageFile,
  saveOriginalImageFile,
  saveUploadedImage,
} from './utils/imageStorage';

const media = `${import.meta.env.BASE_URL}wardrobe/`;
const categories = ['Tops', 'Bottoms', 'Outerwear', 'Shoes', 'Accessories'] as const;
type Category = (typeof categories)[number];

type Item = {
  id: string;
  name: string;
  category: Category;
  image: string;
  originalImage?: string;
  color?: string;
  colorHex?: string;
  brand?: string;
  extractedBg?: 'beige' | 'white' | 'transparent';
  favorite: boolean;
  notes: string;
  source?: 'sample' | 'user';
};

const slots = ['Top', 'Bottom', 'Shoes', 'Accessories', 'Layer'] as const;
const slotCategories: Category[] = ['Tops', 'Bottoms', 'Shoes', 'Accessories', 'Outerwear'];

type Outfit = {
  id: string;
  name: string;
  items: (string | null)[];
  favorite: boolean;
};

const pages = ['Home', 'My Closet', 'Style Studio', 'Profile'] as const;
type Page = (typeof pages)[number];

const sampleNames = [
  'Suede Bomber',
  'Oversized Poplin Shirt',
  'Wide-Leg Trousers',
  'Canvas Court Sneakers',
  'Leather Penny Loafers',
  'Oatmeal Knit Sweater',
  'Oversized Black Tee',
  'Heavyweight White Tee',
  'Indigo Straight Jeans',
  'Pleated Sand Trousers',
  'Vintage Denim Jacket',
  'Long Wool Coat',
  'Black Oxford Shirt',
  'Stone Cotton Tee',
  'Olive Utility Overshirt',
  'White Leather Sneakers',
  'Leather Ballet Flats',
  'Espresso Shoulder Bag',
  'Silver Link Watch',
  'Oval Sunglasses',
  'Chocolate Leather Belt',
  'Ivory Wool Scarf',
  'Tailored Black Trousers',
  'Leather Ankle Boots',
];

const categoryOrder = [
  2, 0, 1, 3, 3, 0, 0, 0, 1, 1, 2, 2, 0, 0, 2, 3, 3, 4, 4, 4, 4, 4, 1, 3,
];

const starterFavoriteIds = new Set(['1', '2', '3', '4', '5', '19', '20', '23']);

const initialItems: Item[] = sampleNames.map((name, i) => {
  const id = String(i + 1);
  return {
    id,
    name,
    category: categories[categoryOrder[i]],
    image: `${media}item-${String(i + 1).padStart(2, '0')}.webp`,
    favorite: starterFavoriteIds.has(id),
    notes: '',
    source: 'sample' as const,
  };
});

const edits = [
  {
    name: 'Tailored Monochrome',
    label: 'Evening edit',
    image: 'edit-tailored.webp',
    fullBleed: true,
    tone: '#5a626a',
    items: ['2', '23', '5', '20', '12'] as (string | null)[],
    filter: 'Tailored',
    description:
      'Sharp monochrome tailoring: an oversized white poplin shirt layered with a long wool coat, tailored black trousers, oval sunglasses, and leather penny loafers.',
  },
  {
    name: 'Poplin & Wide-Leg',
    label: 'Minimal edit',
    image: 'edit-shirt.webp',
    fullBleed: true,
    tone: '#c7c9cb',
    items: ['2', '3', '4', '19', null] as (string | null)[],
    filter: 'Shirts',
    description:
      'Effortless everyday minimalism: crisp oversized poplin paired with fluid wide-leg trousers, canvas court sneakers, and a brushed silver link watch.',
  },
  {
    name: 'Suede Bomber',
    label: 'Outfit of the day',
    image: 'edit-suede.webp',
    fullBleed: true,
    tone: '#a89986',
    items: ['8', '23', '24', '21', '1'] as (string | null)[],
    filter: 'Outerwear',
    description:
      'Warm textured suede bomber layered over a heavyweight white tee and tailored black trousers, finished with a chocolate leather belt and ankle boots.',
  },
];

const defaultProfile = {
  name: 'Guest',
  avatar: '',
  style: '',
  colors: '',
  preferred: 'Tops, Bottoms, Outerwear, Shoes',
};

type ProfileData = typeof defaultProfile & {
  customAvatar?: boolean;
  magazinePhotos?: [string, string, string];
  stylePreferences?: string[];
  favoriteColors?: string[];
  stylingGoals?: string[];
  onboardingCompleted?: boolean;
};

type AppStage = 'splash' | 'upload' | 'magazine' | 'about' | 'app';

const icons = {
  home: 'M4 10.5 12 4l8 6.5V19a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8.5Z M9.5 16.5c.8.8 1.6 1 2.5 1s1.7-.2 2.5-1',
  closet:
    'M9 7a3 3 0 1 1 4 2.83c-.6.2-1 .66-1 1.17v1m0 0-8.8 5A1.6 1.6 0 0 0 4 20h16a1.6 1.6 0 0 0 .8-3z',
  studio: 'm12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z',
  profile: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-1a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v1',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  diagonal: 'M6 18 18 6M8 6h10v10',
  heart:
    'M20.8 4.7a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.5 1-1a5.5 5.5 0 0 0 0-7.8Z',
  plus: 'M12 5v14M5 12h14',
  search: 'M21 21l-4.3-4.3M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',
  close: 'm6 6 12 12M18 6 6 18',
  shuffle:
    'M3 6h3c5 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3c1.5 0 2.7-1 3.8-2.5m4.4-7C15.3 7 16.5 6 18 6h3m-4-4 4 4-4 4',
  upload: 'M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5',
  back: 'm15 18-6-6 6-6',
  bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0',
  trash: 'M3 6h18m-2 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2',
  camera:
    'M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z M12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
} as const;

type Glyph = keyof typeof icons;

function Icon({
  name,
  size = 20,
  filled = false,
}: {
  name: Glyph;
  size?: number;
  filled?: boolean;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={icons[name]} />
    </svg>
  );
}

const button =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-all active:scale-[0.98]';
const dark = `${button} glass-dark text-white hover:bg-black`;
const light = `${button} glass-pill text-ink hover:bg-white/85`;
const iconButton =
  'grid h-10 w-10 shrink-0 place-items-center rounded-full glass-pill text-ink transition-all hover:bg-white/90 active:scale-95';
const inputStyle =
  'min-h-12 w-full rounded-2xl border border-white/80 bg-white/75 px-4 text-[16px] sm:text-sm text-ink backdrop-blur-md outline-none transition-colors focus:border-ink/60 focus:bg-white';
const overline = 'text-[11px] font-semibold uppercase tracking-[0.18em] text-muted';

function useLocal<T>(key: string, initial: T, onError?: () => void) {
  const [value, set] = useState<T>(() => {
    try {
      const data = localStorage.getItem(key);
      return data ? (JSON.parse(data) as T) : initial;
    } catch {
      return initial;
    }
  });
  const prevKey = useRef(key);
  const error = useRef(onError);
  error.current = onError;

  useEffect(() => {
    if (prevKey.current !== key) {
      prevKey.current = key;
      try {
        const data = localStorage.getItem(key);
        set(data ? (JSON.parse(data) as T) : initial);
      } catch {
        set(initial);
      }
      return;
    }
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      error.current?.();
    }
  }, [key, value]);
  return [value, set] as const;
}

function guessCategoryFromFilename(filename: string): Category {
  const lower = filename.toLowerCase();
  if (/(jacket|coat|blazer|hoodie|cardigan|bomber|trench|overshirt)/.test(lower)) return 'Outerwear';
  if (/(pant|trouser|jean|chino|short|skirt|denim)/.test(lower)) return 'Bottoms';
  if (/(shoe|sneaker|loafer|boot|heel|sandal|flat|derby)/.test(lower)) return 'Shoes';
  if (/(watch|bag|tote|belt|sunglass|glass|scarf|hat|cap|ring|chain)/.test(lower)) return 'Accessories';
  return 'Tops';
}

function cleanFileTitle(filename: string): string {
  return filename
    .replace(/\.[^.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (l) => l.toUpperCase());
}

function UserAvatar({
  src,
  name,
  className = 'h-10 w-10',
  textClass = 'text-sm',
}: {
  src?: string;
  name: string;
  className?: string;
  textClass?: string;
}) {
  if (src) {
    return (
      <SmartImage
        src={src}
        alt={`${name} profile portrait`}
        className={`${className} shrink-0 rounded-full object-cover object-[center_20%]`}
      />
    );
  }
  const initial = (name.trim().charAt(0) || 'V').toUpperCase();
  return (
    <span
      aria-hidden="true"
      className={`${className} ${textClass} grid shrink-0 place-items-center rounded-full bg-stone font-semibold text-ink`}
    >
      {initial}
    </span>
  );
}

function resolveEditImage(src: string): string {
  if (
    src.startsWith('idb://') ||
    src.startsWith('data:') ||
    src.startsWith('http://') ||
    src.startsWith('https://') ||
    src.startsWith('/')
  ) {
    return src;
  }
  return `${media}${src}`;
}

function StatusBar({ lightText = false }: { lightText?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none relative z-20 hidden h-12 shrink-0 items-end justify-between px-7 pb-2 text-sm font-bold sm:flex ${
        lightText ? 'text-white' : 'text-ink'
      }`}
    >
      <span>9:41</span>
      <svg viewBox="0 0 66 15" className="mb-0.5 h-[13px] w-[57px]" fill="currentColor">
        <rect x="0" y="9" width="3" height="5" rx="1" />
        <rect x="5" y="7" width="3" height="7" rx="1" />
        <rect x="10" y="4" width="3" height="10" rx="1" />
        <rect x="15" y="1" width="3" height="13" rx="1" />
        <path d="M23 5a11 11 0 0 1 16 0l-1.6 2a9 9 0 0 0-12.8 0Zm4 3a6 6 0 0 1 8 0l-1.6 2a4 4 0 0 0-4.8 0Zm3 3a1.4 1.4 0 1 1 2.8 0 1.4 1.4 0 0 1-2.8 0Z" />
        <rect x="45" y="2" width="18" height="11" rx="2" stroke="currentColor" fill="none" />
        <rect x="47" y="4" width="14" height="7" rx="1" />
        <rect x="64.5" y="5" width="1.5" height="5" rx=".7" />
      </svg>
    </div>
  );
}

/**
 * Screen 0 — Minimal Animated वestra Brand Splash Screen
 */
function WelcomeScreen({ onStart }: { onStart: () => void }) {
  const [exiting, setExiting] = useState(false);
  const triggered = useRef(false);

  const finish = () => {
    if (triggered.current) return;
    triggered.current = true;
    setExiting(true);
    window.setTimeout(() => {
      onStart();
    }, 420);
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      finish();
    }, 2350);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section
      aria-label="Welcome to VESTRA"
      onClick={finish}
      className={`relative flex h-full min-h-dvh w-full cursor-pointer flex-col overflow-hidden bg-[#F6F3F2] text-ink transition-opacity duration-500 ease-out sm:min-h-0 ${
        exiting ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <StatusBar />

      <div className="flex flex-1 items-center justify-center px-8 pb-8">
        <img
          src={`${media}vestra-logo.png`}
          alt="वestra"
          className="animate-splash-logo h-auto w-[clamp(158px,46vw,186px)] select-none object-contain"
        />
      </div>
    </section>
  );
}

/**
 * Look Detail Screen — Frosted Glass Editorial Detail Sheet
 */
function LookDetail({
  edit,
  heroItem,
  pieces,
  profile,
  onBack,
  onToggleHeroFav,
  onStyleLook,
  onInspectItem,
  onDetectClothes,
}: {
  edit: (typeof edits)[number];
  heroItem?: Item;
  pieces: Item[];
  profile: ProfileData;
  onBack: () => void;
  onToggleHeroFav: () => void;
  onStyleLook: () => void;
  onInspectItem: (id: string) => void;
  onDetectClothes?: () => void;
}) {
  return (
    <section
      aria-label={`${edit.name} outfit details`}
      className="animate-fade-in relative flex min-h-full flex-col"
    >
      {/* Upper Editorial Studio Backdrop */}
      <div
        className="relative isolate h-[clamp(285px,44dvh,380px)] shrink-0 overflow-hidden"
        style={{
          background: `linear-gradient(180deg, ${edit.tone}55 0%, #f7f6f2 100%)`,
        }}
      >
        <div className="absolute inset-x-4 top-[max(0.75rem,env(safe-area-inset-top))] z-10 flex items-center justify-between">
          <button
            type="button"
            className={`${iconButton} h-11 w-11`}
            onClick={onBack}
            aria-label="Back to collections"
          >
            <Icon name="back" size={18} />
          </button>
          {heroItem && (
            <button
              type="button"
              className={`${iconButton} h-11 w-11 ${heroItem.favorite ? 'text-[#c70828]' : ''}`}
              onClick={onToggleHeroFav}
              aria-pressed={heroItem.favorite}
              aria-label={`${heroItem.favorite ? 'Unfavourite' : 'Favourite'} ${heroItem.name}`}
            >
              <Icon name="heart" size={19} filled={heroItem.favorite} />
            </button>
          )}
        </div>

        <SmartImage
          src={resolveEditImage(edit.image)}
          alt={`Look from the ${edit.name} edit`}
          className={
            edit.fullBleed
              ? 'h-full w-full object-cover object-[center_22%]'
              : 'absolute left-[7%] top-0 h-[155%] w-[86%] object-contain object-top'
          }
        />

        <div className="absolute inset-x-0 bottom-8 flex justify-center">
          <span className="rounded-full border border-white/50 bg-black/25 px-3.5 py-1 text-[11px] font-semibold tracking-[0.22em] text-white backdrop-blur-md">
            Fashion &amp; Style
          </span>
        </div>
      </div>

      {/* Frosted Glass Sheet Panel */}
      <div className="glass-sheet relative -mt-6 flex flex-1 flex-col rounded-t-[36px] px-4 pt-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))]">
        <div className="glass-surface flex items-center gap-3 rounded-[30px] p-2">
          <SmartImage
            src={heroItem?.image ?? resolveEditImage(edit.image)}
            alt={heroItem?.name ?? edit.name}
            className="h-[100px] w-[35%] shrink-0 rounded-[24px] bg-stone object-cover"
          />
          <div className="min-w-0 py-1 pr-2">
            <span className="inline-block rounded-full border border-white/80 bg-white/80 px-2.5 py-0.5 text-[11px] font-semibold text-ink backdrop-blur-md">
              {edit.label}
            </span>
            <h2 className="mt-2 truncate text-[21px] font-semibold leading-none tracking-tight text-ink">
              {edit.name}
            </h2>
            <div className="mt-2 flex items-center gap-1.5 text-xs text-muted">
              <UserAvatar
                src={profile.avatar || profile.magazinePhotos?.[0]}
                name={profile.name}
                className="h-5 w-5"
                textClass="text-[10px]"
              />
              <span className="truncate">{profile.name}</span>
            </div>
          </div>
        </div>

        <p className="my-3.5 text-sm leading-relaxed text-muted">{edit.description}</p>

        {pieces.length > 0 && (
          <div className="mb-4">
            <div className="mb-2 flex items-center justify-between border-t border-ink/8 pt-3 text-xs">
              <span className="text-muted">From your wardrobe</span>
              <strong className="text-ink">
                {pieces.length} {pieces.length === 1 ? 'piece' : 'pieces'}
              </strong>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
              {pieces.map((piece) => (
                <button
                  key={piece.id}
                  type="button"
                  onClick={() => onInspectItem(piece.id)}
                  className="glass-pill flex w-[74px] shrink-0 flex-col items-center rounded-2xl p-1 text-center transition-all hover:bg-white/90"
                >
                  <SmartImage
                    src={piece.image}
                    alt={piece.name}
                    className="h-14 w-full rounded-xl bg-stone object-cover"
                  />
                  <span className="mt-1 w-full truncate text-[10px] font-medium text-ink">
                    {piece.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-auto grid gap-2">
          {onDetectClothes && (
            <button type="button" className={`${light} w-full`} onClick={onDetectClothes}>
              <Icon name="studio" size={16} /> Detect Clothes from This Photo
            </button>
          )}
          <button type="button" className={`${dark} w-full`} onClick={onStyleLook}>
            Style This Look
          </button>
        </div>
      </div>
    </section>
  );
}

function SectionHeading({
  eyebrow,
  title,
  action,
}: {
  eyebrow: string;
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
      <div>
        <p className={overline}>{eyebrow}</p>
        <h2 className="mt-1 font-editorial text-[30px] font-bold leading-none tracking-[-0.04em] text-ink">
          {title}
        </h2>
      </div>
      {action}
    </div>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="glass-surface grid min-h-32 place-items-center rounded-3xl border-dashed p-5 text-center text-sm text-muted">
      {children}
    </div>
  );
}

function ItemCard({
  item,
  onOpen,
  onFavorite,
}: {
  item: Item;
  onOpen: () => void;
  onFavorite: () => void;
}) {
  return (
    <article className="group relative min-w-0">
      <button
        type="button"
        onClick={onOpen}
        className="glass-surface block w-full rounded-[24px] p-1.5 pb-3 text-left transition-transform duration-300 hover:-translate-y-0.5"
      >
        <div className="relative aspect-[1.08] overflow-hidden rounded-[18px] bg-stone/80">
          <SmartImage
            src={item.image}
            alt={item.name}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
          />
        </div>
        <div className="px-1.5 pt-2.5">
          <h3 className="truncate text-[13px] font-semibold text-ink">{item.name}</h3>
          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted">
            <span className="truncate">{item.category}</span>
            {item.colorHex && (
              <span
                title={item.color}
                className="inline-block h-2 w-2 shrink-0 rounded-full border border-ink/15"
                style={{ backgroundColor: item.colorHex }}
              />
            )}
            {item.brand && <span className="truncate">· {item.brand}</span>}
          </div>
        </div>
      </button>

      <button
        type="button"
        aria-label={`${item.favorite ? 'Unfavorite' : 'Favorite'} ${item.name}`}
        aria-pressed={item.favorite}
        onClick={onFavorite}
        className={`absolute right-3 top-3 grid h-8 w-8 place-items-center bg-transparent transition-transform active:scale-90 drop-shadow-[0_1px_2px_rgba(255,255,255,0.85)] ${
          item.favorite ? 'text-[#c70828]' : 'text-ink/80 hover:text-ink'
        }`}
      >
        <Icon name="heart" size={18} filled={item.favorite} />
      </button>
    </article>
  );
}

/**
 * Liquid Frosted Glass Bottom Sheet Modal
 */
function SheetModal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={close}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 backdrop-blur-[4px] sm:absolute"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-sheet animate-modal-up max-h-[90dvh] w-full overflow-y-auto rounded-t-[32px] px-4 pt-3.5 pb-[max(1.75rem,calc(env(safe-area-inset-bottom)+1rem))] text-ink no-scrollbar sm:max-h-[88%] sm:px-5"
      >
        <div className="mx-auto mb-3.5 h-1 w-10 rounded-full bg-ink/15" />
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-editorial text-[26px] font-bold leading-tight tracking-[-0.03em]">
            {title}
          </h2>
          <button
            type="button"
            className={iconButton}
            onClick={close}
            aria-label="Close dialog"
          >
            <Icon name="close" size={17} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function EditItemForm({ item, save }: { item: Item; save: (value: Item) => void }) {
  const [image, setImage] = useState(item.image);
  const [source, setSource] = useState<'sample' | 'user'>(item.source ?? 'sample');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get('name')).trim();
    if (!name) {
      setError('Add an item name to continue.');
      return;
    }
    const brandVal = String(data.get('brand') ?? '').trim();
    save({
      ...item,
      name,
      image,
      source,
      brand: brandVal || undefined,
      category: data.get('category') as Category,
      notes: String(data.get('notes')).trim(),
    });
  }

  return (
    <form className="grid gap-4" onSubmit={submit}>
      <SmartImage
        src={image}
        alt="Garment preview"
        className="mx-auto aspect-square w-36 rounded-2xl bg-stone object-cover"
      />
      <label className="grid gap-1.5 text-sm font-semibold">
        Replace photo with your own
        <input
          type="file"
          accept="image/*"
          className="min-h-12 w-full rounded-2xl border border-white/80 bg-white/75 p-2 text-xs file:mr-2.5 file:rounded-full file:border-0 file:bg-stone file:px-3.5 file:py-2 file:text-xs file:font-semibold"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            setPending(true);
            setError('');
            try {
              const processed = await processImageFile(file, 900);
              const ref = await saveUploadedImage(processed);
              setImage(ref);
              setSource('user');
            } catch {
              setError('That photo could not be opened. Try a JPEG, PNG, or WebP file.');
            } finally {
              setPending(false);
            }
          }}
        />
      </label>

      <label className="grid gap-1.5 text-sm font-semibold">
        Item name
        <input
          className={inputStyle}
          name="name"
          maxLength={65}
          required
          defaultValue={item.name}
        />
      </label>

      <label className="grid gap-1.5 text-sm font-semibold">
        Category
        <select className={inputStyle} name="category" defaultValue={item.category}>
          {categories.map((cat) => (
            <option key={cat}>{cat}</option>
          ))}
        </select>
      </label>

      <label className="grid gap-1.5 text-sm font-semibold">
        Brand
        <input
          className={inputStyle}
          name="brand"
          maxLength={50}
          defaultValue={item.brand ?? ''}
          placeholder="Optional"
        />
      </label>

      <label className="grid gap-1.5 text-sm font-semibold">
        Notes
        <textarea
          rows={2}
          className={`${inputStyle} py-3`}
          name="notes"
          maxLength={350}
          defaultValue={item.notes}
          placeholder="Fit, fabric, or how you like to wear it"
        />
      </label>

      {error && (
        <p role="alert" className="text-xs font-medium text-[#8b392f]">
          {error}
        </p>
      )}

      <button type="submit" className={dark} disabled={pending}>
        {pending ? 'Preparing photo…' : 'Save Changes'}
      </button>
    </form>
  );
}

export default function App() {
  const [stage, setStage] = useState<AppStage>(() => {
    try {
      return sessionStorage.getItem('vestra-entered') === '1' ? 'app' : 'splash';
    } catch {
      return 'splash';
    }
  });
  const [onboardingDraft, setOnboardingDraft] = useState<OnboardingPhotos>([null, null, null]);
  const [uploadFromProfile, setUploadFromProfile] = useState(false);
  const [page, setPage] = useState<Page>('Home');
  const [navPulse, setNavPulse] = useState(0);
  const [notice, setNotice] = useState('');

  const storageError = () =>
    setNotice('Device storage is full or unavailable. Changes may not survive a refresh.');

  const [items, setItems] = useLocal<Item[]>('vestra-items-v9', initialItems, storageError);
  const [outfits, setOutfits] = useLocal<Outfit[]>(
    'vestra-outfits-v9',
    [
      { id: 'ootd-suede', name: edits[2].name, items: edits[2].items, favorite: true },
      { id: 'minimal-poplin', name: edits[1].name, items: edits[1].items, favorite: true },
      { id: 'evening-tailored', name: edits[0].name, items: edits[0].items, favorite: true },
      {
        id: 'weekend-denim',
        name: 'Weekend Denim Layers',
        items: ['6', '9', '16', '19', '11'],
        favorite: true,
      },
    ],
    storageError
  );
  const [profile, setProfile] = useLocal<ProfileData>(
    'vestra-profile-v9',
    defaultProfile,
    storageError
  );
  const [draft, setDraft] = useLocal<(string | null)[]>(
    'vestra-draft-v9',
    edits[2].items,
    storageError
  );

  const [activeEdit, setActiveEdit] = useState(2);
  const [editFilter, setEditFilter] = useState('All');
  const [showLook, setShowLook] = useState(false);

  const scrollArea = useRef<HTMLDivElement>(null);
  const homeHeading = useRef<HTMLHeadingElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const [category, setCategory] = useState<Category | 'All'>('All');
  const [query, setQuery] = useState('');
  const [onlyFav, setOnlyFav] = useState(false);
  const [onlyMine, setOnlyMine] = useState(false);

  const [dialog, setDialog] = useState<
    | { type: 'upload'; scanPhotoRef?: string }
    | { type: 'settings' | 'save' | 'updates' }
    | { type: 'detail' | 'edit' | 'remove'; id: string }
    | { type: 'picker'; index: number }
    | null
  >(null);
  const [detailPhotoView, setDetailPhotoView] = useState<'processed' | 'original'>('processed');

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good Morning!' : hour < 18 ? 'Good Afternoon!' : 'Good Evening!';

  const selectedItem =
    dialog && 'id' in dialog ? items.find((i) => i.id === dialog.id) : undefined;

  const selectedDraft = draft.map((id, index) =>
    items.find((i) => i.id === id && i.category === slotCategories[index])
  );

  const userItemCount = items.filter((i) => i.source === 'user').length;
  const sampleItemCount = items.filter((i) => i.source !== 'user').length;

  const closetItems = items.filter(
    (i) =>
      (category === 'All' || i.category === category) &&
      (!onlyFav || i.favorite) &&
      (!onlyMine || i.source === 'user') &&
      `${i.name} ${i.category} ${i.notes} ${i.brand ?? ''} ${i.color ?? ''}`
        .toLowerCase()
        .includes(query.trim().toLowerCase())
  );

  const favoriteOutfits = outfits.filter((outfit) => outfit.favorite);

  // Dynamically showcase every user's 3 onboarding photos on the Home fanned deck
  const hasPersonalEdits = Boolean(
    profile.magazinePhotos &&
      profile.magazinePhotos[0] &&
      profile.magazinePhotos[1] &&
      profile.magazinePhotos[2]
  );

  const homeEdits = hasPersonalEdits
    ? [
        {
          ...edits[0],
          name: 'Artistic Expression',
          label: 'Signature edit',
          image: profile.magazinePhotos![2],
          filter: 'Artistic',
          description:
            'Har din ek naya rang, har rang ki apni baat; Some days are outfits, some become art.',
        },
        {
          ...edits[1],
          name: 'Individuality',
          label: 'Personal edit',
          image: profile.magazinePhotos![1],
          filter: 'Individual',
          description:
            "Na trend ki talaash, na bheed ka khayaal; I dress like myself, and that's the whole style.",
        },
        {
          ...edits[2],
          name: 'Quiet Confidence',
          label: 'Outfit of the day',
          image: profile.magazinePhotos![0],
          filter: 'Confidence',
          description:
            'Jo dikhta hai, woh sirf libaas hai; Jo rehta hai, woh mera अंदाज़ hai.',
        },
      ]
    : edits;

  const homeFilters = hasPersonalEdits
    ? ['All', 'Confidence', 'Individual', 'Artistic']
    : ['All', 'Outerwear', 'Shirts', 'Tailored'];

  const active = homeEdits[activeEdit] ?? homeEdits[2];
  const heroItem = items.find(
    (item) => item.id === (active.items[0] ?? active.items[4])
  );
  const activeLookPieces = active.items
    .map((id) => items.find((item) => item.id === id))
    .filter((item): item is Item => Boolean(item));

  function startOnboarding() {
    setUploadFromProfile(false);
    setOnboardingDraft(
      profile.magazinePhotos ? [...profile.magazinePhotos] : [null, null, null]
    );
    setStage('upload');
  }

  function completePhotoUpload(photos: [string, string, string]) {
    setOnboardingDraft(photos);
    setProfile((prev) => ({
      ...prev,
      magazinePhotos: photos,
      avatar: prev.customAvatar ? prev.avatar : photos[0],
    }));
    setStage('magazine');
  }

  function enterVestraFromMagazine() {
    const finalPhotos: [string, string, string] | undefined =
      onboardingDraft[0] && onboardingDraft[1] && onboardingDraft[2]
        ? [onboardingDraft[0], onboardingDraft[1], onboardingDraft[2]]
        : profile.magazinePhotos;
    if (finalPhotos) {
      setProfile((prev) => ({
        ...prev,
        magazinePhotos: finalPhotos,
        avatar: prev.customAvatar ? prev.avatar : finalPhotos[0],
      }));
    }
    if (uploadFromProfile) {
      setUploadFromProfile(false);
      setStage('app');
      return;
    }
    setStage('about');
  }

  function completeAboutYou(prefs: AboutYouPreferences) {
    const finalPhotos: [string, string, string] | undefined =
      onboardingDraft[0] && onboardingDraft[1] && onboardingDraft[2]
        ? [onboardingDraft[0], onboardingDraft[1], onboardingDraft[2]]
        : profile.magazinePhotos;
    setProfile((prev) => ({
      ...prev,
      ...(finalPhotos ? { magazinePhotos: finalPhotos } : {}),
      avatar: prev.customAvatar ? prev.avatar : finalPhotos?.[0] ?? prev.avatar,
      name: prefs.name,
      style: prefs.styles.length ? prefs.styles.join(', ') : '',
      colors: prefs.colors.length ? prefs.colors.join(', ') : '',
      stylePreferences: prefs.styles,
      favoriteColors: prefs.colors,
      stylingGoals: prefs.goals,
      onboardingCompleted: true,
    }));
    setUploadFromProfile(false);
    setEditFilter('All');
    setActiveEdit(2);
    setPage('Home');
    setShowLook(false);
    setStage('app');
    try {
      sessionStorage.setItem('vestra-entered', '1');
    } catch {
      // ignore
    }
  }

  async function handleAvatarUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setNotice('Please select a valid image file.');
      return;
    }
    try {
      const { idbRef } = await saveOriginalImageFile(file);
      setProfile((prev) => ({ ...prev, avatar: idbRef, customAvatar: true }));
      setNotice('Profile photo updated.');
    } catch {
      setNotice('Could not open that photo. Please try another image.');
    }
  }

  function openSavedMagazine() {
    if (!profile.magazinePhotos) return;
    setOnboardingDraft([...profile.magazinePhotos]);
    setUploadFromProfile(true);
    setStage('magazine');
  }

  function openPhotoUpdaterFromProfile() {
    setOnboardingDraft(
      profile.magazinePhotos ? [...profile.magazinePhotos] : [null, null, null]
    );
    setUploadFromProfile(true);
    setStage('upload');
  }

  function openAboutYouFromProfile() {
    setUploadFromProfile(true);
    setStage('about');
  }

  // Structured onboarding preferences exposed to Style Studio for personalised styling & future recommendations
  const styleStudioPreferences = {
    styles: profile.stylePreferences ?? [],
    colors: profile.favoriteColors ?? [],
    goals: profile.stylingGoals ?? [],
  };

  function go(next: Page) {
    setPage(next);
    setNavPulse((n) => n + 1);
    setShowLook(false);
    scrollArea.current?.scrollTo({ top: 0, behavior: 'smooth' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openLook() {
    setShowLook(true);
    scrollArea.current?.scrollTo({ top: 0, behavior: 'smooth' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function backToCollections() {
    setShowLook(false);
    scrollArea.current?.scrollTo({ top: 0, behavior: 'smooth' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    requestAnimationFrame(() => homeHeading.current?.focus({ preventScroll: true }));
  }

  function openCloset(next: Category | 'All' = 'All', favorites = false, mine = false) {
    setCategory(next);
    setOnlyFav(favorites);
    setOnlyMine(mine);
    setQuery('');
    go('My Closet');
  }

  function favorite(id: string) {
    setItems((list) => list.map((i) => (i.id === id ? { ...i, favorite: !i.favorite } : i)));
  }

  function loadOutfit(ids: (string | null)[]) {
    setDraft(ids.map((id) => (items.some((item) => item.id === id) ? id : null)));
    go('Style Studio');
    setNotice('Loaded look into Style Studio.');
  }

  function styleSingleItem(item: Item) {
    const slotIndex = slotCategories.indexOf(item.category);
    if (slotIndex !== -1) {
      setDraft((prev) => prev.map((id, i) => (i === slotIndex ? item.id : id)));
    }
    setDialog(null);
    go('Style Studio');
    setNotice(`Added ${item.name} to Style Studio.`);
  }

  function randomize() {
    setDraft(
      slotCategories.map((cat, index) => {
        const pool = items.filter((item) => item.category === cat);
        const alternatives = pool.filter((item) => item.id !== draft[index]);
        const source = alternatives.length ? alternatives : pool;
        return source[Math.floor(Math.random() * source.length)]?.id ?? null;
      })
    );
    setNotice(
      items.length
        ? 'A new combination is ready.'
        : 'Add clothes to your closet before shuffling.'
    );
  }

  function removeItem(id: string) {
    setItems((list) => list.filter((i) => i.id !== id));
    setDraft((list) => list.map((entry) => (entry === id ? null : entry)));
    setOutfits((list) =>
      list.map((o) => ({ ...o, items: o.items.map((entry) => (entry === id ? null : entry)) }))
    );
    setDialog(null);
    setNotice('Item removed from your closet.');
  }

  function clearSampleItems() {
    const remainingIds = new Set(items.filter((i) => i.source === 'user').map((i) => i.id));
    setItems((list) => list.filter((i) => i.source === 'user'));
    setDraft((list) => list.map((id) => (id && remainingIds.has(id) ? id : null)));
    setOutfits((list) =>
      list.map((o) => ({
        ...o,
        items: o.items.map((id) => (id && remainingIds.has(id) ? id : null)),
      }))
    );
    setDialog(null);
    setNotice('Removed sample items. Only your clothes remain.');
  }

  function restoreSamples() {
    setItems((prev) => {
      const userOnes = prev.filter((i) => i.source === 'user');
      return [...userOnes, ...initialItems];
    });
    setDialog(null);
    setNotice('Restored sample catalogue alongside your pieces.');
  }

  function deleteOutfit(id: string) {
    setOutfits((list) => list.filter((o) => o.id !== id));
    setNotice('Outfit removed from lookbook.');
  }

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 3200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function renderItem(item: Item) {
    return (
      <ItemCard
        key={item.id}
        item={item}
        onOpen={() => {
          setDetailPhotoView('processed');
          setDialog({ type: 'detail', id: item.id });
        }}
        onFavorite={() => favorite(item.id)}
      />
    );
  }

  function renderOutfits(list: Outfit[], allowDelete = false) {
    if (!list.length) {
      return <Empty>No outfits here yet. Save a combination from the Style Studio.</Empty>;
    }
    return (
      <div className="grid gap-3.5">
        {list.map((outfit) => {
          const previewItems = outfit.items
            .map((id) => items.find((item) => item.id === id))
            .filter((item): item is Item => Boolean(item))
            .slice(0, 3);
          return (
            <article
              className="glass-surface relative overflow-hidden rounded-[28px] p-1.5"
              key={outfit.id}
            >
              <button
                type="button"
                className="block w-full text-left"
                onClick={() => loadOutfit(outfit.items)}
              >
                <div className="grid h-36 grid-cols-3 gap-1 overflow-hidden rounded-[22px]">
                  {[0, 1, 2].map((idx) =>
                    previewItems[idx] ? (
                      <SmartImage
                        key={previewItems[idx].id}
                        src={previewItems[idx].image}
                        alt={previewItems[idx].name}
                        className="h-36 w-full bg-stone object-cover"
                      />
                    ) : (
                      <div key={idx} className="h-36 w-full bg-stone/60" />
                    )
                  )}
                </div>
                <div className="flex min-h-12 items-center justify-between gap-2 px-3 text-sm font-semibold text-ink">
                  <span className="truncate">{outfit.name}</span>
                  <Icon name="diagonal" size={16} />
                </div>
              </button>

              <div className="absolute right-3 top-3 flex items-center gap-1.5">
                {allowDelete && (
                  <button
                    type="button"
                    aria-label={`Delete ${outfit.name}`}
                    onClick={() => deleteOutfit(outfit.id)}
                    className={`${iconButton} h-8 w-8`}
                  >
                    <Icon name="trash" size={14} />
                  </button>
                )}
                <button
                  type="button"
                  className={`grid h-8 w-8 place-items-center bg-transparent transition-transform active:scale-90 drop-shadow-[0_1px_2px_rgba(255,255,255,0.85)] ${
                    outfit.favorite ? 'text-[#c70828]' : 'text-ink/80 hover:text-ink'
                  }`}
                  aria-label={`${outfit.favorite ? 'Unfavorite' : 'Favorite'} ${outfit.name}`}
                  aria-pressed={outfit.favorite}
                  onClick={() =>
                    setOutfits((prev) =>
                      prev.map((o) =>
                        o.id === outfit.id ? { ...o, favorite: !o.favorite } : o
                      )
                    )
                  }
                >
                  <Icon name="heart" filled={outfit.favorite} size={18} />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    );
  }

  const navIcons: Glyph[] = ['home', 'closet', 'studio', 'profile'];
  const dockLabels = ['Home', 'Closet', 'Studio', 'Profile'];

  return (
    <div className="min-h-screen min-h-dvh w-full sm:flex sm:h-dvh sm:items-center sm:justify-center sm:overflow-hidden sm:p-5">
      <div className="relative mx-auto flex min-h-screen min-h-dvh w-full flex-col overflow-x-clip bg-bg text-ink sm:h-[852px] sm:min-h-0 sm:max-h-[calc(100dvh-2.5rem)] sm:max-w-[412px] sm:overflow-hidden sm:rounded-[48px] sm:border-[6px] sm:border-[#1c1c1e] sm:shadow-phone">
        {/* Soft Warm Alabaster Ambient Light Orbs (makes frosted glass genuinely luminous!) */}
        {stage === 'app' && (
          <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden sm:absolute">
            <div className="absolute -right-14 -top-10 h-60 w-60 rounded-full bg-[#dfd1be]/55 blur-3xl" />
            <div className="absolute -left-16 top-[36%] h-64 w-64 rounded-full bg-[#c9d6da]/45 blur-3xl" />
            <div className="absolute bottom-20 right-[-30px] h-56 w-56 rounded-full bg-[#d9cebe]/50 blur-3xl" />
          </div>
        )}

        {stage === 'splash' ? (
          <WelcomeScreen onStart={startOnboarding} />
        ) : stage === 'upload' ? (
          <div className="flex min-h-dvh w-full flex-col bg-[#F5F5F6] sm:h-full sm:min-h-0">
            <StatusBar />
            <div className="flex-1 sm:min-h-0">
              <OnboardingUploadScreen
                initialPhotos={onboardingDraft}
                onComplete={completePhotoUpload}
              />
            </div>
          </div>
        ) : stage === 'magazine' &&
          onboardingDraft[0] &&
          onboardingDraft[1] &&
          onboardingDraft[2] ? (
          <div className="relative flex min-h-dvh w-full flex-col overflow-hidden bg-[#0c0c0c] sm:h-full sm:min-h-0">
            <div className="pointer-events-none absolute inset-x-0 top-0 z-30">
              <StatusBar lightText />
            </div>
            <PersonalisedMagazineReveal
              photos={[onboardingDraft[0], onboardingDraft[1], onboardingDraft[2]]}
              userName={profile.name}
              onEnterVestra={enterVestraFromMagazine}
              onEditPhotos={() => setStage('upload')}
            />
          </div>
        ) : stage === 'about' ? (
          <div className="flex min-h-dvh w-full flex-col bg-[#F5F5F6] sm:h-full sm:min-h-0">
            <StatusBar />
            <div className="flex-1 sm:min-h-0">
              <OnboardingAboutYouScreen
                photos={
                  onboardingDraft[0] && onboardingDraft[1] && onboardingDraft[2]
                    ? [onboardingDraft[0], onboardingDraft[1], onboardingDraft[2]]
                    : profile.magazinePhotos
                }
                initialPreferences={
                  profile.onboardingCompleted
                    ? {
                        name: profile.name,
                        styles: profile.stylePreferences ?? [],
                        colors: profile.favoriteColors ?? [],
                        goals: profile.stylingGoals ?? [],
                      }
                    : undefined
                }
                onComplete={completeAboutYou}
                onBack={
                  uploadFromProfile
                    ? () => setStage('app')
                    : onboardingDraft[0] && onboardingDraft[1] && onboardingDraft[2]
                    ? () => setStage('magazine')
                    : undefined
                }
              />
            </div>
          </div>
        ) : (
          <>
            <StatusBar />

            <div
              ref={scrollArea}
              className="relative z-10 flex-1 sm:overflow-y-auto sm:overscroll-contain no-scrollbar"
            >
              {showLook ? (
                <LookDetail
                  edit={active}
                  heroItem={heroItem}
                  pieces={activeLookPieces}
                  profile={profile}
                  onBack={backToCollections}
                  onToggleHeroFav={() => {
                    if (heroItem) favorite(heroItem.id);
                  }}
                  onStyleLook={() => loadOutfit(active.items)}
                  onInspectItem={(id) => setDialog({ type: 'detail', id })}
                  onDetectClothes={
                    hasPersonalEdits &&
                    (active.image.startsWith('idb://') || active.image.startsWith('data:'))
                      ? () => setDialog({ type: 'upload', scanPhotoRef: active.image })
                      : undefined
                  }
                />
              ) : (
                <>
                  {/* Seamless Sticky Frosted Header (no white bottom border) */}
                  <header className="sticky top-0 z-20 flex min-h-14 items-center justify-between gap-2.5 bg-gradient-to-b from-[#f7f6f2] via-[#f7f6f2]/85 to-transparent px-4 pt-[max(0.65rem,env(safe-area-inset-top))] pb-3 backdrop-blur-md sm:pt-2.5">
                    <button
                      type="button"
                      onClick={() => go('Profile')}
                      aria-label="Open profile"
                      className="flex min-h-10 max-w-[72%] items-center gap-2.5 rounded-full text-left"
                    >
                      <UserAvatar
                        src={profile.avatar || profile.magazinePhotos?.[0]}
                        name={profile.name}
                        className="h-10 w-10 border border-white/90 shadow-sm"
                      />
                      <span className="min-w-0">
                        <span className="block text-[11px] leading-tight text-muted">
                          {greeting}
                        </span>
                        <strong className="block truncate text-[15px] font-semibold text-ink">
                          {profile.name}
                        </strong>
                      </span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        className="glass-pill inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-ink transition-all hover:bg-white/90"
                        onClick={() => setDialog({ type: 'upload' })}
                        aria-label="Add my clothes"
                      >
                        <Icon name="plus" size={15} />
                        <span>Add</span>
                      </button>
                      <button
                        type="button"
                        className={`${iconButton} text-[#555565]`}
                        onClick={() => setDialog({ type: 'updates' })}
                        aria-label="Wardrobe updates"
                      >
                        <Icon name="bell" size={18} />
                      </button>
                    </div>
                  </header>

                  <main key={page} className="animate-tab-in px-4 pb-[calc(6.75rem+env(safe-area-inset-bottom))]">
                    {/* HOME SCREEN */}
                    {page === 'Home' && (
                      <>
                        <section className="pt-4 pb-4">
                          <h1
                            ref={homeHeading}
                            tabIndex={-1}
                            className="text-[clamp(2.15rem,10.2vw,2.7rem)] font-bold leading-[1.08] tracking-[-0.055em] text-[#1d1927] outline-none"
                          >
                            Wear Your
                            <br />
                            <span className="tracking-normal">अंदाज़</span>.
                          </h1>

                          {/* Frosted Glass Filter Pills (generous vertical padding so active pill shadow never clips) */}
                          <div className="-mx-4 mt-2.5 flex items-center gap-2 overflow-x-auto px-4 py-3 no-scrollbar">
                            {homeFilters.map((filter) => (
                              <button
                                key={filter}
                                type="button"
                                aria-pressed={editFilter === filter}
                                className={`min-h-10 shrink-0 rounded-full px-4 text-xs font-medium transition-all min-[380px]:text-sm ${
                                  editFilter === filter
                                    ? 'glass-dark text-white'
                                    : 'glass-pill text-muted hover:text-ink'
                                }`}
                                onClick={() => {
                                  setEditFilter(filter);
                                  const nextIdx =
                                    filter === 'All'
                                      ? 2
                                      : homeEdits.findIndex((e) => e.filter === filter);
                                  setActiveEdit(nextIdx >= 0 ? nextIdx : 2);
                                }}
                              >
                                {filter}
                              </button>
                            ))}
                          </div>

                          {/* Signature 3-Card Fanned Editorial Deck — compact height (~25% shorter) */}
                          <div className="relative isolate mx-auto mt-2.5 aspect-[1.42] w-full max-w-[360px]">
                            {homeEdits.map((edit, index) => {
                              const position =
                                index === activeEdit
                                  ? 2
                                  : ((index + 3 - activeEdit) % 3) - 1;
                              return (
                                <button
                                  key={`${edit.name}-${index}`}
                                  type="button"
                                  aria-label={
                                    position === 2
                                      ? `View ${edit.name}`
                                      : `Show ${edit.name}`
                                  }
                                  onClick={() => {
                                    if (position === 2) {
                                      openLook();
                                    } else {
                                      setActiveEdit(index);
                                      setEditFilter('All');
                                    }
                                  }}
                                  style={{ backgroundColor: edit.tone }}
                                  className={`group absolute overflow-hidden rounded-[22px] text-left text-white transition-[transform,left,top,box-shadow] duration-500 ${
                                    position === 2
                                      ? 'top-[18%] left-[48%] z-[3] h-[80%] w-[47%] rotate-[6deg] shadow-[0_18px_36px_-12px_rgba(23,23,23,0.28)]'
                                      : position === 1
                                      ? 'top-[3%] left-[25%] z-[2] h-[84%] w-[47%] -rotate-[10deg] shadow-[0_12px_24px_-12px_rgba(23,23,23,0.16)]'
                                      : 'top-[19%] left-[10%] z-[1] h-[78%] w-[45%] -rotate-[30deg]'
                                  }`}
                                >
                                  <SmartImage
                                    src={resolveEditImage(edit.image)}
                                    alt=""
                                    className={
                                      edit.fullBleed
                                        ? 'absolute inset-0 h-full w-full object-cover object-[center_15%] transition-transform duration-300 group-hover:scale-[1.045]'
                                        : 'absolute left-[4%] top-[28%] h-[106%] w-[94%] object-contain object-top transition-transform duration-300 group-hover:scale-[1.045]'
                                    }
                                  />

                                  {/* Subtle top scrim for clean direct text without any glass box or stroke */}
                                  <div className="pointer-events-none absolute inset-x-0 top-0 z-[2] bg-gradient-to-b from-black/55 via-black/20 to-transparent px-3 pt-2.5 pb-6">
                                    <p className="truncate text-[13px] font-bold leading-tight text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
                                      {edit.name}
                                    </p>
                                    <p className="mt-0.5 truncate text-[10px] font-medium leading-tight text-white/85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
                                      {edit.label}
                                    </p>
                                  </div>

                                  {position === 2 && (
                                    <span className="absolute bottom-2.5 right-2.5 z-[2] grid h-9 w-9 place-items-center rounded-full bg-black/50 text-white backdrop-blur-md">
                                      <Icon name="diagonal" size={16} />
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>

                          {/* Pagination Dots */}
                          <div
                            aria-hidden="true"
                            className="mt-2.5 flex h-4 items-center justify-center gap-1"
                          >
                            {[2, 1, 0].map((idx) => (
                              <span
                                key={idx}
                                className={`h-1 rounded-full transition-all ${
                                  activeEdit === idx ? 'w-5 bg-ink' : 'w-1.5 bg-ink/20'
                                }`}
                              />
                            ))}
                          </div>

                          {/* Primary Action Row */}
                          <div className="mt-4 grid grid-cols-2 gap-2.5">
                            <button
                              type="button"
                              className={`${light} px-3 text-[13px]`}
                              onClick={openLook}
                            >
                              View Look <Icon name="diagonal" size={15} />
                            </button>
                            <button
                              type="button"
                              className={`${dark} px-3 text-[13px]`}
                              onClick={() => go('Style Studio')}
                            >
                              <Icon name="plus" size={16} /> Create Outfit
                            </button>
                          </div>

                          {/* Quick "Add My Clothes" Glass Banner */}
                          <button
                            type="button"
                            onClick={() => setDialog({ type: 'upload' })}
                            className="glass-surface mt-3 flex w-full items-center justify-between gap-3 rounded-[24px] px-4 py-3 text-left transition-all hover:bg-white/85"
                          >
                            <div className="flex items-center gap-3">
                              <span className="glass-dark grid h-10 w-10 shrink-0 place-items-center rounded-full text-white">
                                <Icon name="camera" size={17} />
                              </span>
                              <div>
                                <p className="text-sm font-semibold text-ink">
                                  Add Your Own Clothes
                                </p>
                                <p className="text-[11px] text-muted">
                                  {userItemCount > 0
                                    ? `${userItemCount} personal ${
                                        userItemCount === 1 ? 'piece' : 'pieces'
                                      } added · Tap to upload more`
                                    : 'Upload 1 or multiple wardrobe photos at once'}
                                </p>
                              </div>
                            </div>
                            <Icon name="diagonal" size={16} />
                          </button>
                        </section>

                        {/* Footwear Showcase */}
                        <section className="mt-3 border-t border-ink/8 pt-6">
                          <SectionHeading
                            eyebrow="Footwear"
                            title="Footwear Edit"
                            action={
                              <button
                                type="button"
                                onClick={() => openCloset('Shoes')}
                                className="inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-ink hover:underline"
                              >
                                All Shoes <Icon name="arrow" size={15} />
                              </button>
                            }
                          />
                          {items.some((i) => i.category === 'Shoes') ? (
                            <div className="grid grid-cols-2 gap-3">
                              {items
                                .filter((i) => i.category === 'Shoes')
                                .map(renderItem)}
                            </div>
                          ) : (
                            <Empty>No shoes added yet.</Empty>
                          )}
                        </section>

                        {/* Recently Added Wardrobe */}
                        <section className="mt-8 border-t border-ink/8 pt-6">
                          <SectionHeading
                            eyebrow="The Wardrobe"
                            title="Recently Added"
                            action={
                              <button
                                type="button"
                                onClick={() => openCloset()}
                                className="inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-ink hover:underline"
                              >
                                View Closet <Icon name="arrow" size={15} />
                              </button>
                            }
                          />
                          {items.length ? (
                            <div className="grid grid-cols-2 gap-3">
                              {items
                                .filter((i) => i.category !== 'Shoes')
                                .slice(0, 4)
                                .map(renderItem)}
                            </div>
                          ) : (
                            <Empty>Your closet is empty. Add your clothes to get started.</Empty>
                          )}
                        </section>

                        {/* Favourite Outfits + Your Style */}
                        <div className="mt-8 grid gap-7 border-t border-ink/8 pt-7">
                          <section>
                            <SectionHeading
                              eyebrow="The Lookbook"
                              title="Favourite Outfits"
                            />
                            {renderOutfits(favoriteOutfits)}
                          </section>

                          <section className="glass-surface rounded-[28px] p-5">
                            <SectionHeading eyebrow="The Identity" title="Your Style" />
                            <p className="text-sm text-muted">
                              {profile.style ||
                                'Complete your style profile to personalise VESTRA.'}
                            </p>
                            {profile.colors && (
                              <p className="mt-2.5 text-sm font-semibold text-ink">
                                {profile.colors}
                              </p>
                            )}
                            <button
                              type="button"
                              className={`${light} mt-4 min-h-10 px-4 text-xs`}
                              onClick={() => go('Profile')}
                            >
                              Style Profile <Icon name="diagonal" size={14} />
                            </button>
                          </section>
                        </div>
                      </>
                    )}

                    {/* MY CLOSET SCREEN */}
                    {page === 'My Closet' && (
                      <div className="pt-5">
                        <SectionHeading
                          eyebrow="The Wardrobe"
                          title="My Closet"
                          action={
                            <button
                              type="button"
                              className={`${dark} min-h-10 px-4 text-xs`}
                              onClick={() => setDialog({ type: 'upload' })}
                            >
                              <Icon name="upload" size={15} /> Add My Clothes
                            </button>
                          }
                        />

                        {/* Search & Glass Filter Pills */}
                        <div className="mb-4 grid gap-3">
                          <label className="relative block">
                            <span className="sr-only">Search your closet</span>
                            <span className="pointer-events-none absolute left-4 top-3.5 text-muted">
                              <Icon name="search" size={18} />
                            </span>
                            <input
                              type="search"
                              value={query}
                              onChange={(e) => setQuery(e.target.value)}
                              placeholder="Search your wardrobe…"
                              className={`${inputStyle} pl-11`}
                            />
                          </label>

                          <div className="-mx-4 -my-1.5 flex items-center gap-2 overflow-x-auto px-4 py-3 no-scrollbar">
                            {(['All', ...categories] as const).map((cat) => (
                              <button
                                key={cat}
                                type="button"
                                aria-pressed={category === cat}
                                className={`${
                                  category === cat ? dark : light
                                } min-h-10 shrink-0 px-3.5 text-xs`}
                                onClick={() => setCategory(cat)}
                              >
                                {cat}
                              </button>
                            ))}
                            <button
                              type="button"
                              aria-pressed={onlyMine}
                              className={`${
                                onlyMine ? dark : light
                              } min-h-10 shrink-0 px-3.5 text-xs`}
                              onClick={() => setOnlyMine((v) => !v)}
                            >
                              My Photos ({userItemCount})
                            </button>
                            <button
                              type="button"
                              aria-pressed={onlyFav}
                              className={`${
                                onlyFav ? dark : light
                              } min-h-10 shrink-0 px-3.5 text-xs`}
                              onClick={() => setOnlyFav((v) => !v)}
                            >
                              <Icon name="heart" size={14} filled={onlyFav} /> Favourites
                            </button>
                          </div>
                        </div>

                        {/* Glass Collections Card */}
                        <div className="glass-surface mb-5 rounded-[24px] p-3">
                          <h2 className="text-xs font-semibold text-muted">Collections</h2>
                          <div className="mt-2 grid grid-cols-3 gap-1.5">
                            {(
                              [
                                { text: 'My Photos', category: 'All', mine: true },
                                { text: 'My Shoes', category: 'Shoes' },
                                { text: 'Favourites', category: 'All', fav: true },
                              ] as const
                            ).map((col) => (
                              <button
                                key={col.text}
                                type="button"
                                onClick={() =>
                                  openCloset(
                                    col.category,
                                    'fav' in col,
                                    'mine' in col
                                  )
                                }
                                className="flex min-h-10 items-center justify-between gap-1 rounded-xl border border-white/75 bg-white/60 px-2.5 text-left text-xs font-semibold text-ink transition-colors hover:bg-white"
                              >
                                <span className="truncate">{col.text}</span>
                                <Icon name="diagonal" size={13} />
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="mb-3.5 flex items-center justify-between gap-3">
                          <h2 className="font-editorial text-2xl font-bold tracking-[-0.03em]">
                            {onlyMine
                              ? 'My Uploaded Clothes'
                              : onlyFav
                              ? 'Favourite Pieces'
                              : category === 'All'
                              ? 'All Pieces'
                              : category}
                          </h2>
                          <span className="text-xs text-muted">
                            {closetItems.length}{' '}
                            {closetItems.length === 1 ? 'item' : 'items'}
                          </span>
                        </div>

                        {closetItems.length ? (
                          <div className="grid grid-cols-2 gap-3">
                            {closetItems.map(renderItem)}
                          </div>
                        ) : (
                          <Empty>
                            <div className="grid justify-items-center gap-3">
                              <p>
                                {onlyMine
                                  ? 'You have not uploaded your own clothes yet.'
                                  : items.length
                                  ? 'No pieces match. Try a different search or filter.'
                                  : 'Your wardrobe is empty. Add photos of your clothes to begin.'}
                              </p>
                              <button
                                type="button"
                                className={`${dark} min-h-10 px-4 text-xs`}
                                onClick={() => setDialog({ type: 'upload' })}
                              >
                                <Icon name="camera" size={15} /> Upload My Clothes
                              </button>
                            </div>
                          </Empty>
                        )}
                      </div>
                    )}

                    {/* STYLE STUDIO SCREEN */}
                    {page === 'Style Studio' && (
                      <div className="pt-5">
                        <SectionHeading
                          eyebrow="The Fitting Room"
                          title="Style Studio"
                        />

                        <div className="mb-4 grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            className={`${light} min-h-11 px-3 text-xs`}
                            onClick={randomize}
                          >
                            <Icon name="shuffle" size={16} /> Randomise
                          </button>
                          <button
                            type="button"
                            className={`${dark} min-h-11 px-3 text-xs disabled:cursor-not-allowed disabled:opacity-45`}
                            disabled={!selectedDraft.some(Boolean)}
                            onClick={() => setDialog({ type: 'save' })}
                          >
                            Save Outfit <Icon name="diagonal" size={15} />
                          </button>
                        </div>

                        <div className="grid gap-4">
                          {/* Frosted Glass Outfit Canvas */}
                          <section className="glass-surface rounded-[28px] p-4">
                            <p className={overline}>The Outfit Canvas</p>
                            <p className="mt-0.5 text-xs text-muted">
                              {selectedDraft.filter(Boolean).length} pieces · Tap any slot to
                              swap
                            </p>

                            {(styleStudioPreferences.styles.length > 0 ||
                              styleStudioPreferences.colors.length > 0 ||
                              styleStudioPreferences.goals.length > 0) && (
                              <div className="mt-2.5 flex flex-wrap gap-1.5">
                                {[
                                  ...styleStudioPreferences.styles.slice(0, 2),
                                  ...styleStudioPreferences.colors.slice(0, 1),
                                  ...styleStudioPreferences.goals.slice(0, 1),
                                ].map((pref) => (
                                  <span
                                    key={pref}
                                    className="rounded-full border border-ink/10 bg-white/75 px-2.5 py-0.5 text-[10.5px] font-medium text-ink"
                                  >
                                    {pref}
                                  </span>
                                ))}
                              </div>
                            )}

                            {selectedDraft.some(Boolean) ? (
                              <div className="mx-auto mt-3.5 grid auto-rows-[clamp(74px,21vw,94px)] grid-cols-3 gap-2">
                                {[0, 1, 2, 3, 4].map((index) => {
                                  const item = selectedDraft[index];
                                  const placement = [
                                    'col-start-2 row-start-1 row-span-2',
                                    'col-start-3 row-start-1 row-span-2',
                                    'col-start-1 col-span-2 row-start-3',
                                    'col-start-3 row-start-3',
                                    'col-start-1 row-start-1 row-span-2',
                                  ][index];
                                  return (
                                    <button
                                      key={index}
                                      type="button"
                                      aria-label={`${item ? 'Replace' : 'Choose'} ${slots[index]}`}
                                      onClick={() => setDialog({ type: 'picker', index })}
                                      className={`${placement} group relative grid min-w-0 place-items-center overflow-hidden rounded-2xl border border-white/90 bg-stone/75 backdrop-blur-md transition-all hover:border-ink/30`}
                                    >
                                      {item ? (
                                        <SmartImage
                                          src={item.image}
                                          alt={item.name}
                                          className="absolute inset-0 h-full w-full object-contain p-1 transition-transform duration-300 group-hover:scale-105"
                                        />
                                      ) : (
                                        <span className="grid justify-items-center gap-0.5 p-1 text-[11px] font-medium text-muted">
                                          <Icon name="plus" size={15} />
                                          <span>{slots[index]}</span>
                                        </span>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            ) : (
                              <div className="mt-4">
                                <Empty>
                                  Choose a piece from a slot below to begin building your
                                  outfit.
                                </Empty>
                              </div>
                            )}
                          </section>

                          {/* Frosted Glass Pieces List */}
                          <section className="glass-surface rounded-[28px] p-4">
                            <h2 className="font-editorial text-2xl font-bold tracking-[-0.03em]">
                              The Pieces
                            </h2>
                            <p className="mt-1 mb-3.5 text-xs text-muted">
                              Choose or replace pieces from your wardrobe.
                            </p>

                            <div className="grid gap-2">
                              {slots.map((slot, index) => (
                                <button
                                  key={slot}
                                  type="button"
                                  onClick={() => setDialog({ type: 'picker', index })}
                                  className="flex min-h-[60px] w-full items-center gap-3 rounded-2xl border border-white/80 bg-white/65 px-2.5 py-1.5 text-left backdrop-blur-md transition-colors hover:bg-white"
                                >
                                  <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-stone">
                                    {selectedDraft[index] ? (
                                      <SmartImage
                                        src={selectedDraft[index]!.image}
                                        alt=""
                                        className="h-full w-full object-cover"
                                      />
                                    ) : (
                                      <Icon name="plus" size={16} />
                                    )}
                                  </span>
                                  <span className="min-w-0 flex-1">
                                    <span className="block text-sm font-semibold text-ink">
                                      {slot}
                                    </span>
                                    <span className="block truncate text-xs text-muted">
                                      {selectedDraft[index]?.name ?? 'Select a piece'}
                                    </span>
                                  </span>
                                  <Icon name="diagonal" size={16} />
                                </button>
                              ))}
                            </div>

                            <button
                              type="button"
                              className="mt-3 min-h-10 rounded-lg px-2 text-xs font-semibold text-muted hover:text-ink hover:underline"
                              onClick={() => {
                                setDraft(slots.map(() => null));
                                setNotice('Outfit cleared.');
                              }}
                            >
                              Clear outfit
                            </button>
                          </section>
                        </div>
                      </div>
                    )}

                    {/* PROFILE SCREEN */}
                    {page === 'Profile' && (
                      <div className="pt-5">
                        <SectionHeading
                          eyebrow="The Identity"
                          title="Style Profile"
                          action={
                            <button
                              type="button"
                              className={`${light} min-h-10 px-4 text-xs`}
                              onClick={() => setDialog({ type: 'settings' })}
                            >
                              Settings <Icon name="diagonal" size={14} />
                            </button>
                          }
                        />

                        <section className="glass-surface grid gap-4 rounded-[28px] p-5">
                          <input
                            ref={avatarInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            aria-label="Upload profile photo"
                            onChange={handleAvatarUpload}
                          />
                          <div className="flex items-center gap-4">
                            <button
                              type="button"
                              onClick={() => avatarInputRef.current?.click()}
                              aria-label="Change profile photo"
                              className="group relative shrink-0 rounded-full focus-visible:outline-none"
                            >
                              <UserAvatar
                                src={profile.avatar || profile.magazinePhotos?.[0]}
                                name={profile.name}
                                className="h-20 w-20 border-2 border-white shadow-sm transition-opacity group-hover:opacity-90"
                                textClass="text-2xl"
                              />
                              <span className="absolute bottom-0 right-0 grid h-7 w-7 place-items-center rounded-full border-2 border-white bg-[#171717] text-white shadow-sm transition-transform group-hover:scale-105">
                                <Icon name="camera" size={13} />
                              </span>
                            </button>
                            <div className="min-w-0">
                              <h3 className="truncate font-editorial text-2xl font-bold tracking-[-0.03em]">
                                {profile.name}
                              </h3>
                              <p className="mt-1 text-xs leading-relaxed text-muted">
                                {profile.style || 'No style preferences added'}
                              </p>
                              <button
                                type="button"
                                onClick={() => avatarInputRef.current?.click()}
                                className="mt-1.5 text-[11px] font-semibold text-ink underline-offset-2 hover:underline"
                              >
                                Change photo
                              </button>
                            </div>
                          </div>

                          <dl className="grid grid-cols-2 gap-3 border-t border-ink/8 pt-4">
                            <div>
                              <dt className="text-xs font-semibold text-ink">
                                Favourite Colours
                              </dt>
                              <dd className="mt-1 text-xs text-muted">
                                {profile.colors || 'Not set'}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-xs font-semibold text-ink">
                                Preferred Categories
                              </dt>
                              <dd className="mt-1 text-xs text-muted">
                                {profile.preferred || 'Not set'}
                              </dd>
                            </div>
                            {profile.stylingGoals && profile.stylingGoals.length > 0 && (
                              <div className="col-span-2 border-t border-ink/8 pt-3">
                                <dt className="text-xs font-semibold text-ink">
                                  Styling Goals
                                </dt>
                                <dd className="mt-1.5 flex flex-wrap gap-1.5">
                                  {profile.stylingGoals.map((goal) => (
                                    <span
                                      key={goal}
                                      className="rounded-full border border-ink/10 bg-white/80 px-2.5 py-0.5 text-[11px] font-medium text-ink"
                                    >
                                      {goal}
                                    </span>
                                  ))}
                                </dd>
                              </div>
                            )}
                          </dl>

                          <button
                            type="button"
                            onClick={openAboutYouFromProfile}
                            className={`${light} min-h-10 w-full text-xs`}
                          >
                            Edit Style Preferences <Icon name="diagonal" size={14} />
                          </button>
                        </section>

                        <dl className="my-5 grid grid-cols-3 gap-2">
                          {[
                            [items.length, 'Closet pieces'],
                            [userItemCount, 'My photos'],
                            [outfits.length, 'Saved outfits'],
                          ].map(([value, label]) => (
                            <div
                              key={String(label)}
                              className="glass-surface rounded-2xl p-3.5"
                            >
                              <dt className="text-[11px] text-muted">{label}</dt>
                              <dd className="mt-1.5 font-editorial text-3xl font-bold tracking-[-0.03em]">
                                {value}
                              </dd>
                            </div>
                          ))}
                        </dl>

                        {/* Saved Personal Magazine Edition (from onboarding) */}
                        <section className="glass-surface mb-6 rounded-[28px] p-4">
                          <div className="flex items-baseline justify-between gap-2">
                            <div>
                              <p className={overline}>Personal Edition</p>
                              <h3 className="mt-1 font-magazine text-[24px] font-medium leading-none text-ink">
                                Your Magazine
                              </h3>
                            </div>
                            <span className="font-magazine text-xs italic text-muted">
                              Wear Your <span className="not-italic text-ink">अंदाज़</span>.
                            </span>
                          </div>

                          {profile.magazinePhotos ? (
                            <>
                              <div className="mt-3.5 grid grid-cols-3 gap-2">
                                {profile.magazinePhotos.map((photoRef, idx) => (
                                  <button
                                    key={`${photoRef}-${idx}`}
                                    type="button"
                                    onClick={openSavedMagazine}
                                    aria-label={`View Magazine portrait 0${idx + 1}`}
                                    className="overflow-hidden rounded-2xl border border-white/90 bg-white p-1 transition-transform hover:-translate-y-0.5"
                                  >
                                    <div className="aspect-[3/4] w-full overflow-hidden rounded-xl bg-stone/60">
                                      <SmartImage
                                        src={photoRef}
                                        alt={`Saved onboarding portrait 0${idx + 1}`}
                                        className="h-full w-full object-cover object-[center_20%]"
                                      />
                                    </div>
                                  </button>
                                ))}
                              </div>
                              <div className="mt-3.5 grid grid-cols-2 gap-2">
                                <button
                                  type="button"
                                  onClick={openSavedMagazine}
                                  className={`${dark} min-h-10 px-3 text-xs`}
                                >
                                  View Magazine <Icon name="diagonal" size={14} />
                                </button>
                                <button
                                  type="button"
                                  onClick={openPhotoUpdaterFromProfile}
                                  className={`${light} min-h-10 px-3 text-xs`}
                                >
                                  Update Photos
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() => setDialog({ type: 'upload' })}
                                className={`${light} mt-2 min-h-10 w-full px-3 text-xs`}
                              >
                                <Icon name="studio" size={14} /> Detect Clothes from Photos
                              </button>
                            </>
                          ) : (
                            <div className="mt-3">
                              <p className="text-xs leading-relaxed text-muted">
                                Upload three personal photos to generate your editorial magazine
                                reveal.
                              </p>
                              <button
                                type="button"
                                onClick={openPhotoUpdaterFromProfile}
                                className={`${dark} mt-3.5 min-h-10 w-full text-xs`}
                              >
                                Create Personal Magazine <Icon name="diagonal" size={14} />
                              </button>
                            </div>
                          )}
                        </section>

                        <SectionHeading
                          eyebrow="The Lookbook"
                          title="Saved Outfit Collection"
                        />
                        {renderOutfits(outfits, true)}
                      </div>
                    )}
                  </main>
                </>
              )}
            </div>

            {/* Compact 4-Circle Icon-Only Floating Pill Navigation Bar with Spring Sliding Pill & Icon Micro-Animations */}
            <nav
              aria-label="Main navigation"
              className="fixed inset-x-0 bottom-[max(6px,calc(env(safe-area-inset-bottom)*0.4))] z-30 mx-auto w-max rounded-full border border-white/95 bg-white/90 p-1.5 shadow-[0_14px_34px_-10px_rgba(23,23,23,0.16)] backdrop-blur-2xl sm:absolute sm:bottom-2.5"
            >
              <div className="relative flex items-center justify-center gap-1.5">
                {/* Soft inactive circle wells underneath */}
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 flex items-center gap-1.5">
                  {pages.map((entry) => (
                    <span
                      key={entry}
                      className="h-[54px] w-[54px] shrink-0 rounded-full bg-[#f4f4f6]"
                    />
                  ))}
                </div>

                {/* Spring-animated sliding black indicator pill */}
                <span
                  aria-hidden="true"
                  style={{
                    transform: `translateX(${Math.max(0, pages.indexOf(page)) * 60}px) scale(${
                      showLook ? 0.72 : 1
                    })`,
                  }}
                  className={`pointer-events-none absolute left-0 top-0 z-10 h-[54px] w-[54px] rounded-full bg-black shadow-[0_8px_18px_-6px_rgba(0,0,0,0.42)] transition-[transform,opacity] duration-[420ms] ease-[cubic-bezier(0.34,1.38,0.64,1)] ${
                    showLook ? 'opacity-0' : 'opacity-100'
                  }`}
                >
                  {navPulse > 0 && !showLook && (
                    <span
                      key={navPulse}
                      className="animate-nav-ring absolute inset-0 rounded-full border-2 border-white/45"
                    />
                  )}
                </span>

                {pages.map((entry, index) => {
                  const isActive = page === entry && !showLook;
                  const iconAnimClass = [
                    'animate-nav-home',
                    'animate-nav-closet',
                    'animate-nav-studio',
                    'animate-nav-profile',
                  ][index];
                  return (
                    <button
                      key={entry}
                      type="button"
                      onClick={() => go(entry)}
                      aria-current={isActive ? 'page' : undefined}
                      aria-label={entry}
                      title={entry}
                      className={`relative z-20 grid h-[54px] w-[54px] shrink-0 place-items-center rounded-full transition-[color,transform] duration-200 active:scale-[0.88] ${
                        isActive ? 'text-white' : 'text-[#6d707a] hover:text-ink'
                      }`}
                    >
                      <span
                        key={isActive ? `${entry}-${navPulse}` : entry}
                        className={`inline-flex ${isActive && navPulse > 0 ? iconAnimClass : ''}`}
                      >
                        <Icon name={navIcons[index]} size={21} />
                      </span>
                      <span className="sr-only">{dockLabels[index]}</span>
                    </button>
                  );
                })}
              </div>
            </nav>

            {/* Frosted Toast Notice */}
            {notice && (
              <div
                role="status"
                className="glass-dark animate-fade-in fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] left-1/2 z-40 w-max max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-full px-4 py-2.5 text-xs font-medium text-white sm:absolute sm:bottom-20"
              >
                {notice}
              </div>
            )}

            {/* FROSTED GLASS BOTTOM-SHEET MODALS */}
            {dialog?.type === 'upload' && (
              <SheetModal title="Add Clothes" close={() => setDialog(null)}>
                <SmartUploadFlow
                  onboardingPhotos={profile.magazinePhotos}
                  initialScanPhotoRef={dialog.scanPhotoRef}
                  onSaveItem={(newItem) => {
                    setItems((list) => [newItem, ...list]);
                    setDialog(null);
                    openCloset(newItem.category, false, false);
                    setNotice(`Saved "${newItem.name}" to My Closet.`);
                  }}
                  onSaveItems={(newItems) => {
                    setItems((list) => [...newItems, ...list]);
                    setDialog(null);
                    openCloset('All', false, true);
                    setNotice(
                      `Saved ${newItems.length} detected ${
                        newItems.length === 1 ? 'piece' : 'pieces'
                      } to My Closet.`
                    );
                  }}
                />
              </SheetModal>
            )}

            {dialog?.type === 'updates' && (
              <SheetModal title="Wardrobe Updates" close={() => setDialog(null)}>
                <p className="mb-4 text-sm text-muted">
                  {items.length
                    ? `You have ${items.length} pieces in your closet (${userItemCount} uploaded by you).`
                    : 'Upload your first piece to start building your wardrobe.'}
                </p>
                <div className="grid gap-2">
                  {items.slice(0, 4).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="flex min-h-12 items-center gap-3 rounded-2xl border border-white/80 bg-white/70 p-2 text-left text-sm font-semibold backdrop-blur-md hover:bg-white"
                      onClick={() => setDialog({ type: 'detail', id: item.id })}
                    >
                      <SmartImage
                        src={item.image}
                        alt=""
                        className="h-10 w-10 rounded-xl bg-stone object-cover"
                      />
                      <span className="min-w-0 flex-1 truncate">{item.name}</span>
                      <Icon name="diagonal" size={16} />
                    </button>
                  ))}
                </div>
              </SheetModal>
            )}

            {dialog?.type === 'detail' && selectedItem && (
              <SheetModal title={selectedItem.name} close={() => setDialog(null)}>
                <SmartImage
                  src={
                    detailPhotoView === 'original' && selectedItem.originalImage
                      ? selectedItem.originalImage
                      : selectedItem.image
                  }
                  alt={selectedItem.name}
                  className="mx-auto aspect-square w-full max-w-[240px] rounded-[24px] bg-stone object-contain shadow-sm"
                />

                {selectedItem.originalImage && selectedItem.image && (
                  <div className="mt-3 flex justify-center">
                    <div className="inline-flex rounded-full border border-white/80 bg-white/65 p-0.5 backdrop-blur-md">
                      <button
                        type="button"
                        onClick={() => setDetailPhotoView('processed')}
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                          detailPhotoView === 'processed'
                            ? 'bg-ink text-white'
                            : 'text-muted hover:text-ink'
                        }`}
                      >
                        Extracted
                      </button>
                      <button
                        type="button"
                        onClick={() => setDetailPhotoView('original')}
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                          detailPhotoView === 'original'
                            ? 'bg-ink text-white'
                            : 'text-muted hover:text-ink'
                        }`}
                      >
                        Original
                      </button>
                    </div>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                  <span>{selectedItem.category}</span>
                  {selectedItem.brand && <span>· {selectedItem.brand}</span>}
                  {selectedItem.color && (
                    <span className="inline-flex items-center gap-1 normal-case tracking-normal text-ink">
                      {selectedItem.colorHex && (
                        <span
                          className="inline-block h-2.5 w-2.5 rounded-full border border-ink/15"
                          style={{ backgroundColor: selectedItem.colorHex }}
                        />
                      )}
                      {selectedItem.color}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-sm text-muted">
                  {selectedItem.notes || 'No notes for this piece yet.'}
                </p>
                <div className="mt-5 grid gap-2">
                  <button
                    type="button"
                    className={`${dark} w-full`}
                    onClick={() => styleSingleItem(selectedItem)}
                  >
                    <Icon name="studio" size={16} /> Style in Studio
                  </button>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      className={`${light} px-2 text-xs`}
                      onClick={() => setDialog({ type: 'edit', id: selectedItem.id })}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className={`${light} px-2 text-xs ${
                        selectedItem.favorite ? 'text-[#c70828]' : ''
                      }`}
                      aria-pressed={selectedItem.favorite}
                      onClick={() => favorite(selectedItem.id)}
                    >
                      <Icon name="heart" size={15} filled={selectedItem.favorite} />
                      {selectedItem.favorite ? 'Saved' : 'Like'}
                    </button>
                    <button
                      type="button"
                      className={`${light} px-2 text-xs`}
                      onClick={() => setDialog({ type: 'remove', id: selectedItem.id })}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </SheetModal>
            )}

            {dialog?.type === 'edit' && selectedItem && (
              <SheetModal title="Edit Clothing" close={() => setDialog(null)}>
                <EditItemForm
                  item={selectedItem}
                  save={(updated) => {
                    setItems((list) =>
                      list.map((i) => (i.id === updated.id ? updated : i))
                    );
                    if (updated.category !== selectedItem.category) {
                      setDraft((list) => list.map((id) => (id === updated.id ? null : id)));
                      setOutfits((list) =>
                        list.map((o) => ({
                          ...o,
                          items: o.items.map((id) => (id === updated.id ? null : id)),
                        }))
                      );
                    }
                    setDialog(null);
                    setNotice('Clothing details updated.');
                  }}
                />
              </SheetModal>
            )}

            {dialog?.type === 'remove' && selectedItem && (
              <SheetModal title="Remove this piece?" close={() => setDialog(null)}>
                <p className="text-sm text-muted">
                  {selectedItem.name} will also be removed from any outfits that use it.
                </p>
                <div className="mt-5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    className={light}
                    onClick={() => setDialog({ type: 'detail', id: selectedItem.id })}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className={dark}
                    onClick={() => removeItem(selectedItem.id)}
                  >
                    Remove Piece
                  </button>
                </div>
              </SheetModal>
            )}

            {dialog?.type === 'picker' && (
              <SheetModal
                title={`Choose ${slots[dialog.index]}`}
                close={() => setDialog(null)}
              >
                {items.some((i) => i.category === slotCategories[dialog.index]) ? (
                  <div className="grid grid-cols-2 gap-3">
                    {items
                      .filter((i) => i.category === slotCategories[dialog.index])
                      .map((item) => {
                        const isPicked = draft[dialog.index] === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            className={`overflow-hidden rounded-2xl border p-1.5 pb-2.5 text-left text-xs font-semibold transition-all ${
                              isPicked
                                ? 'border-ink bg-white shadow-sm'
                                : 'border-white/80 bg-white/65 hover:bg-white'
                            }`}
                            aria-pressed={isPicked}
                            onClick={() => {
                              setDraft((list) =>
                                list.map((id, i) => (i === dialog.index ? item.id : id))
                              );
                              setDialog(null);
                            }}
                          >
                            <SmartImage
                              src={item.image}
                              alt=""
                              className="aspect-[1.25] w-full rounded-xl bg-stone object-cover"
                            />
                            <span className="block truncate px-1.5 pt-2">{item.name}</span>
                          </button>
                        );
                      })}
                  </div>
                ) : (
                  <Empty>
                    <div className="grid justify-items-center gap-3">
                      <p>No pieces in this category yet.</p>
                      <button
                        type="button"
                        className={`${dark} min-h-10 px-4 text-xs`}
                        onClick={() => setDialog({ type: 'upload' })}
                      >
                        Upload Clothes
                      </button>
                    </div>
                  </Empty>
                )}

                {draft[dialog.index] && (
                  <button
                    type="button"
                    className={`${light} mt-4 w-full`}
                    onClick={() => {
                      setDraft((list) =>
                        list.map((id, i) => (i === dialog.index ? null : id))
                      );
                      setDialog(null);
                    }}
                  >
                    Remove from Outfit
                  </button>
                )}
              </SheetModal>
            )}

            {dialog?.type === 'save' && (
              <SheetModal title="Save Outfit" close={() => setDialog(null)}>
                <form
                  className="grid gap-4"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const data = new FormData(event.currentTarget);
                    const name = String(data.get('name')).trim();
                    if (!name) return;
                    setOutfits((list) => [
                      {
                        id: `outfit-${Date.now()}`,
                        name,
                        items: selectedDraft.map((item) => item?.id ?? null),
                        favorite: data.has('favorite'),
                      },
                      ...list,
                    ]);
                    setDialog(null);
                    setNotice('Outfit saved to your lookbook.');
                  }}
                >
                  <label className="grid gap-1.5 text-sm font-semibold">
                    Outfit name
                    <input
                      name="name"
                      className={inputStyle}
                      maxLength={65}
                      required
                      placeholder="e.g. A Quiet Sunday"
                    />
                  </label>
                  <label className="flex min-h-11 items-center gap-2.5 text-sm">
                    <input
                      type="checkbox"
                      name="favorite"
                      defaultChecked
                      className="h-4 w-4 accent-ink"
                    />
                    Add to favourite outfits
                  </label>
                  <button type="submit" className={dark}>
                    Save to Lookbook
                  </button>
                </form>
              </SheetModal>
            )}

            {dialog?.type === 'settings' && (
              <SheetModal title="Profile & Wardrobe" close={() => setDialog(null)}>
                <div className="mb-4 flex items-center gap-3.5 rounded-2xl bg-white/70 p-3">
                  <UserAvatar
                    src={profile.avatar || profile.magazinePhotos?.[0]}
                    name={profile.name}
                    className="h-14 w-14 border border-white shadow-sm"
                    textClass="text-lg"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-ink">Profile Photo</p>
                    <p className="mt-0.5 text-[11px] text-muted">
                      Auto-selected from onboarding or choose your own.
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => avatarInputRef.current?.click()}
                        className="rounded-full bg-[#171717] px-3 py-1 text-[11px] font-semibold text-white hover:bg-black"
                      >
                        Choose from gallery
                      </button>
                      {profile.magazinePhotos && (
                        <div className="flex items-center gap-1">
                          {profile.magazinePhotos.map((photoRef, idx) => (
                            <button
                              key={`${photoRef}-${idx}`}
                              type="button"
                              aria-label={`Use onboarding photo 0${idx + 1} as profile photo`}
                              onClick={() => {
                                setProfile((prev) => ({
                                  ...prev,
                                  avatar: photoRef,
                                  customAvatar: true,
                                }));
                                setNotice('Profile photo updated.');
                              }}
                              className={`h-7 w-7 overflow-hidden rounded-full border-2 transition-transform hover:scale-105 ${
                                (profile.avatar || profile.magazinePhotos?.[0]) === photoRef
                                  ? 'border-ink'
                                  : 'border-white'
                              }`}
                            >
                              <SmartImage
                                src={photoRef}
                                alt=""
                                className="h-full w-full object-cover object-[center_20%]"
                              />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <form
                  className="grid gap-4"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const data = new FormData(event.currentTarget);
                    const name = String(data.get('name')).trim();
                    if (!name) return;
                    setProfile((prev) => ({
                      ...prev,
                      name,
                      style: String(data.get('style')).trim(),
                      colors: String(data.get('colors')).trim(),
                      preferred: String(data.get('preferred')).trim(),
                    }));
                    setDialog(null);
                    setNotice('Profile updated.');
                  }}
                >
                  {(
                    [
                      ['name', 'Name'],
                      ['style', 'Personal Style'],
                      ['colors', 'Favourite Colours'],
                      ['preferred', 'Preferred Categories'],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="grid gap-1.5 text-sm font-semibold">
                      {label}
                      <input
                        name={key}
                        className={inputStyle}
                        required={key === 'name'}
                        maxLength={80}
                        defaultValue={profile[key]}
                      />
                    </label>
                  ))}

                  <button type="submit" className={dark}>
                    Save Settings
                  </button>

                  {/* Wardrobe Sample Management */}
                  <div className="grid gap-2 border-t border-ink/10 pt-3">
                    {sampleItemCount > 0 ? (
                      <button
                        type="button"
                        className={`${light} text-xs`}
                        onClick={clearSampleItems}
                      >
                        Clear Sample Items (Keep Only My Clothes)
                      </button>
                    ) : (
                      <button
                        type="button"
                        className={`${light} text-xs`}
                        onClick={restoreSamples}
                      >
                        Restore Sample Catalogue
                      </button>
                    )}

                    <button
                      type="button"
                      className={`${light} text-xs`}
                      onClick={() => {
                        setDialog(null);
                        setStage('splash');
                        try {
                          sessionStorage.removeItem('vestra-entered');
                        } catch {
                          // ignore
                        }
                      }}
                    >
                      View Welcome Screen
                    </button>
                  </div>
                </form>
              </SheetModal>
            )}
          </>
        )}
      </div>
    </div>
  );
}

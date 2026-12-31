import React, { useEffect, useState, type FormEvent } from 'react';
import {
  ExternalLink,
  Globe,
  Link2,
  Loader2,
  Scissors,
  Search,
  Sparkles,
} from 'lucide-react';
import type { DetectedCategory } from '../../services/garmentDetection';
import {
  ProductPhotoCandidate,
  buildGoogleShoppingSearchUrl,
  buildPinterestSearchUrl,
  findStudioMatches,
  importProductFromUrl,
  resolveCandidateImage,
  searchOnlineProducts,
} from '../../services/onlineProductMatch';

interface OnlineMatchPickerProps {
  initialQuery: string;
  category: DetectedCategory;
  colorHex?: string;
  sourcePhotoUrl?: string;
  occlusionNotice?: boolean;
  onSelectPhoto: (imageUrl: string, suggestedTitle?: string) => void;
  onSwitchToCutout?: () => void;
  onUseOriginalPhoto?: () => void;
  onBack?: () => void;
}

type MatchTab = 'studio' | 'online' | 'link';

/**
 * Clean Studio & Online Product Photo Finder for VESTRA.
 * Lets users replace awkward worn-on-person cutouts (e.g., crossed arms) with
 * crisp studio catalogue photography, live online search matches, or any store product link.
 */
export const OnlineMatchPicker: React.FC<OnlineMatchPickerProps> = ({
  initialQuery,
  category,
  colorHex,
  sourcePhotoUrl,
  occlusionNotice,
  onSelectPhoto,
  onSwitchToCutout,
  onUseOriginalPhoto,
  onBack,
}) => {
  const [tab, setTab] = useState<MatchTab>('online');
  const [query, setQuery] = useState(initialQuery);
  const [studioMatches, setStudioMatches] = useState<ProductPhotoCandidate[]>(() =>
    findStudioMatches(initialQuery, category, colorHex, 8)
  );
  const [onlineMatches, setOnlineMatches] = useState<ProductPhotoCandidate[]>([]);
  const [searchingOnline, setSearchingOnline] = useState(false);
  const [onlineProvider, setOnlineProvider] = useState('');
  const [onlineError, setOnlineError] = useState('');
  const [selectingId, setSelectingId] = useState<string | null>(null);

  // Paste store/product link state
  const [productLink, setProductLink] = useState('');
  const [importingLink, setImportingLink] = useState(false);
  const [linkError, setLinkError] = useState('');

  // Keep instant studio matches synced with query edits
  useEffect(() => {
    setStudioMatches(findStudioMatches(query || initialQuery, category, colorHex, 8));
  }, [query, initialQuery, category, colorHex]);

  const runOnlineSearch = async (searchText: string) => {
    const q = searchText.trim();
    if (!q) return;
    setSearchingOnline(true);
    setOnlineError('');
    try {
      const res = await searchOnlineProducts(q, category);
      setOnlineMatches(res.results);
      setOnlineProvider(res.provider);
      if (res.error) setOnlineError(res.error);
    } finally {
      setSearchingOnline(false);
    }
  };

  // Fetch online results automatically the first time user switches to Online tab
  useEffect(() => {
    if (tab === 'online' && onlineMatches.length === 0 && !searchingOnline && !onlineError) {
      runOnlineSearch(query || initialQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setStudioMatches(findStudioMatches(query, category, colorHex, 8));
    if (tab === 'online') {
      runOnlineSearch(query);
    }
  };

  const handlePickCandidate = async (candidate: ProductPhotoCandidate) => {
    setSelectingId(candidate.id);
    setOnlineError('');
    try {
      const resolvedUrl = await resolveCandidateImage(candidate);
      onSelectPhoto(resolvedUrl, candidate.isExternal ? undefined : undefined);
    } catch {
      // Fallback to direct URL if proxy fails
      onSelectPhoto(candidate.imageUrl);
    } finally {
      setSelectingId(null);
    }
  };

  const handleImportLink = async (e: FormEvent) => {
    e.preventDefault();
    if (!productLink.trim()) return;
    setImportingLink(true);
    setLinkError('');
    try {
      const { imageDataUrl, title } = await importProductFromUrl(productLink);
      onSelectPhoto(imageDataUrl, title);
    } catch (err) {
      setLinkError(
        err instanceof Error ? err.message : 'Could not fetch a product photo from that URL.'
      );
    } finally {
      setImportingLink(false);
    }
  };

  return (
    <div className="grid gap-3.5">
      {/* Header context card showing uploaded source photo & detected item */}
      {sourcePhotoUrl && (
        <div className="flex items-center gap-3 rounded-[22px] border border-white/85 bg-white/75 p-2.5 backdrop-blur-md">
          <img
            src={sourcePhotoUrl}
            alt="Your uploaded photo"
            className="h-14 w-14 shrink-0 rounded-xl object-cover object-[center_20%]"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-ink">
              Matching: {initialQuery}
            </p>
            <p className="mt-0.5 text-[11px] leading-snug text-muted">
              {occlusionNotice
                ? 'Hands or arms covered part of the garment — pick a clean studio photo instead of a cutout.'
                : 'Choose a clean studio product photo so your closet looks seamless.'}
            </p>
          </div>
        </div>
      )}

      {/* Mode Switcher Tabs: Fashion Search / Studio Match / Paste Link */}
      <div className="grid grid-cols-3 gap-1.5 rounded-full bg-[#ECEAE4] p-1">
        {(
          [
            { id: 'online', label: 'Find Online', Icon: Globe },
            { id: 'studio', label: 'Studio Match', Icon: Sparkles },
            { id: 'link', label: 'Paste Link', Icon: Link2 },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full px-2 text-[11.5px] font-semibold transition-all ${
                active ? 'bg-[#171717] text-white shadow-sm' : 'text-muted hover:text-ink'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Search Bar (for Studio & Online Web tabs) */}
      {tab !== 'link' && (
        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. ivory cable knit sweater, white sneakers"
              className="min-h-11 w-full rounded-full border border-white/85 bg-white/85 pl-10 pr-4 text-[14px] sm:text-xs text-ink outline-none focus:border-ink/40 focus:bg-white"
            />
          </div>
          {tab === 'online' && (
            <button
              type="submit"
              disabled={searchingOnline || !query.trim()}
              className="glass-dark min-h-11 shrink-0 rounded-full px-4 text-xs font-semibold text-white disabled:opacity-45"
            >
              {searchingOnline ? '…' : 'Find'}
            </button>
          )}
        </form>
      )}

      {/* TAB 1: INSTANT CLEAN STUDIO CATALOGUE MATCHES */}
      {tab === 'studio' && (
        <div className="grid grid-cols-2 gap-2.5">
          {studioMatches.map((item) => {
            const busy = selectingId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={Boolean(selectingId)}
                onClick={() => handlePickCandidate(item)}
                className="group relative overflow-hidden rounded-[22px] border border-white/90 bg-white p-1.5 pb-2.5 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-ink/25 active:scale-[0.98]"
              >
                <div className="relative aspect-[1.05] w-full overflow-hidden rounded-[16px] bg-[#F4F3EF]">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="h-full w-full object-contain p-1 transition-transform duration-300 group-hover:scale-105"
                  />
                  {busy && (
                    <div className="absolute inset-0 grid place-items-center bg-white/75 backdrop-blur-xs">
                      <Loader2 className="h-5 w-5 animate-spin text-ink" />
                    </div>
                  )}
                </div>
                <p className="mt-2 truncate px-1 text-[12px] font-semibold text-ink">
                  {item.title}
                </p>
                <p className="truncate px-1 text-[10.5px] text-muted">{item.category}</p>
              </button>
            );
          })}
        </div>
      )}

      {/* TAB 2: LIVE ONLINE WEB SEARCH */}
      {tab === 'online' && (
        <div className="grid gap-3">
          {searchingOnline ? (
            <div className="glass-surface grid min-h-40 place-items-center rounded-[24px] p-5 text-center">
              <div className="grid justify-items-center gap-2">
                <Loader2 className="h-6 w-6 animate-spin text-ink" />
                <p className="text-xs font-medium text-muted">
                  Searching online for &ldquo;{query}&rdquo;…
                </p>
              </div>
            </div>
          ) : onlineMatches.length > 0 ? (
            <>
              <div className="flex items-center justify-between gap-2 px-1">
                <span className="truncate text-[11px] font-medium text-muted">
                  {onlineProvider === 'google-shopping'
                    ? 'Google Shopping studio results'
                    : 'Live fashion studio catalogues'}
                </span>
                <a
                  href={buildPinterestSearchUrl(query || initialQuery)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-ink hover:underline"
                >
                  Pinterest <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {onlineMatches.map((item) => {
                  const busy = selectingId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={Boolean(selectingId)}
                      onClick={() => handlePickCandidate(item)}
                      className="group relative overflow-hidden rounded-[22px] border border-white/90 bg-white p-1.5 pb-2.5 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-ink/25 active:scale-[0.98]"
                    >
                      <div className="relative aspect-[1.05] w-full overflow-hidden rounded-[16px] bg-[#F4F3EF]">
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="h-full w-full object-contain p-0.5 transition-transform duration-300 group-hover:scale-105"
                        />
                        {busy && (
                          <div className="absolute inset-0 grid place-items-center bg-white/75">
                            <Loader2 className="h-5 w-5 animate-spin text-ink" />
                          </div>
                        )}
                      </div>
                      <p className="mt-2 truncate px-1 text-[11.5px] font-semibold text-ink">
                        {item.title}
                      </p>
                      <p className="truncate px-1 text-[10px] text-muted">{item.source}</p>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="glass-surface grid justify-items-center gap-2.5 rounded-[24px] p-5 text-center">
              <p className="text-xs text-muted">
                {onlineError || `No fashion studio matches found for "${query}". Try a simpler term like "cable knit sweater" or "oxford shirt".`}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <a
                  href={buildPinterestSearchUrl(query || initialQuery)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="glass-dark inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-white"
                >
                  Search on Pinterest <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <a
                  href={buildGoogleShoppingSearchUrl(query || initialQuery)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="glass-pill inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-ink"
                >
                  Google Shopping <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
              <button
                type="button"
                onClick={() => setTab('link')}
                className="text-xs font-semibold text-ink underline underline-offset-2"
              >
                Or paste any Pinterest / store link
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PASTE ANY STORE PRODUCT LINK OR IMAGE URL */}
      {tab === 'link' && (
        <div className="glass-surface grid gap-3 rounded-[24px] p-4">
          <div>
            <p className="text-xs font-semibold text-ink">
              Import Clean Photo from Any Store Link
            </p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
              Find the exact item on Zara, H&amp;M, Uniqlo, Nike, Myntra, or Google Shopping and
              paste its product link or image URL below.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <a
              href={buildPinterestSearchUrl(query || initialQuery)}
              target="_blank"
              rel="noopener noreferrer"
              className="glass-pill inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold text-ink hover:bg-white"
            >
              Pinterest <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <a
              href={buildGoogleShoppingSearchUrl(query || initialQuery)}
              target="_blank"
              rel="noopener noreferrer"
              className="glass-pill inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold text-ink hover:bg-white"
            >
              Shopping <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <form onSubmit={handleImportLink} className="grid gap-2.5">
            <input
              type="url"
              required
              value={productLink}
              onChange={(e) => {
                setProductLink(e.target.value);
                if (linkError) setLinkError('');
              }}
              placeholder="https://www.zara.com/... or direct image URL"
              className="min-h-11 w-full rounded-2xl border border-ink/10 bg-white px-3.5 text-[14px] sm:text-xs text-ink outline-none focus:border-ink/50"
            />
            {linkError && (
              <p role="alert" className="text-[11.5px] font-medium text-[#8b392f]">
                {linkError}
              </p>
            )}
            <button
              type="submit"
              disabled={importingLink || !productLink.trim()}
              className="glass-dark inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full px-4 text-xs font-semibold text-white disabled:opacity-45"
            >
              {importingLink ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Fetching product photo…
                </>
              ) : (
                'Fetch Clean Product Photo'
              )}
            </button>
          </form>
        </div>
      )}

      {/* Alternative Photo Options Footer (Cutout / Original / Back) */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/8 pt-3">
        <div className="flex flex-wrap items-center gap-2">
          {onSwitchToCutout && (
            <button
              type="button"
              onClick={onSwitchToCutout}
              className="inline-flex items-center gap-1 rounded-full bg-[#EFECE6] px-3 py-1.5 text-[11px] font-semibold text-ink hover:bg-[#E5E1D8]"
            >
              <Scissors className="h-3 w-3" />
              Use My Cutout
            </button>
          )}
          {onUseOriginalPhoto && (
            <button
              type="button"
              onClick={onUseOriginalPhoto}
              className="rounded-full bg-[#EFECE6] px-3 py-1.5 text-[11px] font-semibold text-ink hover:bg-[#E5E1D8]"
            >
              Use Original Photo
            </button>
          )}
        </div>

        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="text-[11px] font-semibold text-muted hover:text-ink"
          >
            Back
          </button>
        )}
      </div>
    </div>
  );
};

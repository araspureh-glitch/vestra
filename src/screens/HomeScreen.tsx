import React, { useMemo } from 'react';
import { ArrowRight, ArrowUpRight, Layers, Plus } from 'lucide-react';
import { BrandWordmark } from '../components/BrandWordmark';
import { GarmentCard } from '../components/GarmentCard';
import { OutfitPreviewCard } from '../components/OutfitPreviewCard';
import { SmartImage } from '../components/SmartImage';
import { useVestra } from '../context/VestraContext';
import { WardrobeItem } from '../types/vestra';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export const HomeScreen: React.FC = () => {
  const {
    profile,
    wardrobe,
    outfits,
    todayOutfit,
    getItemById,
    setActiveTab,
    setUploadModalOpen,
    setSelectedItemId,
    setSelectedOutfitId,
    toggleItemFavorite,
    toggleOutfitFavorite,
    loadOutfitIntoStudio,
  } = useVestra();

  const firstName = profile.name.split(' ')[0] || profile.name;

  const recentItems = useMemo(() => {
    return [...wardrobe]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 6);
  }, [wardrobe]);

  const favouriteOutfits = useMemo(() => {
    const favs = outfits.filter((o) => o.favorite);
    return favs.length > 0 ? favs.slice(0, 4) : outfits.slice(0, 2);
  }, [outfits]);

  const todayPieces = useMemo(() => {
    if (!todayOutfit) return [];
    return [
      getItemById(todayOutfit.slots.outerwear),
      getItemById(todayOutfit.slots.top),
      getItemById(todayOutfit.slots.bottom),
      getItemById(todayOutfit.slots.shoes),
      getItemById(todayOutfit.slots.accessory),
    ].filter(Boolean) as WardrobeItem[];
  }, [todayOutfit, getItemById]);

  const wardrobePalette = useMemo(() => {
    const seen = new Set<string>();
    const list: { color: string; hex: string }[] = [];
    for (const item of wardrobe) {
      if (!seen.has(item.colorHex)) {
        seen.add(item.colorHex);
        list.push({ color: item.color, hex: item.colorHex });
      }
      if (list.length >= 7) break;
    }
    return list;
  }, [wardrobe]);

  const favPieceCount = useMemo(
    () => wardrobe.filter((w) => w.favorite).length,
    [wardrobe]
  );

  const formattedDate = useMemo(() => {
    return new Intl.DateTimeFormat('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(new Date());
  }, []);

  return (
    <div className="animate-fade-up pb-safe-nav">
      {/* Top Editorial Header */}
      <header className="flex items-center justify-between pt-6 pb-5">
        <BrandWordmark size="md" showTagline />
        <button
          type="button"
          onClick={() => setUploadModalOpen(true)}
          aria-label="Upload new clothing piece"
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-3.5 py-2 text-[11px] font-medium tracking-wide text-charcoal transition-colors hover:border-charcoal"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={1.7} />
          <span>Add Piece</span>
        </button>
      </header>

      {/* Personal Greeting */}
      <section className="mt-1">
        <p className="text-[10px] uppercase tracking-[0.2em] text-stone">
          {formattedDate}
        </p>
        <h1 className="mt-1.5 font-serif text-[34px] font-normal leading-[1.1] tracking-[-0.01em] text-charcoal">
          {getGreeting()}, <span className="italic">{firstName}</span>.
        </h1>
      </section>

      {/* Hero: Outfit of the Day + Primary CTA */}
      <section className="mt-5 flex flex-col gap-4">
        {todayOutfit && (
          <div>
            <div
              onClick={() => setSelectedOutfitId(todayOutfit.id)}
              className="group relative aspect-[4/5] w-full cursor-pointer overflow-hidden rounded-3xl border border-border/90 bg-linen"
            >
              {todayOutfit.editorialImage ? (
                <SmartImage
                  src={todayOutfit.editorialImage}
                  alt={todayOutfit.name}
                  className="h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.025]"
                />
              ) : (
                <div className="grid h-full w-full grid-cols-2 grid-rows-2 gap-[1px] bg-border">
                  {todayPieces.slice(0, 4).map((p) => (
                    <div key={p.id} className="overflow-hidden bg-linen">
                      <SmartImage
                        src={p.imageUrl}
                        alt={p.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* Subtle quiet bottom editorial caption scrim */}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-charcoal/70 via-charcoal/25 to-transparent px-5 pb-5 pt-20 text-white">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-[0.24em] text-white/80">
                      Outfit of the Day · {todayOutfit.occasion}
                    </p>
                    <h2 className="mt-1 font-serif text-[28px] font-normal leading-tight text-white">
                      {todayOutfit.name}
                    </h2>
                    {profile.preferences.showEditorialNotes && todayOutfit.notes && (
                      <p className="mt-1.5 line-clamp-2 max-w-[360px] text-[12px] leading-relaxed text-white/80">
                        {todayOutfit.notes}
                      </p>
                    )}
                  </div>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/15 text-white backdrop-blur-md transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight className="h-4 w-4" strokeWidth={1.6} />
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Primary CTA & Today's Edit Pieces */}
        <div className="flex flex-col gap-4">
          {/* Primary Create an Outfit Editorial CTA Card */}
          <div className="flex flex-col justify-between rounded-3xl border border-border bg-white p-5">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-stone">
                Style Studio
              </p>
              <h2 className="mt-1.5 font-serif text-[24px] font-normal leading-snug text-charcoal">
                Compose a new silhouette from your archive.
              </h2>
              <p className="mt-1.5 text-[12px] leading-relaxed text-stone">
                Pair tops, tailoring, footwear, and accessories from the {wardrobe.length} pieces you already own.
              </p>
            </div>

            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('studio')}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-charcoal px-5 py-3.5 text-xs font-medium tracking-[0.08em] text-white transition-all hover:opacity-92 active:scale-[0.99]"
              >
                <Layers className="h-4 w-4 text-taupe" strokeWidth={1.6} />
                Create an Outfit
              </button>
              {todayOutfit && (
                <button
                  type="button"
                  onClick={() => loadOutfitIntoStudio(todayOutfit)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-border bg-alabaster/70 px-5 py-2.5 text-xs font-medium text-charcoal transition-colors hover:border-charcoal/50"
                >
                  Restyle Today&apos;s Look
                </button>
              )}
            </div>
          </div>

          {/* Pieces in Today's Look */}
          {todayPieces.length > 0 && (
            <div className="rounded-3xl border border-border bg-white p-4">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-stone">
                  In Today&apos;s Edit
                </p>
                <span className="text-[11px] text-stone">{todayPieces.length} pieces</span>
              </div>
              <div className="mt-3.5 space-y-2.5">
                {todayPieces.slice(0, 4).map((piece) => (
                  <button
                    key={piece.id}
                    type="button"
                    onClick={() => setSelectedItemId(piece.id)}
                    className="flex w-full items-center gap-3 rounded-2xl p-1.5 text-left transition-colors hover:bg-alabaster"
                  >
                    <div className="h-12 w-10 shrink-0 overflow-hidden rounded-xl border border-border/70 bg-linen">
                      <SmartImage
                        src={piece.imageUrl}
                        alt={piece.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-charcoal">
                        {piece.name}
                      </p>
                      <p className="truncate text-[11px] text-stone">
                        {piece.category} · {piece.color}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Recently Added Wardrobe Items */}
      <section className="mt-10">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-stone">
              Digital Closet
            </p>
            <h2 className="mt-1 font-serif text-[26px] font-normal text-charcoal">
              Recently Added
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('closet')}
            className="inline-flex items-center gap-1 text-xs font-medium text-stone transition-colors hover:text-charcoal"
          >
            View Closet
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
          </button>
        </div>

        <div className="-mx-4 mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 no-scrollbar">
          {recentItems.map((item) => (
            <div
              key={item.id}
              className="w-[148px] shrink-0 snap-start"
            >
              <GarmentCard
                item={item}
                compact
                onSelect={(selected) => setSelectedItemId(selected.id)}
                onToggleFavorite={toggleItemFavorite}
              />
            </div>
          ))}
        </div>
      </section>

      {/* Favourite Outfits */}
      <section className="mt-10">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-stone">
              Curated Lookbook
            </p>
            <h2 className="mt-1 font-serif text-[26px] font-normal text-charcoal">
              Favourite Outfits
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className="inline-flex items-center gap-1 text-xs font-medium text-stone transition-colors hover:text-charcoal"
          >
            All Looks
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3.5">
          {favouriteOutfits.map((outfit) => (
            <OutfitPreviewCard
              key={outfit.id}
              outfit={outfit}
              getItemById={getItemById}
              onSelect={(selected) => setSelectedOutfitId(selected.id)}
              onToggleFavorite={toggleOutfitFavorite}
            />
          ))}
        </div>
      </section>

      {/* Personal Style Overview */}
      <section className="mt-10">
        <div className="rounded-3xl border border-border bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-stone">
                Personal Style Overview
              </p>
              <h2 className="mt-1 font-serif text-[24px] font-normal text-charcoal">
                {profile.styleArchetypes.slice(0, 2).join(' · ')}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-alabaster px-3.5 py-1.5 text-[11px] font-medium text-charcoal transition-colors hover:border-charcoal"
            >
              Style Identity
              <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>

          <div className="mt-5 grid grid-cols-3 divide-x divide-border border-y border-border/80 py-4">
            <div className="pr-3">
              <p className="font-serif text-2xl font-normal text-charcoal">
                {wardrobe.length}
              </p>
              <p className="mt-0.5 text-[11px] text-stone">Closet Pieces</p>
            </div>
            <div className="px-4">
              <p className="font-serif text-2xl font-normal text-charcoal">
                {outfits.length}
              </p>
              <p className="mt-0.5 text-[11px] text-stone">Saved Outfits</p>
            </div>
            <div className="pl-4">
              <p className="font-serif text-2xl font-normal text-charcoal">
                {favPieceCount}
              </p>
              <p className="mt-0.5 text-[11px] text-stone">Favourites</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-[11px] uppercase tracking-[0.14em] text-stone">
                Palette
              </span>
              <div className="flex items-center -space-x-1">
                {wardrobePalette.map((tone) => (
                  <span
                    key={tone.hex}
                    title={tone.color}
                    className="h-5 w-5 rounded-full border-2 border-white ring-1 ring-border"
                    style={{ backgroundColor: tone.hex }}
                  />
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {profile.styleArchetypes.slice(2, 4).map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-border bg-alabaster px-2.5 py-0.5 text-[10px] text-stone"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

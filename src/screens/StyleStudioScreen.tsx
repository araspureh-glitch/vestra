import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  Heart,
  Layers,
  Plus,
  RotateCcw,
  Shuffle,
  X,
} from 'lucide-react';
import { SmartImage } from '../components/SmartImage';
import { slotToCategory, useVestra } from '../context/VestraContext';
import { WARDROBE_COLLECTIONS } from '../data/sampleData';
import {
  OutfitOccasion,
  Season,
  StudioSlotKey,
  WardrobeItem,
} from '../types/vestra';

const STUDIO_SLOTS: { key: StudioSlotKey; label: string; short: string; optional?: boolean }[] = [
  { key: 'top', label: 'Top', short: 'Top' },
  { key: 'outerwear', label: 'Outerwear', short: 'Layer', optional: true },
  { key: 'bottom', label: 'Bottom', short: 'Bottom' },
  { key: 'shoes', label: 'Shoes', short: 'Shoes' },
  { key: 'accessory', label: 'Accessories', short: 'Accent', optional: true },
];

const OCCASIONS: OutfitOccasion[] = ['Daily', 'Work', 'Weekend', 'Evening', 'Travel'];
const SEASONS: Season[] = ['All-Season', 'Spring / Summer', 'Autumn / Winter'];

export const StyleStudioScreen: React.FC = () => {
  const {
    wardrobe,
    studioSlots,
    activeStudioSlot,
    setActiveStudioSlot,
    setStudioSlotItem,
    clearStudio,
    randomiseStudio,
    saveOutfit,
    setTodayOutfit,
    getItemById,
    setUploadModalOpen,
    showToast,
  } = useVestra();

  const [rackOnlyFavs, setRackOnlyFavs] = useState(false);
  const [isSaveOpen, setIsSaveOpen] = useState(false);

  // Save outfit form state
  const [lookName, setLookName] = useState('');
  const [occasion, setOccasion] = useState<OutfitOccasion>('Daily');
  const [season, setSeason] = useState<Season>('All-Season');
  const [collection, setCollection] = useState<string>(WARDROBE_COLLECTIONS[0]);
  const [notes, setNotes] = useState('');
  const [markFavorite, setMarkFavorite] = useState(true);
  const [makeToday, setMakeToday] = useState(false);

  const topItem = getItemById(studioSlots.top);
  const outerItem = getItemById(studioSlots.outerwear);
  const bottomItem = getItemById(studioSlots.bottom);
  const shoeItem = getItemById(studioSlots.shoes);
  const accItem = getItemById(studioSlots.accessory);

  const composedItems = useMemo(
    () => [outerItem, topItem, bottomItem, shoeItem, accItem].filter(Boolean) as WardrobeItem[],
    [outerItem, topItem, bottomItem, shoeItem, accItem]
  );

  const activeCategory = slotToCategory(activeStudioSlot);

  const rackItems = useMemo(() => {
    return wardrobe.filter((item) => {
      if (item.category !== activeCategory) return false;
      if (rackOnlyFavs && !item.favorite) return false;
      return true;
    });
  }, [wardrobe, activeCategory, rackOnlyFavs]);

  const currentSlotItemId = studioSlots[activeStudioSlot];

  const handleOpenSave = () => {
    if (composedItems.length === 0) {
      showToast('Select at least one piece to save an outfit');
      return;
    }
    setLookName('');
    setNotes('');
    setMakeToday(false);
    setMarkFavorite(true);
    setIsSaveOpen(true);
  };

  const handleConfirmSave = (e: React.FormEvent) => {
    e.preventDefault();
    const created = saveOutfit({
      name: lookName.trim() || `${occasion} Studio Look`,
      occasion,
      season,
      notes,
      collection,
      favorite: markFavorite,
      slots: studioSlots,
    });
    if (makeToday) {
      setTodayOutfit(created.id);
    }
    setIsSaveOpen(false);
  };

  return (
    <div className="animate-fade-up pb-safe-nav">
      {/* Studio Header */}
      <header className="flex flex-wrap items-end justify-between gap-3 pt-6 pb-4">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-stone">
            Personal Atelier
          </p>
          <div className="mt-1 flex items-baseline gap-2.5">
            <h1 className="font-serif text-[34px] font-normal leading-none text-charcoal">
              Style Studio
            </h1>
            <span className="text-xs text-stone">
              {composedItems.length} {composedItems.length === 1 ? 'piece' : 'pieces'}
            </span>
          </div>
        </div>

        {/* Clean Studio Toolbar */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={randomiseStudio}
            title="Randomise outfit"
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-3.5 py-2 text-xs font-medium text-charcoal transition-colors hover:border-charcoal active:scale-[0.98]"
          >
            <Shuffle className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>Randomise</span>
          </button>

          <button
            type="button"
            onClick={clearStudio}
            aria-label="Clear studio canvas"
            title="Clear canvas"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-white text-stone transition-colors hover:border-charcoal hover:text-charcoal"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
          </button>

          <button
            type="button"
            onClick={handleOpenSave}
            disabled={composedItems.length === 0}
            className="inline-flex items-center gap-1.5 rounded-full bg-charcoal px-4 py-2 text-xs font-medium tracking-[0.04em] text-white transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            <Bookmark className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>Save Look</span>
          </button>
        </div>
      </header>

      {/* Main Mobile Studio Workspace: Lookboard Canvas + Wardrobe Selector Rail */}
      <div className="mt-2 flex flex-col gap-4">
        {/* TOP: Visual Outfit Composition Board */}
        <section>
          <div className="relative overflow-hidden rounded-[26px] border border-border bg-linen p-3.5">
            {/* Subtle Editorial Canvas Header */}
            <div className="mb-3.5 flex items-center justify-between">
              <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-stone">
                Look Composition
              </span>
              <span className="rounded-full border border-border/90 bg-white/80 px-2.5 py-0.5 text-[10px] text-stone">
                Tap any slot to swap
              </span>
            </div>

            {/* Architectural Full-Body Proportion Lookboard */}
            <div className="relative mx-auto flex max-w-[390px] flex-col gap-2.5">
              {/* Row 1: Upper Silhouette (Top + Optional Outerwear Layer + Floating Accessory Inset) */}
              <div className="grid grid-cols-12 gap-2.5">
                {/* Top Slot */}
                <CanvasSlotTile
                  slotKey="top"
                  label="Top"
                  item={topItem}
                  isActive={activeStudioSlot === 'top'}
                  onSelect={() => setActiveStudioSlot('top')}
                  onClear={() => setStudioSlotItem('top', null)}
                  className={outerItem ? 'col-span-6 aspect-[4/5]' : 'col-span-8 aspect-[4/5]'}
                />

                {/* Right Column: Outerwear Layer (if active/selected) + Accessories Inset */}
                <div
                  className={`${
                    outerItem ? 'col-span-6' : 'col-span-4'
                  } flex flex-col gap-2.5`}
                >
                  <CanvasSlotTile
                    slotKey="outerwear"
                    label="Outerwear"
                    item={outerItem}
                    isActive={activeStudioSlot === 'outerwear'}
                    onSelect={() => setActiveStudioSlot('outerwear')}
                    onClear={() => setStudioSlotItem('outerwear', null)}
                    compact={!outerItem}
                    className={outerItem ? 'flex-1 aspect-[4/5]' : 'flex-1 min-h-[104px]'}
                  />

                  <CanvasSlotTile
                    slotKey="accessory"
                    label="Accessory"
                    item={accItem}
                    isActive={activeStudioSlot === 'accessory'}
                    onSelect={() => setActiveStudioSlot('accessory')}
                    onClear={() => setStudioSlotItem('accessory', null)}
                    compact
                    className={outerItem ? 'h-[108px]' : 'flex-1 min-h-[104px]'}
                  />
                </div>
              </div>

              {/* Row 2: Lower Silhouette (Bottom + Anchored Footwear) */}
              <div className="grid grid-cols-12 gap-2.5 items-stretch">
                <CanvasSlotTile
                  slotKey="bottom"
                  label="Bottom"
                  item={bottomItem}
                  isActive={activeStudioSlot === 'bottom'}
                  onSelect={() => setActiveStudioSlot('bottom')}
                  onClear={() => setStudioSlotItem('bottom', null)}
                  className="col-span-7 aspect-[4/5]"
                />

                <div className="col-span-5 flex flex-col justify-between gap-2.5">
                  <CanvasSlotTile
                    slotKey="shoes"
                    label="Shoes"
                    item={shoeItem}
                    isActive={activeStudioSlot === 'shoes'}
                    onSelect={() => setActiveStudioSlot('shoes')}
                    onClear={() => setStudioSlotItem('shoes', null)}
                    className="flex-1 aspect-[4/5]"
                  />

                  {/* Quiet Palette & Material Swatch Card */}
                  <div className="rounded-2xl border border-border/80 bg-white/85 px-3 py-2.5">
                    <p className="text-[9px] font-medium uppercase tracking-[0.16em] text-stone">
                      Look Tones
                    </p>
                    {composedItems.length > 0 ? (
                      <div className="mt-1.5 flex items-center gap-1.5">
                        {composedItems.map((piece) => (
                          <span
                            key={piece.id}
                            title={`${piece.name} (${piece.color})`}
                            className="h-4 w-4 rounded-full border border-charcoal/15"
                            style={{ backgroundColor: piece.colorHex }}
                          />
                        ))}
                      </div>
                    ) : (
                      <p className="mt-1 text-[10px] text-stone/70">Empty board</p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Subtle Honest Architecture Footer (Future Virtual Try-On Ready) */}
            <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-3 text-[11px] text-stone">
              <span className="inline-flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-taupe-dark" strokeWidth={1.6} />
                Studio Flat-Lay Board
              </span>
              <span className="text-[10px] uppercase tracking-[0.14em] text-stone/80">
                {composedItems.length} / 5 slots
              </span>
            </div>
          </div>
        </section>

        {/* BOTTOM: Slot Tabs + Interactive Digital Wardrobe Selector */}
        <section>
          <div className="rounded-[26px] border border-border bg-white p-3.5">
            {/* Slot Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {STUDIO_SLOTS.map((slot) => {
                const isSelected = activeStudioSlot === slot.key;
                const isFilled = Boolean(studioSlots[slot.key]);
                return (
                  <button
                    key={slot.key}
                    type="button"
                    onClick={() => setActiveStudioSlot(slot.key)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-all ${
                      isSelected
                        ? 'border-charcoal bg-charcoal text-white'
                        : 'border-border bg-alabaster/70 text-stone hover:border-taupe hover:text-charcoal'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isFilled
                          ? isSelected
                            ? 'bg-taupe'
                            : 'bg-charcoal'
                          : 'bg-border'
                      }`}
                    />
                    <span>{slot.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Active Slot Context Bar */}
            <div className="mt-4 flex items-center justify-between gap-2 border-b border-border/70 pb-3">
              <div className="min-w-0">
                <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-stone">
                  Select {activeCategory}
                </p>
                <p className="mt-0.5 truncate text-xs text-charcoal">
                  {currentSlotItemId
                    ? getItemById(currentSlotItemId)?.name
                    : `No ${activeCategory.toLowerCase()} selected`}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {currentSlotItemId && (
                  <button
                    type="button"
                    onClick={() => setStudioSlotItem(activeStudioSlot, null)}
                    className="rounded-full border border-border px-2.5 py-1 text-[11px] font-medium text-stone hover:border-charcoal hover:text-charcoal"
                  >
                    Remove
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setRackOnlyFavs((p) => !p)}
                  aria-label="Filter rack by favourites"
                  className={`flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
                    rackOnlyFavs
                      ? 'border-charcoal bg-charcoal text-white'
                      : 'border-border bg-alabaster text-stone hover:text-charcoal'
                  }`}
                >
                  <Heart
                    className="h-3.5 w-3.5"
                    strokeWidth={1.6}
                    fill={rackOnlyFavs ? 'currentColor' : 'none'}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setUploadModalOpen(true)}
                  aria-label="Upload new piece"
                  title="Upload new garment"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-alabaster text-charcoal hover:border-charcoal"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={1.7} />
                </button>
              </div>
            </div>

            {/* Garment Selector Grid */}
            {rackItems.length > 0 ? (
              <div className="mt-4 grid max-h-[430px] grid-cols-3 gap-2.5 overflow-y-auto pr-0.5 sm:gap-3">
                {rackItems.map((item) => {
                  const isPicked = currentSlotItemId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        setStudioSlotItem(activeStudioSlot, isPicked ? null : item.id)
                      }
                      className={`group flex flex-col rounded-2xl border p-1.5 text-left transition-all ${
                        isPicked
                          ? 'border-charcoal bg-alabaster'
                          : 'border-border/80 bg-white hover:border-taupe'
                      }`}
                    >
                      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-linen">
                        <SmartImage
                          src={item.imageUrl}
                          alt={item.name}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                        />
                        {isPicked && (
                          <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-charcoal text-white">
                            <Check className="h-3 w-3" strokeWidth={2.2} />
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 truncate px-0.5 text-[11px] font-medium text-charcoal">
                        {item.name}
                      </p>
                      <p className="truncate px-0.5 text-[10px] text-stone">
                        {item.color}
                      </p>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="mt-4 flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-alabaster/60 px-4 py-10 text-center">
                <p className="font-serif text-lg text-charcoal">
                  No {rackOnlyFavs ? 'favourite ' : ''}
                  {activeCategory.toLowerCase()} yet
                </p>
                <p className="mt-1 text-xs text-stone">
                  {rackOnlyFavs
                    ? 'Show all pieces or star items in My Closet.'
                    : 'Upload a photograph to style this slot.'}
                </p>
                <div className="mt-4 flex items-center gap-2">
                  {rackOnlyFavs && (
                    <button
                      type="button"
                      onClick={() => setRackOnlyFavs(false)}
                      className="rounded-full border border-border bg-white px-3.5 py-1.5 text-xs font-medium text-charcoal"
                    >
                      Show All
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setUploadModalOpen(true)}
                    className="rounded-full bg-charcoal px-3.5 py-1.5 text-xs font-medium text-white"
                  >
                    Upload Piece
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Save Outfit Modal (Mobile Bottom Sheet) */}
      {isSaveOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/40 backdrop-blur-[3px] sm:absolute"
          onClick={() => setIsSaveOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Save outfit"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-modal-up max-h-[88%] w-full overflow-y-auto rounded-t-4xl border-t border-border bg-alabaster shadow-sheet"
          >
            <div className="flex items-center justify-between border-b border-border/80 px-5 py-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-stone">
                  Lookbook Archive
                </p>
                <h2 className="mt-0.5 font-serif text-xl font-medium text-charcoal">
                  Save This Outfit
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsSaveOpen(false)}
                aria-label="Close save outfit modal"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-white text-charcoal"
              >
                <X className="h-4 w-4" strokeWidth={1.6} />
              </button>
            </div>

            <form onSubmit={handleConfirmSave} className="space-y-4 px-5 pb-6 pt-5">
              {/* Mini piece strip */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                {composedItems.map((piece) => (
                  <div
                    key={piece.id}
                    className="h-16 w-14 shrink-0 overflow-hidden rounded-xl border border-border bg-linen"
                  >
                    <SmartImage
                      src={piece.imageUrl}
                      alt={piece.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-[10px] font-medium uppercase tracking-[0.16em] text-stone">
                  Outfit Title
                </label>
                <input
                  type="text"
                  autoFocus
                  placeholder="e.g. Gallery Afternoon, Soft Tailoring..."
                  value={lookName}
                  onChange={(e) => setLookName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-charcoal placeholder:text-stone/60 outline-none focus:border-charcoal"
                />
              </div>

              <div>
                <label className="block text-[10px] font-medium uppercase tracking-[0.16em] text-stone">
                  Occasion
                </label>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {OCCASIONS.map((occ) => (
                    <button
                      key={occ}
                      type="button"
                      onClick={() => setOccasion(occ)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                        occasion === occ
                          ? 'border-charcoal bg-charcoal text-white'
                          : 'border-border bg-white text-stone hover:text-charcoal'
                      }`}
                    >
                      {occ}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-medium uppercase tracking-[0.16em] text-stone">
                    Collection
                  </label>
                  <select
                    value={collection}
                    onChange={(e) => setCollection(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-border bg-white px-3 py-2.5 text-xs text-charcoal outline-none focus:border-charcoal"
                  >
                    {WARDROBE_COLLECTIONS.map((col) => (
                      <option key={col} value={col}>
                        {col}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-medium uppercase tracking-[0.16em] text-stone">
                    Season
                  </label>
                  <select
                    value={season}
                    onChange={(e) => setSeason(e.target.value as Season)}
                    className="mt-1.5 w-full rounded-xl border border-border bg-white px-3 py-2.5 text-xs text-charcoal outline-none focus:border-charcoal"
                  >
                    {SEASONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-medium uppercase tracking-[0.16em] text-stone">
                  Editorial Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Styling notes, silhouette balance..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2 text-sm text-charcoal placeholder:text-stone/60 outline-none focus:border-charcoal"
                />
              </div>

              <div className="flex flex-col gap-2 rounded-2xl border border-border bg-white px-3.5 py-3">
                <label className="flex cursor-pointer items-center justify-between text-xs text-charcoal">
                  <span>Add to Favourite Outfits</span>
                  <input
                    type="checkbox"
                    checked={markFavorite}
                    onChange={(e) => setMarkFavorite(e.target.checked)}
                    className="h-4 w-4 accent-charcoal"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between text-xs text-charcoal">
                  <span>Set as Today&apos;s Outfit on Home</span>
                  <input
                    type="checkbox"
                    checked={makeToday}
                    onChange={(e) => setMakeToday(e.target.checked)}
                    className="h-4 w-4 accent-charcoal"
                  />
                </label>
              </div>

              <button
                type="submit"
                className="w-full rounded-full bg-charcoal py-3.5 text-xs font-medium tracking-[0.06em] text-white transition-opacity hover:opacity-90"
              >
                Save to Lookbook
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

interface CanvasSlotTileProps {
  slotKey: StudioSlotKey;
  label: string;
  item?: WardrobeItem;
  isActive: boolean;
  compact?: boolean;
  onSelect: () => void;
  onClear: () => void;
  className?: string;
}

const CanvasSlotTile: React.FC<CanvasSlotTileProps> = ({
  label,
  item,
  isActive,
  compact = false,
  onSelect,
  onClear,
  className = '',
}) => {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`group relative flex flex-col overflow-hidden rounded-2xl border transition-all duration-300 cursor-pointer ${
        isActive
          ? 'border-charcoal bg-white ring-1 ring-charcoal/15'
          : item
          ? 'border-border/90 bg-white/95 hover:border-taupe'
          : 'border-dashed border-taupe/60 bg-white/60 hover:border-charcoal/50 hover:bg-white/90'
      } ${className}`}
    >
      {item ? (
        <>
          <div
            key={item.id}
            className="animate-garment-swap relative h-full w-full overflow-hidden bg-linen"
          >
            <SmartImage
              src={item.imageUrl}
              alt={item.name}
              className="h-full w-full object-cover"
            />
          </div>

          {/* Minimal slot label pill */}
          <span
            className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-[9px] font-medium uppercase tracking-[0.14em] backdrop-blur-md ${
              isActive
                ? 'bg-charcoal text-white'
                : 'border border-border/70 bg-white/85 text-charcoal'
            }`}
          >
            {label}
          </span>

          {/* Subtle quick remove button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClear();
            }}
            aria-label={`Remove ${label}`}
            className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full border border-border/80 bg-white/85 text-stone opacity-90 backdrop-blur-md transition-all hover:border-charcoal hover:bg-white hover:text-charcoal"
          >
            <X className="h-3 w-3" strokeWidth={1.8} />
          </button>

          {/* Subtle item caption on hover / non-compact */}
          {!compact && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-charcoal/55 via-charcoal/15 to-transparent px-2.5 pb-2 pt-6">
              <p className="truncate text-[11px] font-medium text-white">
                {item.name}
              </p>
            </div>
          )}
        </>
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center p-3 text-center">
          <div
            className={`flex h-7 w-7 items-center justify-center rounded-full border transition-colors ${
              isActive
                ? 'border-charcoal bg-charcoal text-white'
                : 'border-border bg-alabaster text-stone'
            }`}
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
          </div>
          <span className="mt-2 text-[10px] font-medium uppercase tracking-[0.16em] text-charcoal">
            {label}
          </span>
          {!compact && (
            <span className="mt-0.5 text-[10px] text-stone">Select piece</span>
          )}
        </div>
      )}
    </div>
  );
};

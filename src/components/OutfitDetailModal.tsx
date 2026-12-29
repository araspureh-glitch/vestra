import React, { useState } from 'react';
import { CalendarCheck, Heart, Layers, Trash2, X } from 'lucide-react';
import { useVestra } from '../context/VestraContext';
import { WardrobeItem } from '../types/vestra';
import { SmartImage } from './SmartImage';

export const OutfitDetailModal: React.FC = () => {
  const {
    selectedOutfitId,
    setSelectedOutfitId,
    outfits,
    todayOutfitId,
    getItemById,
    toggleOutfitFavorite,
    setTodayOutfit,
    loadOutfitIntoStudio,
    deleteOutfit,
    setSelectedItemId,
  } = useVestra();

  const [confirmDelete, setConfirmDelete] = useState(false);

  const outfit = outfits.find((o) => o.id === selectedOutfitId);
  if (!outfit) return null;

  const isToday = outfit.id === todayOutfitId;

  const slotRows: { label: string; item: WardrobeItem | undefined }[] = [
    { label: 'Outerwear', item: getItemById(outfit.slots.outerwear) },
    { label: 'Top', item: getItemById(outfit.slots.top) },
    { label: 'Bottom', item: getItemById(outfit.slots.bottom) },
    { label: 'Shoes', item: getItemById(outfit.slots.shoes) },
    { label: 'Accessory', item: getItemById(outfit.slots.accessory) },
  ].filter((row) => Boolean(row.item));

  const handleClose = () => {
    setSelectedOutfitId(null);
    setConfirmDelete(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/40 backdrop-blur-[3px] sm:absolute"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label={outfit.name}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-up flex max-h-[88%] w-full flex-col overflow-hidden rounded-t-4xl border-t border-border bg-alabaster shadow-sheet"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border/80 px-5 py-3.5">
          <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-stone">
            {outfit.occasion} · {outfit.collection}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => toggleOutfitFavorite(outfit.id)}
              aria-label="Toggle favourite outfit"
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                outfit.favorite
                  ? 'border-charcoal bg-charcoal text-white'
                  : 'border-border bg-white text-charcoal hover:border-taupe'
              }`}
            >
              <Heart
                className="h-4 w-4"
                strokeWidth={1.6}
                fill={outfit.favorite ? 'currentColor' : 'none'}
              />
            </button>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close outfit details"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-white text-charcoal hover:border-taupe"
            >
              <X className="h-4 w-4" strokeWidth={1.6} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="overflow-y-auto px-5 pb-7 pt-5">
          {outfit.editorialImage ? (
            <div className="aspect-[4/5] max-h-[340px] w-full overflow-hidden rounded-3xl border border-border bg-linen">
              <SmartImage
                src={outfit.editorialImage}
                alt={outfit.name}
                className="h-full w-full object-cover object-top"
              />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 rounded-3xl border border-border bg-white p-2.5">
              {slotRows.slice(0, 4).map(({ label, item }) => (
                <div
                  key={label}
                  className="aspect-[4/5] overflow-hidden rounded-2xl bg-linen"
                >
                  <SmartImage
                    src={item?.imageUrl}
                    alt={item?.name || label}
                    className="h-full w-full object-cover"
                  />
                </div>
              ))}
            </div>
          )}

          <div className="mt-5">
            <h2 className="font-serif text-2xl font-medium text-charcoal">{outfit.name}</h2>
            <p className="mt-0.5 text-xs text-stone">{outfit.season}</p>
            {outfit.notes && (
              <p className="mt-3 text-[13px] leading-relaxed text-stone">{outfit.notes}</p>
            )}
          </div>

          {/* Constituent wardrobe pieces */}
          <div className="mt-5">
            <h3 className="text-[10px] font-medium uppercase tracking-[0.18em] text-stone">
              Styled Pieces ({slotRows.length})
            </h3>
            <div className="mt-2.5 space-y-2">
              {slotRows.map(({ label, item }) => {
                if (!item) return null;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => {
                      setSelectedOutfitId(null);
                      setSelectedItemId(item.id);
                    }}
                    className="flex w-full items-center gap-3 rounded-2xl border border-border/90 bg-white p-2 text-left transition-colors hover:border-taupe"
                  >
                    <div className="h-14 w-12 shrink-0 overflow-hidden rounded-xl bg-linen">
                      <SmartImage
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-stone">
                        {label}
                      </p>
                      <p className="truncate text-[13px] font-medium text-charcoal">
                        {item.name}
                      </p>
                      <p className="truncate text-[11px] text-stone">
                        {item.brand} · {item.color}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="mt-6 space-y-2.5">
            <button
              type="button"
              onClick={() => loadOutfitIntoStudio(outfit)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-charcoal py-3.5 text-xs font-medium tracking-[0.06em] text-white transition-opacity hover:opacity-90"
            >
              <Layers className="h-4 w-4" strokeWidth={1.6} />
              Restyle in Studio
            </button>

            <button
              type="button"
              disabled={isToday}
              onClick={() => setTodayOutfit(outfit.id)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-border bg-white py-3 text-xs font-medium text-charcoal transition-colors hover:border-charcoal disabled:opacity-50"
            >
              <CalendarCheck className="h-4 w-4" strokeWidth={1.5} />
              {isToday ? "Current Outfit of the Day" : "Set as Today's Outfit"}
            </button>

            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex w-full items-center justify-center gap-1.5 py-2 text-xs text-stone hover:text-charcoal"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                Delete Look
              </button>
            ) : (
              <div className="flex items-center gap-2 rounded-2xl border border-charcoal/20 bg-white p-2.5">
                <span className="flex-1 pl-2 text-xs text-charcoal">Delete this look?</span>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-full border border-border px-3 py-1.5 text-[11px] font-medium text-stone"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => deleteOutfit(outfit.id)}
                  className="rounded-full bg-charcoal px-3.5 py-1.5 text-[11px] font-medium text-white"
                >
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

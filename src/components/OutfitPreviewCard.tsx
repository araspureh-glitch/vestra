import React from 'react';
import { Heart, Layers } from 'lucide-react';
import { SavedOutfit, WardrobeItem } from '../types/vestra';
import { SmartImage } from './SmartImage';

interface OutfitPreviewCardProps {
  outfit: SavedOutfit;
  getItemById: (id: string | null | undefined) => WardrobeItem | undefined;
  onSelect: (outfit: SavedOutfit) => void;
  onToggleFavorite?: (id: string) => void;
  variant?: 'editorial' | 'compact';
}

export const OutfitPreviewCard: React.FC<OutfitPreviewCardProps> = ({
  outfit,
  getItemById,
  onSelect,
  onToggleFavorite,
  variant = 'editorial',
}) => {
  const pieces = [
    getItemById(outfit.slots.outerwear),
    getItemById(outfit.slots.top),
    getItemById(outfit.slots.bottom),
    getItemById(outfit.slots.shoes),
    getItemById(outfit.slots.accessory),
  ].filter(Boolean) as WardrobeItem[];

  const gridPieces = pieces.slice(0, 4);

  return (
    <article
      onClick={() => onSelect(outfit)}
      className="group cursor-pointer flex flex-col"
    >
      <div
        className={`relative w-full overflow-hidden rounded-2xl border border-border/90 bg-linen transition-all duration-300 group-hover:border-taupe/70 ${
          variant === 'compact' ? 'aspect-[4/5]' : 'aspect-[4/5]'
        }`}
      >
        {outfit.editorialImage ? (
          <SmartImage
            src={outfit.editorialImage}
            alt={outfit.name}
            className="h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          /* Clean architectural studio flat-lay grid for user-created outfits */
          <div className="grid h-full w-full grid-cols-2 grid-rows-2 gap-[1px] bg-border/80">
            {[0, 1, 2, 3].map((idx) => {
              const piece = gridPieces[idx];
              return (
                <div key={idx} className="relative overflow-hidden bg-linen">
                  {piece ? (
                    <SmartImage
                      src={piece.imageUrl}
                      alt={piece.name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-alabaster/70">
                      <Layers className="h-4 w-4 text-taupe/50" strokeWidth={1.3} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Occasion pill */}
        <span className="absolute left-3 top-3 rounded-full border border-white/40 bg-white/85 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-charcoal backdrop-blur-md">
          {outfit.occasion}
        </span>

        {onToggleFavorite && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(outfit.id);
            }}
            aria-label={outfit.favorite ? 'Remove from favourite outfits' : 'Save to favourite outfits'}
            className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border transition-all backdrop-blur-md ${
              outfit.favorite
                ? 'border-charcoal bg-charcoal text-white'
                : 'border-white/50 bg-white/80 text-charcoal/70 hover:bg-white hover:text-charcoal'
            }`}
          >
            <Heart
              className="h-3.5 w-3.5"
              strokeWidth={1.7}
              fill={outfit.favorite ? 'currentColor' : 'none'}
            />
          </button>
        )}
      </div>

      <div className="mt-2.5 px-0.5">
        <h3 className="font-serif text-[18px] font-medium leading-tight text-charcoal">
          {outfit.name}
        </h3>
        <p className="mt-0.5 text-[11px] text-stone">
          {pieces.length} {pieces.length === 1 ? 'piece' : 'pieces'} · {outfit.collection}
        </p>
      </div>
    </article>
  );
};

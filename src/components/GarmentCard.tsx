import React from 'react';
import { Heart } from 'lucide-react';
import { WardrobeItem } from '../types/vestra';
import { SmartImage } from './SmartImage';

interface GarmentCardProps {
  item: WardrobeItem;
  onSelect: (item: WardrobeItem) => void;
  onToggleFavorite: (id: string) => void;
  compact?: boolean;
}

export const GarmentCard: React.FC<GarmentCardProps> = ({
  item,
  onSelect,
  onToggleFavorite,
  compact = false,
}) => {
  return (
    <article
      onClick={() => onSelect(item)}
      className="group cursor-pointer flex flex-col"
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-border/80 bg-linen transition-all duration-300 group-hover:border-taupe/60">
        <SmartImage
          src={item.imageUrl}
          alt={item.name}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.035]"
        />

        {/* Subtle uploaded badge when user adds or replaces with own photo */}
        {item.imageSource === 'uploaded' && (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-white/85 px-2 py-0.5 text-[9px] font-medium uppercase tracking-[0.12em] text-charcoal backdrop-blur-sm border border-border/60">
            Yours
          </span>
        )}

        {/* Minimal floating favourite icon */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(item.id);
          }}
          aria-label={item.favorite ? `Remove ${item.name} from favourites` : `Add ${item.name} to favourites`}
          className={`absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full border transition-all duration-200 backdrop-blur-md ${
            item.favorite
              ? 'border-charcoal bg-charcoal text-white'
              : 'border-border/80 bg-white/80 text-charcoal/70 hover:bg-white hover:text-charcoal'
          }`}
        >
          <Heart
            className="h-3.5 w-3.5"
            strokeWidth={1.7}
            fill={item.favorite ? 'currentColor' : 'none'}
          />
        </button>
      </div>

      <div className={`${compact ? 'mt-2' : 'mt-2.5'} px-0.5`}>
        <h3 className="truncate text-[13px] font-medium leading-snug text-charcoal group-hover:text-charcoal/80">
          {item.name}
        </h3>
        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-stone">
          <span>{item.category}</span>
          <span className="text-border">·</span>
          <span className="inline-flex items-center gap-1 truncate">
            <span
              className="inline-block h-2 w-2 shrink-0 rounded-full border border-charcoal/15"
              style={{ backgroundColor: item.colorHex }}
            />
            <span className="truncate">{item.color}</span>
          </span>
        </div>
      </div>
    </article>
  );
};

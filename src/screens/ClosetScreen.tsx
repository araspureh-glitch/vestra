import React, { useMemo, useState } from 'react';
import { Heart, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import { GarmentCard } from '../components/GarmentCard';
import { useVestra } from '../context/VestraContext';
import { WARDROBE_COLLECTIONS } from '../data/sampleData';
import { Category } from '../types/vestra';

const CATEGORY_FILTERS: ('All' | Category)[] = [
  'All',
  'Tops',
  'Bottoms',
  'Outerwear',
  'Shoes',
  'Accessories',
];

export const ClosetScreen: React.FC = () => {
  const {
    wardrobe,
    profile,
    setUploadModalOpen,
    setSelectedItemId,
    toggleItemFavorite,
  } = useVestra();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'All' | Category>('All');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [activeCollection, setActiveCollection] = useState<string>('All');

  const collectionCounts = useMemo(() => {
    const counts: Record<string, number> = { All: wardrobe.length };
    WARDROBE_COLLECTIONS.forEach((col) => {
      counts[col] = wardrobe.filter((item) => item.collections.includes(col)).length;
    });
    return counts;
  }, [wardrobe]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return wardrobe.filter((item) => {
      if (activeCategory !== 'All' && item.category !== activeCategory) return false;
      if (onlyFavorites && !item.favorite) return false;
      if (activeCollection !== 'All' && !item.collections.includes(activeCollection)) {
        return false;
      }
      if (q) {
        const haystack = `${item.name} ${item.brand} ${item.color} ${item.fabric} ${item.category} ${item.notes}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [wardrobe, searchQuery, activeCategory, onlyFavorites, activeCollection]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    activeCategory !== 'All' ||
    onlyFavorites ||
    activeCollection !== 'All';

  const resetFilters = () => {
    setSearchQuery('');
    setActiveCategory('All');
    setOnlyFavorites(false);
    setActiveCollection('All');
  };

  return (
    <div className="animate-fade-up pb-safe-nav">
      {/* Header */}
      <header className="flex items-end justify-between pt-6 pb-4">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-stone">
            Digital Archive
          </p>
          <div className="mt-1 flex items-baseline gap-2.5">
            <h1 className="font-serif text-[34px] font-normal leading-none text-charcoal">
              My Closet
            </h1>
            <span className="text-xs text-stone">{wardrobe.length} pieces</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setUploadModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-full bg-charcoal px-4 py-2.5 text-xs font-medium tracking-[0.04em] text-white transition-opacity hover:opacity-90"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={1.8} />
          <span>Upload Clothes</span>
        </button>
      </header>

      {/* Search Bar */}
      <div className="mt-2 flex items-center gap-2">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone"
            strokeWidth={1.5}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search pieces, brands, tones, fabrics..."
            aria-label="Search wardrobe"
            className="w-full rounded-full border border-border bg-white py-2.5 pl-10 pr-9 text-[13px] text-charcoal placeholder:text-stone/70 outline-none transition-colors focus:border-charcoal"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-stone hover:text-charcoal"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOnlyFavorites((prev) => !prev)}
          aria-pressed={onlyFavorites}
          aria-label="Filter by favourites"
          className={`inline-flex h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-all ${
            onlyFavorites
              ? 'border-charcoal bg-charcoal text-white'
              : 'border-border bg-white text-charcoal hover:border-taupe'
          }`}
        >
          <Heart
            className="h-3.5 w-3.5"
            strokeWidth={1.7}
            fill={onlyFavorites ? 'currentColor' : 'none'}
          />
        </button>
      </div>

      {/* Category Filter Strip */}
      <div className="-mx-4 mt-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 no-scrollbar">
        {CATEGORY_FILTERS.map((category) => {
          const isActive = activeCategory === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => setActiveCategory(category)}
              className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-medium tracking-[0.02em] transition-all ${
                isActive
                  ? 'border-charcoal bg-charcoal text-white'
                  : 'border-border bg-white text-stone hover:border-taupe hover:text-charcoal'
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {/* Collections Section */}
      <section className="mt-5">
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-stone">
            Collections
          </p>
          {activeCollection !== 'All' && (
            <button
              type="button"
              onClick={() => setActiveCollection('All')}
              className="text-[11px] text-stone underline underline-offset-4 hover:text-charcoal"
            >
              Show all
            </button>
          )}
        </div>

        <div className="-mx-4 mt-2.5 flex gap-2.5 overflow-x-auto px-4 pb-1 no-scrollbar">
          {(['All', ...WARDROBE_COLLECTIONS] as const).map((col) => {
            const isSelected = activeCollection === col;
            return (
              <button
                key={col}
                type="button"
                onClick={() => setActiveCollection(col)}
                className={`flex shrink-0 flex-col items-start rounded-2xl border px-3.5 py-2.5 text-left transition-all ${
                  isSelected
                    ? 'border-charcoal bg-white shadow-subtle'
                    : 'border-border/80 bg-white/60 hover:border-taupe/70 hover:bg-white'
                }`}
              >
                <span
                  className={`text-xs font-medium ${
                    isSelected ? 'text-charcoal' : 'text-charcoal/80'
                  }`}
                >
                  {col === 'All' ? 'All Pieces' : col}
                </span>
                <span className="mt-0.5 text-[10px] text-stone">
                  {collectionCounts[col] || 0} items
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Result Summary */}
      <div className="mt-6 mb-3.5 flex items-center justify-between">
        <p className="text-xs text-stone">
          Showing <span className="font-medium text-charcoal">{filteredItems.length}</span>{' '}
          {filteredItems.length === 1 ? 'piece' : 'pieces'}
          {onlyFavorites ? ' in Favourites' : ''}
        </p>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-medium text-charcoal underline underline-offset-4 hover:text-stone"
          >
            Reset filters
          </button>
        )}
      </div>

      {/* Clean Two-Column Mobile Clothing Grid */}
      {filteredItems.length > 0 ? (
        <div className="grid grid-cols-2 gap-x-3.5 gap-y-6">
          {filteredItems.map((item) => (
            <GarmentCard
              key={item.id}
              item={item}
              compact={profile.preferences.compactClosetGrid}
              onSelect={(selected) => setSelectedItemId(selected.id)}
              onToggleFavorite={toggleItemFavorite}
            />
          ))}
        </div>
      ) : (
        <div className="mt-4 flex flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-white px-6 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-alabaster text-stone">
            <SlidersHorizontal className="h-5 w-5" strokeWidth={1.4} />
          </div>
          <h3 className="mt-4 font-serif text-2xl font-normal text-charcoal">
            No matching pieces
          </h3>
          <p className="mt-1.5 max-w-[280px] text-xs leading-relaxed text-stone">
            {wardrobe.length === 0
              ? 'Your digital wardrobe is empty. Start by uploading photographs of the clothes you own.'
              : 'Try adjusting your search or category filter, or add a new garment to your archive.'}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-full border border-border bg-alabaster px-4 py-2 text-xs font-medium text-charcoal hover:border-charcoal"
              >
                Clear Filters
              </button>
            )}
            <button
              type="button"
              onClick={() => setUploadModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-charcoal px-4 py-2 text-xs font-medium text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              Upload Piece
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

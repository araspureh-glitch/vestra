import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Pencil,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { OutfitPreviewCard } from '../components/OutfitPreviewCard';
import { SmartImage } from '../components/SmartImage';
import { useVestra } from '../context/VestraContext';
import { WARDROBE_COLLECTIONS } from '../data/sampleData';
import { Category, ColorSwatch } from '../types/vestra';
import { processImageFile, saveUploadedImage } from '../utils/imageStorage';

const ALL_CATEGORIES: Category[] = ['Tops', 'Bottoms', 'Outerwear', 'Shoes', 'Accessories'];

const STYLE_ARCHETYPE_LIBRARY = [
  'Architectural Minimalism',
  'Quiet Tailoring',
  'Tactile Neutrals',
  'Monochrome Ease',
  'Nordic Utility',
  'Soft Sculptural',
  'Timeless Capsule',
];

const PALETTE_LIBRARY: ColorSwatch[] = [
  { name: 'Warm Alabaster', hex: '#EFECE4' },
  { name: 'Deep Charcoal', hex: '#171717' },
  { name: 'Muted Taupe', hex: '#B4A99A' },
  { name: 'Oatmeal Beige', hex: '#D8CEBE' },
  { name: 'Warm Stone', hex: '#9E9991' },
  { name: 'Espresso', hex: '#4E392E' },
  { name: 'Raw Indigo', hex: '#283344' },
  { name: 'Olive Slate', hex: '#63685B' },
];

export const ProfileScreen: React.FC = () => {
  const {
    profile,
    wardrobe,
    outfits,
    getItemById,
    updateProfile,
    toggleOutfitFavorite,
    setSelectedOutfitId,
    resetDemoData,
    showToast,
  } = useVestra();

  const [activeLookCollection, setActiveLookCollection] = useState<string>('All');
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [showReplaceGuide, setShowReplaceGuide] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  // Edit profile form state
  const [editName, setEditName] = useState(profile.name);
  const [editHandle, setEditHandle] = useState(profile.handle);
  const [editLocation, setEditLocation] = useState(profile.location);
  const [editBio, setEditBio] = useState(profile.bio);

  const avatarInputRef = useRef<HTMLInputElement>(null);

  const stats = useMemo(() => {
    const favorites = wardrobe.filter((w) => w.favorite).length;
    const uploadedCount = wardrobe.filter((w) => w.imageSource === 'uploaded').length;
    return {
      totalPieces: wardrobe.length,
      savedLooks: outfits.length,
      favorites,
      uploadedCount,
    };
  }, [wardrobe, outfits]);

  const categoryBreakdown = useMemo(() => {
    const total = Math.max(1, wardrobe.length);
    return ALL_CATEGORIES.map((category) => {
      const count = wardrobe.filter((w) => w.category === category).length;
      return {
        category,
        count,
        pct: Math.round((count / total) * 100),
      };
    });
  }, [wardrobe]);

  const filteredOutfits = useMemo(() => {
    if (activeLookCollection === 'All') return outfits;
    return outfits.filter((o) => o.collection === activeLookCollection);
  }, [outfits, activeLookCollection]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const processed = await processImageFile(file, 640);
      const ref = await saveUploadedImage(processed);
      updateProfile({ avatarUrl: ref });
    } catch {
      showToast('Could not update profile photograph');
    } finally {
      if (avatarInputRef.current) avatarInputRef.current.value = '';
    }
  };

  const toggleArchetype = (tag: string) => {
    const exists = profile.styleArchetypes.includes(tag);
    if (exists && profile.styleArchetypes.length <= 1) return;
    const next = exists
      ? profile.styleArchetypes.filter((t) => t !== tag)
      : [...profile.styleArchetypes, tag];
    updateProfile({ styleArchetypes: next });
  };

  const toggleFavoriteColor = (swatch: ColorSwatch) => {
    const exists = profile.favoriteColors.some((c) => c.hex === swatch.hex);
    if (exists && profile.favoriteColors.length <= 1) return;
    const next = exists
      ? profile.favoriteColors.filter((c) => c.hex !== swatch.hex)
      : [...profile.favoriteColors, swatch];
    updateProfile({ favoriteColors: next });
  };

  const togglePreferredCategory = (category: Category) => {
    const exists = profile.preferredCategories.includes(category);
    if (exists && profile.preferredCategories.length <= 1) return;
    const next = exists
      ? profile.preferredCategories.filter((c) => c !== category)
      : [...profile.preferredCategories, category];
    updateProfile({ preferredCategories: next });
  };

  const openEditProfile = () => {
    setEditName(profile.name);
    setEditHandle(profile.handle);
    setEditLocation(profile.location);
    setEditBio(profile.bio);
    setIsEditingProfile(true);
  };

  const saveEditProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) return;
    updateProfile({
      name: editName.trim(),
      handle: editHandle.trim() || '@vestra',
      location: editLocation.trim(),
      bio: editBio.trim(),
    });
    setIsEditingProfile(false);
  };

  return (
    <div className="animate-fade-up pb-safe-nav">
      {/* Header */}
      <header className="flex items-end justify-between pt-6 pb-5">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-stone">
            Style Identity
          </p>
          <h1 className="mt-1 font-serif text-[34px] font-normal leading-none text-charcoal">
            Profile
          </h1>
        </div>
        <button
          type="button"
          onClick={openEditProfile}
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-3.5 py-2 text-xs font-medium text-charcoal transition-colors hover:border-charcoal"
        >
          <Pencil className="h-3.5 w-3.5" strokeWidth={1.6} />
          <span>Edit Identity</span>
        </button>
      </header>

      {/* Editorial Profile Identity Card */}
      <section className="rounded-3xl border border-border bg-white p-5">
        <div className="flex items-center gap-4">
          <div className="relative h-20 w-20 shrink-0">
            <div className="h-full w-full overflow-hidden rounded-full border border-border bg-linen">
              <SmartImage
                src={profile.avatarUrl}
                alt={profile.name}
                className="h-full w-full object-cover"
              />
            </div>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              aria-label="Change profile photograph"
              className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border border-border bg-white text-charcoal shadow-subtle transition-colors hover:border-charcoal"
            >
              <Camera className="h-3.5 w-3.5" strokeWidth={1.6} />
            </button>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-2">
              <h2 className="font-serif text-[28px] font-normal leading-tight text-charcoal">
                {profile.name}
              </h2>
              <span className="text-xs text-stone">{profile.handle}</span>
            </div>
            <p className="mt-0.5 text-[11px] uppercase tracking-[0.16em] text-stone">
              {profile.location}
            </p>
            <p className="mt-2.5 max-w-[540px] text-[13px] leading-relaxed text-stone">
              {profile.bio}
            </p>
          </div>
        </div>

        {/* Wardrobe Statistics Strip */}
        <div className="mt-6 grid grid-cols-4 divide-x divide-border border-t border-border/80 pt-4">
          <div className="pr-2">
            <p className="font-serif text-2xl font-normal text-charcoal">
              {stats.totalPieces}
            </p>
            <p className="mt-0.5 text-[11px] text-stone">Pieces</p>
          </div>
          <div className="px-3">
            <p className="font-serif text-2xl font-normal text-charcoal">
              {stats.savedLooks}
            </p>
            <p className="mt-0.5 text-[11px] text-stone">Outfits</p>
          </div>
          <div className="px-3">
            <p className="font-serif text-2xl font-normal text-charcoal">
              {stats.favorites}
            </p>
            <p className="mt-0.5 text-[11px] text-stone">Favourites</p>
          </div>
          <div className="pl-3">
            <p className="font-serif text-2xl font-normal text-charcoal">
              {stats.uploadedCount}
            </p>
            <p className="mt-0.5 text-[11px] text-stone">Your Photos</p>
          </div>
        </div>
      </section>

      {/* Style Identity Stack: Preferences + Colours + Categories */}
      <div className="mt-4 flex flex-col gap-4">
        {/* Personal Style Preferences & Favourite Colours */}
        <section className="rounded-3xl border border-border bg-white p-5">
          <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-stone">
            Personal Style Preferences
          </p>
          <p className="mt-1 text-xs text-stone">
            Tap archetypes to refine your personal fashion identity.
          </p>
          <div className="mt-3.5 flex flex-wrap gap-2">
            {STYLE_ARCHETYPE_LIBRARY.map((tag) => {
              const active = profile.styleArchetypes.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleArchetype(tag)}
                  className={`rounded-full border px-3 py-1.5 text-xs transition-all ${
                    active
                      ? 'border-charcoal bg-charcoal text-white'
                      : 'border-border bg-alabaster/70 text-stone hover:border-taupe hover:text-charcoal'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>

          <div className="mt-6 border-t border-border/80 pt-5">
            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-stone">
              Favourite Colours
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {PALETTE_LIBRARY.map((swatch) => {
                const active = profile.favoriteColors.some((c) => c.hex === swatch.hex);
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    onClick={() => toggleFavoriteColor(swatch)}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] transition-all ${
                      active
                        ? 'border-charcoal bg-white text-charcoal shadow-subtle'
                        : 'border-border/70 bg-alabaster/60 text-stone opacity-70 hover:opacity-100'
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-charcoal/20"
                      style={{ backgroundColor: swatch.hex }}
                    />
                    <span>{swatch.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Preferred Clothing Categories & Wardrobe Balance */}
        <section className="rounded-3xl border border-border bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-stone">
                Wardrobe Composition
              </p>
              <h3 className="mt-1 font-serif text-xl font-normal text-charcoal">
                Preferred Categories
              </h3>
            </div>
            <span className="text-[11px] text-stone">Tap to prioritise</span>
          </div>

          <div className="mt-4 space-y-3.5">
            {categoryBreakdown.map(({ category, count, pct }) => {
              const preferred = profile.preferredCategories.includes(category);
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => togglePreferredCategory(category)}
                  className="block w-full text-left group"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2 font-medium text-charcoal">
                      <span
                        className={`h-2 w-2 rounded-full transition-colors ${
                          preferred ? 'bg-charcoal' : 'bg-border'
                        }`}
                      />
                      {category}
                    </span>
                    <span className="text-stone">
                      {count} {count === 1 ? 'piece' : 'pieces'} · {pct}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-linen">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        preferred ? 'bg-taupe-dark' : 'bg-taupe/45'
                      }`}
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Saved Outfit Collections */}
      <section className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-stone">
              Lookbook Archive
            </p>
            <h2 className="mt-1 font-serif text-[26px] font-normal text-charcoal">
              Saved Outfit Collections
            </h2>
          </div>
          <span className="text-xs text-stone">{filteredOutfits.length} looks</span>
        </div>

        <div className="-mx-4 mt-3.5 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar">
          {(['All', ...WARDROBE_COLLECTIONS] as const).map((col) => (
            <button
              key={col}
              type="button"
              onClick={() => setActiveLookCollection(col)}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                activeLookCollection === col
                  ? 'border-charcoal bg-charcoal text-white'
                  : 'border-border bg-white text-stone hover:border-taupe hover:text-charcoal'
              }`}
            >
              {col}
            </button>
          ))}
        </div>

        {filteredOutfits.length > 0 ? (
          <div className="mt-4 grid grid-cols-2 gap-3.5">
            {filteredOutfits.map((outfit) => (
              <OutfitPreviewCard
                key={outfit.id}
                outfit={outfit}
                getItemById={getItemById}
                onSelect={(selected) => setSelectedOutfitId(selected.id)}
                onToggleFavorite={toggleOutfitFavorite}
              />
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-3xl border border-dashed border-border bg-white px-6 py-10 text-center">
            <p className="font-serif text-xl text-charcoal">
              No saved outfits in {activeLookCollection}
            </p>
            <p className="mt-1 text-xs text-stone">
              Compose and save looks in Style Studio to build this collection.
            </p>
          </div>
        )}
      </section>

      {/* Settings & Asset Management */}
      <section className="mt-8 rounded-3xl border border-border bg-white p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-stone" strokeWidth={1.6} />
          <h2 className="font-serif text-xl font-normal text-charcoal">
            Settings & Wardrobe Archive
          </h2>
        </div>

        <div className="mt-4 divide-y divide-border/80">
          <label className="flex cursor-pointer items-center justify-between py-3.5">
            <div>
              <p className="text-[13px] font-medium text-charcoal">
                Editorial Styling Notes
              </p>
              <p className="text-[11px] text-stone">
                Display curated look notes on Home Outfit of the Day.
              </p>
            </div>
            <input
              type="checkbox"
              checked={profile.preferences.showEditorialNotes}
              onChange={(e) =>
                updateProfile({
                  preferences: {
                    ...profile.preferences,
                    showEditorialNotes: e.target.checked,
                  },
                })
              }
              className="h-4 w-4 accent-charcoal"
            />
          </label>

          {/* Replace Sample Wardrobe Photos Guide */}
          <div className="py-3.5">
            <button
              type="button"
              onClick={() => setShowReplaceGuide((prev) => !prev)}
              className="flex w-full items-center justify-between text-left"
            >
              <div>
                <p className="text-[13px] font-medium text-charcoal">
                  Replacing Sample Wardrobe Assets
                </p>
                <p className="text-[11px] text-stone">
                  Bring in your real wardrobe photographs at any time.
                </p>
              </div>
              {showReplaceGuide ? (
                <ChevronUp className="h-4 w-4 text-stone" />
              ) : (
                <ChevronDown className="h-4 w-4 text-stone" />
              )}
            </button>

            {showReplaceGuide && (
              <div className="mt-3 rounded-2xl border border-border/80 bg-alabaster px-4 py-3 text-xs leading-relaxed text-stone">
                <p>
                  <strong className="font-medium text-charcoal">In-app upload:</strong> Open any garment in{' '}
                  <em>My Closet</em> and tap <em>Replace Sample Photo</em>, or use{' '}
                  <em>Upload Clothes</em> to add new items. Photographs are stored locally in IndexedDB.
                </p>
                <p className="mt-2">
                  <strong className="font-medium text-charcoal">Asset folder replacement:</strong> Replace files inside{' '}
                  <code className="rounded bg-white px-1.5 py-0.5 text-[11px] text-charcoal">
                    public/assets/wardrobe/
                  </code>{' '}
                  using the filenames listed in{' '}
                  <code className="rounded bg-white px-1.5 py-0.5 text-[11px] text-charcoal">
                    src/data/wardrobeAssets.ts
                  </code>
                  .
                </p>
              </div>
            )}
          </div>

          {/* Architecture Readiness Note (Honest, no fake AI) */}
          <div className="flex items-center justify-between py-3.5">
            <div>
              <p className="text-[13px] font-medium text-charcoal">
                Virtual Try-On & Styling Engine
              </p>
              <p className="text-[11px] text-stone">
                Architecture interfaces prepared for future integration.
              </p>
            </div>
            <span className="rounded-full border border-border bg-alabaster px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.12em] text-stone">
              Standby
            </span>
          </div>

          {/* Reset Demo Wardrobe */}
          <div className="pt-4">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-stone transition-colors hover:text-charcoal"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
                Restore Default Sample Wardrobe
              </button>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-charcoal/20 bg-alabaster px-3.5 py-2.5">
                <span className="text-xs text-charcoal">
                  Reset closet, outfits, and uploads to defaults?
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-full border border-border bg-white px-3 py-1 text-[11px] font-medium text-stone"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await resetDemoData();
                      setConfirmReset(false);
                    }}
                    className="rounded-full bg-charcoal px-3.5 py-1 text-[11px] font-medium text-white"
                  >
                    Restore
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Edit Profile Modal (Mobile Bottom Sheet) */}
      {isEditingProfile && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/40 backdrop-blur-[3px] sm:absolute"
          onClick={() => setIsEditingProfile(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Edit profile identity"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-modal-up max-h-[88%] w-full overflow-y-auto rounded-t-4xl border-t border-border bg-alabaster shadow-sheet"
          >
            <div className="flex items-center justify-between border-b border-border/80 px-5 py-4">
              <h2 className="font-serif text-xl font-medium text-charcoal">
                Edit Style Identity
              </h2>
              <button
                type="button"
                onClick={() => setIsEditingProfile(false)}
                aria-label="Close edit profile"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-white text-charcoal"
              >
                <X className="h-4 w-4" strokeWidth={1.6} />
              </button>
            </div>

            <form onSubmit={saveEditProfile} className="space-y-4 px-5 pb-6 pt-5">
              <div>
                <label className="block text-[10px] font-medium uppercase tracking-[0.16em] text-stone">
                  Name
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-charcoal outline-none focus:border-charcoal"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-medium uppercase tracking-[0.16em] text-stone">
                    Handle
                  </label>
                  <input
                    type="text"
                    value={editHandle}
                    onChange={(e) => setEditHandle(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-charcoal outline-none focus:border-charcoal"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium uppercase tracking-[0.16em] text-stone">
                    Location
                  </label>
                  <input
                    type="text"
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-charcoal outline-none focus:border-charcoal"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-medium uppercase tracking-[0.16em] text-stone">
                  Personal Style Note
                </label>
                <textarea
                  rows={3}
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-charcoal outline-none focus:border-charcoal"
                />
              </div>

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-charcoal py-3.5 text-xs font-medium tracking-[0.06em] text-white hover:opacity-90"
              >
                <Check className="h-3.5 w-3.5" />
                Save Identity
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

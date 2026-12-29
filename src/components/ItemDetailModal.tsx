import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Heart,
  Layers,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { useVestra } from '../context/VestraContext';
import { WARDROBE_COLLECTIONS } from '../data/sampleData';
import { Category, Season } from '../types/vestra';
import { processImageFile, saveUploadedImage } from '../utils/imageStorage';
import { SmartImage } from './SmartImage';

const CATEGORIES: Category[] = ['Tops', 'Bottoms', 'Outerwear', 'Shoes', 'Accessories'];
const SEASONS: Season[] = ['All-Season', 'Spring / Summer', 'Autumn / Winter'];

const PRESET_SWATCHES = [
  { name: 'Warm Ivory', hex: '#EFECE4' },
  { name: 'Optic White', hex: '#FAF9F6' },
  { name: 'Oatmeal Beige', hex: '#D8CEBE' },
  { name: 'Muted Taupe', hex: '#B4A99A' },
  { name: 'Warm Stone', hex: '#9E9991' },
  { name: 'Espresso Brown', hex: '#4E392E' },
  { name: 'Raw Indigo', hex: '#283344' },
  { name: 'Washed Charcoal', hex: '#4A4947' },
  { name: 'Matte Black', hex: '#171717' },
];

export const ItemDetailModal: React.FC = () => {
  const {
    selectedItemId,
    setSelectedItemId,
    getItemById,
    toggleItemFavorite,
    updateWardrobeItem,
    deleteWardrobeItem,
    openInStudioWithItem,
    showToast,
  } = useVestra();

  const item = getItemById(selectedItemId);
  const [isEditing, setIsEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category>('Tops');
  const [brand, setBrand] = useState('');
  const [color, setColor] = useState('');
  const [colorHex, setColorHex] = useState('#B4A99A');
  const [fabric, setFabric] = useState('');
  const [season, setSeason] = useState<Season>('All-Season');
  const [size, setSize] = useState('');
  const [notes, setNotes] = useState('');
  const [collections, setCollections] = useState<string[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (item) {
      setName(item.name);
      setCategory(item.category);
      setBrand(item.brand);
      setColor(item.color);
      setColorHex(item.colorHex);
      setFabric(item.fabric);
      setSeason(item.season);
      setSize(item.size);
      setNotes(item.notes);
      setCollections(item.collections);
      setIsEditing(false);
      setConfirmDelete(false);
    }
  }, [item?.id]);

  if (!item) return null;

  const handleClose = () => {
    setSelectedItemId(null);
    setIsEditing(false);
    setConfirmDelete(false);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    updateWardrobeItem(item.id, {
      name: name.trim(),
      category,
      brand: brand.trim() || 'Personal Archive',
      color: color.trim() || 'Neutral',
      colorHex,
      fabric: fabric.trim() || 'Natural Fibre',
      season,
      size: size.trim() || 'M',
      notes: notes.trim(),
      collections,
    });
    setIsEditing(false);
  };

  const handleReplacePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const processed = await processImageFile(file, 1000);
      const imageRef = await saveUploadedImage(processed);
      updateWardrobeItem(item.id, {
        imageUrl: imageRef,
        imageSource: 'uploaded',
      });
      showToast('Replaced with your photograph');
    } catch {
      showToast('Could not read selected image');
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const toggleCollection = (col: string) => {
    setCollections((prev) =>
      prev.includes(col) ? prev.filter((c) => c !== col) : [...prev, col]
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/40 backdrop-blur-[3px] sm:absolute"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label={item.name}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-up relative flex max-h-[88%] w-full flex-col overflow-hidden rounded-t-4xl border-t border-border bg-alabaster shadow-sheet"
      >
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-border/80 bg-alabaster/95 px-5 py-3.5 backdrop-blur-sm">
          <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-stone">
            {isEditing ? 'Edit Piece' : item.category}
          </span>
          <div className="flex items-center gap-1.5">
            {!isEditing && (
              <>
                <button
                  type="button"
                  onClick={() => toggleItemFavorite(item.id)}
                  aria-label="Toggle favourite"
                  className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                    item.favorite
                      ? 'border-charcoal bg-charcoal text-white'
                      : 'border-border bg-white text-charcoal hover:border-taupe'
                  }`}
                >
                  <Heart
                    className="h-4 w-4"
                    strokeWidth={1.6}
                    fill={item.favorite ? 'currentColor' : 'none'}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  aria-label="Edit item details"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-white text-charcoal transition-colors hover:border-taupe"
                >
                  <Pencil className="h-3.5 w-3.5" strokeWidth={1.6} />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close detail"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-white text-charcoal transition-colors hover:border-taupe"
            >
              <X className="h-4 w-4" strokeWidth={1.6} />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto px-5 pb-7 pt-5">
          {/* Studio Image Preview + Replace Photograph action */}
          <div className="relative mx-auto aspect-[4/5] max-h-[340px] w-full overflow-hidden rounded-3xl border border-border bg-linen">
            <SmartImage
              src={item.imageUrl}
              alt={item.name}
              className="h-full w-full object-contain bg-linen"
            />
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleReplacePhoto}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingPhoto}
              className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-border/90 bg-white/90 px-3 py-1.5 text-[11px] font-medium text-charcoal backdrop-blur-md transition-colors hover:bg-white"
            >
              <Camera className="h-3.5 w-3.5" strokeWidth={1.6} />
              {uploadingPhoto
                ? 'Updating...'
                : item.imageSource === 'sample'
                ? 'Replace Sample Photo'
                : 'Change Photo'}
            </button>
          </div>

          {isEditing ? (
            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div>
                <label className="block text-[10px] font-medium uppercase tracking-[0.16em] text-stone">
                  Item Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-charcoal outline-none focus:border-charcoal"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-medium uppercase tracking-[0.16em] text-stone">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as Category)}
                    className="mt-1.5 w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm text-charcoal outline-none focus:border-charcoal"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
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
                    className="mt-1.5 w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm text-charcoal outline-none focus:border-charcoal"
                  >
                    {SEASONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-medium uppercase tracking-[0.16em] text-stone">
                    Brand / Label
                  </label>
                  <input
                    type="text"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-charcoal outline-none focus:border-charcoal"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium uppercase tracking-[0.16em] text-stone">
                    Size
                  </label>
                  <input
                    type="text"
                    value={size}
                    onChange={(e) => setSize(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-charcoal outline-none focus:border-charcoal"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-medium uppercase tracking-[0.16em] text-stone">
                  Tone & Colour
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {PRESET_SWATCHES.map((sw) => (
                    <button
                      key={sw.name}
                      type="button"
                      onClick={() => {
                        setColor(sw.name);
                        setColorHex(sw.hex);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                        colorHex === sw.hex
                          ? 'border-charcoal bg-charcoal text-white'
                          : 'border-border bg-white text-charcoal hover:border-taupe'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-charcoal/20"
                        style={{ backgroundColor: sw.hex }}
                      />
                      {sw.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-medium uppercase tracking-[0.16em] text-stone">
                  Material / Fabric
                </label>
                <input
                  type="text"
                  value={fabric}
                  onChange={(e) => setFabric(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-charcoal outline-none focus:border-charcoal"
                />
              </div>

              <div>
                <label className="block text-[10px] font-medium uppercase tracking-[0.16em] text-stone">
                  Collections
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {WARDROBE_COLLECTIONS.map((col) => {
                    const active = collections.includes(col);
                    return (
                      <button
                        key={col}
                        type="button"
                        onClick={() => toggleCollection(col)}
                        className={`rounded-full border px-3 py-1 text-[11px] transition-colors ${
                          active
                            ? 'border-charcoal bg-charcoal text-white'
                            : 'border-border bg-white text-stone hover:text-charcoal'
                        }`}
                      >
                        {col}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-medium uppercase tracking-[0.16em] text-stone">
                  Styling Notes
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-charcoal outline-none focus:border-charcoal"
                />
              </div>

              <div className="flex items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="flex-1 rounded-full border border-border bg-white py-3 text-xs font-medium tracking-wide text-charcoal transition-colors hover:border-charcoal"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-charcoal py-3 text-xs font-medium tracking-wide text-white transition-opacity hover:opacity-90"
                >
                  <Check className="h-3.5 w-3.5" />
                  Save Changes
                </button>
              </div>
            </form>
          ) : (
            <div className="mt-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-stone">
                    {item.brand}
                  </p>
                  <h2 className="mt-1 font-serif text-2xl font-medium leading-tight text-charcoal">
                    {item.name}
                  </h2>
                </div>
                <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-white px-3 py-1 text-[11px] text-charcoal">
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-charcoal/15"
                    style={{ backgroundColor: item.colorHex }}
                  />
                  {item.color}
                </span>
              </div>

              {item.notes && (
                <p className="mt-3 text-[13px] leading-relaxed text-stone">
                  {item.notes}
                </p>
              )}

              {/* Refined editorial spec grid */}
              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl border border-border/80 bg-white px-3.5 py-3">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-stone">Fabric</p>
                  <p className="mt-1 text-xs font-medium text-charcoal">{item.fabric}</p>
                </div>
                <div className="rounded-2xl border border-border/80 bg-white px-3.5 py-3">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-stone">Season</p>
                  <p className="mt-1 text-xs font-medium text-charcoal">{item.season}</p>
                </div>
                <div className="rounded-2xl border border-border/80 bg-white px-3.5 py-3">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-stone">Size</p>
                  <p className="mt-1 text-xs font-medium text-charcoal">{item.size}</p>
                </div>
                <div className="rounded-2xl border border-border/80 bg-white px-3.5 py-3">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-stone">Asset Source</p>
                  <p className="mt-1 text-xs font-medium text-charcoal">
                    {item.imageSource === 'uploaded' ? 'Your Photograph' : 'Sample Catalogue'}
                  </p>
                </div>
              </div>

              {item.collections.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {item.collections.map((col) => (
                    <span
                      key={col}
                      className="rounded-full border border-border bg-white px-3 py-1 text-[11px] text-stone"
                    >
                      {col}
                    </span>
                  ))}
                </div>
              )}

              {/* Primary Actions */}
              <div className="mt-6 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => openInStudioWithItem(item)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-charcoal py-3.5 text-xs font-medium tracking-[0.06em] text-white transition-all hover:opacity-92"
                >
                  <Layers className="h-4 w-4" strokeWidth={1.6} />
                  Style This Piece in Studio
                </button>

                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-border bg-white py-2.5 text-xs font-medium text-stone transition-colors hover:border-charcoal/40 hover:text-charcoal"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                    Remove from Closet
                  </button>
                ) : (
                  <div className="flex items-center gap-2 rounded-2xl border border-charcoal/20 bg-white p-2.5">
                    <span className="flex-1 pl-2 text-xs text-charcoal">
                      Remove this piece?
                    </span>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="rounded-full border border-border px-3 py-1.5 text-[11px] font-medium text-stone"
                    >
                      Keep
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteWardrobeItem(item.id)}
                      className="rounded-full bg-charcoal px-3.5 py-1.5 text-[11px] font-medium text-white"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

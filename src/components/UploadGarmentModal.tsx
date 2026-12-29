import React, { useRef, useState } from 'react';
import { ImagePlus, Upload, X } from 'lucide-react';
import { useVestra } from '../context/VestraContext';
import { WARDROBE_COLLECTIONS } from '../data/sampleData';
import { Category, Season } from '../types/vestra';
import { processImageFile, saveUploadedImage } from '../utils/imageStorage';

const CATEGORIES: Category[] = ['Tops', 'Bottoms', 'Outerwear', 'Shoes', 'Accessories'];
const SEASONS: Season[] = ['All-Season', 'Spring / Summer', 'Autumn / Winter'];

const COLOR_OPTIONS = [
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

export const UploadGarmentModal: React.FC = () => {
  const { isUploadModalOpen, setUploadModalOpen, addWardrobeItem, showToast } = useVestra();

  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category>('Tops');
  const [brand, setBrand] = useState('');
  const [selectedColor, setSelectedColor] = useState(COLOR_OPTIONS[2]);
  const [fabric, setFabric] = useState('');
  const [season, setSeason] = useState<Season>('All-Season');
  const [size, setSize] = useState('M');
  const [notes, setNotes] = useState('');
  const [collections, setCollections] = useState<string[]>(['Capsule Essentials']);
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isUploadModalOpen) return null;

  const resetForm = () => {
    setPreviewDataUrl(null);
    setName('');
    setCategory('Tops');
    setBrand('');
    setSelectedColor(COLOR_OPTIONS[2]);
    setFabric('');
    setSeason('All-Season');
    setSize('M');
    setNotes('');
    setCollections(['Capsule Essentials']);
  };

  const handleClose = () => {
    setUploadModalOpen(false);
    resetForm();
  };

  const handleFile = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select an image file (JPG, PNG, or WebP)');
      return;
    }
    try {
      const processed = await processImageFile(file, 1000);
      setPreviewDataUrl(processed);
      if (!name) {
        const cleanTitle = file.name
          .replace(/\.[^.]+$/, '')
          .replace(/[-_]+/g, ' ')
          .replace(/\b\w/g, (l) => l.toUpperCase());
        setName(cleanTitle);
      }
    } catch {
      showToast('Unable to process that photograph');
    }
  };

  const toggleCollection = (col: string) => {
    setCollections((prev) =>
      prev.includes(col) ? prev.filter((c) => c !== col) : [...prev, col]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (!previewDataUrl) {
      showToast('Please upload a photograph of your garment');
      return;
    }
    setIsSubmitting(true);
    try {
      const storedImageRef = await saveUploadedImage(previewDataUrl);
      addWardrobeItem({
        name: name.trim(),
        category,
        brand: brand.trim() || 'Personal Wardrobe',
        color: selectedColor.name,
        colorHex: selectedColor.hex,
        fabric: fabric.trim() || 'Natural Fibre',
        season,
        size: size.trim() || 'M',
        notes: notes.trim(),
        imageUrl: storedImageRef,
        imageSource: 'uploaded',
        favorite: false,
        collections,
      });
      handleClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/40 backdrop-blur-[3px] sm:absolute"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="Upload garment to wardrobe"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-up flex max-h-[88%] w-full flex-col overflow-hidden rounded-t-4xl border-t border-border bg-alabaster shadow-sheet"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border/80 px-5 py-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-stone">Digital Wardrobe</p>
            <h2 className="mt-0.5 font-serif text-xl font-medium text-charcoal">
              Add a Wardrobe Piece
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close upload modal"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-white text-charcoal hover:border-taupe"
          >
            <X className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 pb-7 pt-5 space-y-5">
          {/* Dropzone / Preview */}
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => handleFile(e.target.files?.[0])}
              className="hidden"
            />
            {previewDataUrl ? (
              <div className="relative mx-auto aspect-[4/5] max-h-[260px] w-full overflow-hidden rounded-3xl border border-border bg-linen">
                <img
                  src={previewDataUrl}
                  alt="Garment preview"
                  className="h-full w-full object-contain"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-border bg-white/90 px-3 py-1.5 text-[11px] font-medium text-charcoal backdrop-blur-md"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Replace
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handleFile(e.dataTransfer.files?.[0]);
                }}
                className={`flex w-full flex-col items-center justify-center rounded-3xl border border-dashed px-6 py-10 text-center transition-colors ${
                  isDragging
                    ? 'border-charcoal bg-linen'
                    : 'border-taupe/70 bg-white hover:border-charcoal/60 hover:bg-linen/50'
                }`}
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-alabaster text-charcoal">
                  <ImagePlus className="h-5 w-5" strokeWidth={1.5} />
                </div>
                <p className="mt-3 text-sm font-medium text-charcoal">
                  Upload Garment Photograph
                </p>
                <p className="mt-1 max-w-[260px] text-[12px] leading-relaxed text-stone">
                  Clean flat-lays or neutral studio backgrounds compose best in Style Studio.
                </p>
                <span className="mt-4 rounded-full border border-border bg-alabaster px-4 py-1.5 text-[11px] font-medium text-charcoal">
                  Choose Image
                </span>
              </button>
            )}
          </div>

          {/* Item Name */}
          <div>
            <label className="block text-[10px] font-medium uppercase tracking-[0.16em] text-stone">
              Piece Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Tailored Linen Overshirt"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-charcoal placeholder:text-stone/60 outline-none focus:border-charcoal"
            />
          </div>

          {/* Category pills */}
          <div>
            <label className="block text-[10px] font-medium uppercase tracking-[0.16em] text-stone">
              Category
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    category === cat
                      ? 'border-charcoal bg-charcoal text-white'
                      : 'border-border bg-white text-stone hover:border-taupe hover:text-charcoal'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Tone Swatch */}
          <div>
            <label className="block text-[10px] font-medium uppercase tracking-[0.16em] text-stone">
              Primary Tone
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {COLOR_OPTIONS.map((swatch) => {
                const active = selectedColor.name === swatch.name;
                return (
                  <button
                    key={swatch.name}
                    type="button"
                    onClick={() => setSelectedColor(swatch)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                      active
                        ? 'border-charcoal bg-charcoal text-white'
                        : 'border-border bg-white text-charcoal hover:border-taupe'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-charcoal/20"
                      style={{ backgroundColor: swatch.hex }}
                    />
                    {swatch.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Details row */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-medium uppercase tracking-[0.16em] text-stone">
                Brand / Atelier
              </label>
              <input
                type="text"
                placeholder="e.g. COS, Lemaire"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-charcoal placeholder:text-stone/60 outline-none focus:border-charcoal"
              />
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

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-[10px] font-medium uppercase tracking-[0.16em] text-stone">
                Fabric / Material
              </label>
              <input
                type="text"
                placeholder="e.g. Brushed Cotton"
                value={fabric}
                onChange={(e) => setFabric(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-charcoal placeholder:text-stone/60 outline-none focus:border-charcoal"
              />
            </div>
            <div>
              <label className="block text-[10px] font-medium uppercase tracking-[0.16em] text-stone">
                Size
              </label>
              <input
                type="text"
                placeholder="M"
                value={size}
                onChange={(e) => setSize(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-charcoal placeholder:text-stone/60 outline-none focus:border-charcoal"
              />
            </div>
          </div>

          {/* Collections */}
          <div>
            <label className="block text-[10px] font-medium uppercase tracking-[0.16em] text-stone">
              Add to Collection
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

          {/* Notes */}
          <div>
            <label className="block text-[10px] font-medium uppercase tracking-[0.16em] text-stone">
              Personal Notes (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="Fit notes, favourite pairings..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-charcoal placeholder:text-stone/60 outline-none focus:border-charcoal"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !previewDataUrl || !name.trim()}
            className="w-full rounded-full bg-charcoal py-3.5 text-xs font-medium tracking-[0.08em] text-white transition-all hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isSubmitting ? 'Saving to Closet...' : 'Save Piece to My Closet'}
          </button>
        </form>
      </div>
    </div>
  );
};

import React, { useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  Image as ImageIcon,
  PenLine,
  Shirt,
  Sparkles,
} from 'lucide-react';
import {
  DetectedColor,
  ExtractionProgress,
  ExtractionResult,
  GARMENT_COLOR_PALETTE,
  extractGarmentFromPhoto,
} from '../../services/garmentExtraction';
import { processImageFile, saveUploadedImage } from '../../utils/imageStorage';
import { CameraCaptureView } from './CameraCaptureView';
import { GarmentEditorView, PreviewBgMode } from './GarmentEditorView';

export type SmartUploadCategory = 'Tops' | 'Bottoms' | 'Outerwear' | 'Shoes' | 'Accessories';

const CATEGORIES: SmartUploadCategory[] = [
  'Tops',
  'Bottoms',
  'Outerwear',
  'Shoes',
  'Accessories',
];

export interface SmartUploadedGarment {
  id: string;
  name: string;
  category: SmartUploadCategory;
  image: string;
  originalImage?: string;
  color?: string;
  colorHex?: string;
  brand?: string;
  notes: string;
  favorite: boolean;
  source: 'user';
  extractedBg?: PreviewBgMode;
}

interface SmartUploadFlowProps {
  onSaveItem: (item: SmartUploadedGarment) => void;
}

type FlowStep = 'choose' | 'camera' | 'processing' | 'error' | 'edit' | 'details';

function guessCategoryFromName(filename: string): SmartUploadCategory {
  const lower = filename.toLowerCase();
  if (/(jacket|coat|blazer|hoodie|cardigan|bomber|trench|overshirt)/.test(lower))
    return 'Outerwear';
  if (/(pant|trouser|jean|chino|short|skirt|denim)/.test(lower)) return 'Bottoms';
  if (/(shoe|sneaker|loafer|boot|heel|sandal|flat|derby)/.test(lower)) return 'Shoes';
  if (/(watch|bag|tote|belt|sunglass|glass|scarf|hat|cap)/.test(lower)) return 'Accessories';
  return 'Tops';
}

function cleanFileTitle(filename: string): string {
  return filename
    .replace(/\.[^.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (l) => l.toUpperCase());
}

export const SmartUploadFlow: React.FC<SmartUploadFlowProps> = ({ onSaveItem }) => {
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const directGalleryInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<FlowStep>('choose');
  const [lastInputMode, setLastInputMode] = useState<'camera' | 'gallery' | 'manual'>('gallery');

  // Extraction state
  const [sourceBlob, setSourceBlob] = useState<Blob | null>(null);
  const [sourcePreviewUrl, setSourcePreviewUrl] = useState<string>('');
  const [progress, setProgress] = useState<ExtractionProgress>({
    stage: 'preparing',
    percent: 0,
    label: 'Preparing photograph…',
  });
  const [extractionError, setExtractionError] = useState('');
  const [extractionResult, setExtractionResult] = useState<ExtractionResult | null>(null);

  // Final confirmed image for Save step
  const [finalImageDataUrl, setFinalImageDataUrl] = useState<string>('');
  const [originalImageDataUrl, setOriginalImageDataUrl] = useState<string>('');
  const [finalBgMode, setFinalBgMode] = useState<PreviewBgMode>('beige');

  // Save to My Closet metadata fields
  const [name, setName] = useState('');
  const [category, setCategory] = useState<SmartUploadCategory>('Tops');
  const [selectedColor, setSelectedColor] = useState<DetectedColor>(GARMENT_COLOR_PALETTE[2]);
  const [brand, setBrand] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const runExtraction = async (blob: Blob, previewUrl: string, suggestedName?: string) => {
    setSourceBlob(blob);
    setSourcePreviewUrl(previewUrl);
    setExtractionError('');
    setStep('processing');

    if (suggestedName && !name) {
      setName(cleanFileTitle(suggestedName));
      setCategory(guessCategoryFromName(suggestedName));
    }

    try {
      const result = await extractGarmentFromPhoto(blob, (p) => setProgress(p));
      setExtractionResult(result);
      setOriginalImageDataUrl(result.originalDataUrl);
      setSelectedColor(result.dominantColor);
      setStep('edit');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to extract clothing from this photograph.';
      setExtractionError(msg);
      setStep('error');
    }
  };

  const handleGallerySelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setExtractionError('Please choose a valid image file (JPG, PNG, or WebP).');
      setStep('error');
      return;
    }
    setLastInputMode('gallery');
    const url = URL.createObjectURL(file);
    runExtraction(file, url, file.name);
    e.target.value = '';
  };

  const handleDirectGallerySelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      e.target.value = '';
      return;
    }
    try {
      const processed = await processImageFile(file, 900);
      setFinalImageDataUrl(processed);
      setOriginalImageDataUrl(processed);
      setFinalBgMode('beige');
      setExtractionResult(null);
      if (!name.trim()) {
        setName(cleanFileTitle(file.name));
        setCategory(guessCategoryFromName(file.name));
      }
    } catch {
      // Keep current form state if file cannot be decoded
    } finally {
      e.target.value = '';
    }
  };

  const handleUseOriginalFallback = async () => {
    if (!sourceBlob) return;
    try {
      const file =
        sourceBlob instanceof File
          ? sourceBlob
          : new File([sourceBlob], 'garment.jpg', { type: sourceBlob.type || 'image/jpeg' });
      const dataUrl = await processImageFile(file, 900);
      setFinalImageDataUrl(dataUrl);
      setOriginalImageDataUrl(dataUrl);
      setFinalBgMode('beige');
      setStep('details');
    } catch {
      setStep('choose');
    }
  };

  const handleConfirmSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const savedProcessedRef = finalImageDataUrl
        ? await saveUploadedImage(finalImageDataUrl)
        : '';
      const savedOriginalRef = originalImageDataUrl
        ? await saveUploadedImage(originalImageDataUrl)
        : undefined;

      onSaveItem({
        id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: name.trim(),
        category,
        image: savedProcessedRef,
        originalImage: savedOriginalRef,
        color: selectedColor.name,
        colorHex: selectedColor.hex,
        brand: brand.trim() || undefined,
        notes: notes.trim(),
        favorite: false,
        source: 'user',
        extractedBg: finalImageDataUrl ? finalBgMode : undefined,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-4">
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        onChange={handleGallerySelect}
        className="hidden"
      />
      <input
        ref={directGalleryInputRef}
        type="file"
        accept="image/*"
        onChange={handleDirectGallerySelect}
        className="hidden"
      />

      {/* STEP 1: Choose Upload Method */}
      {step === 'choose' && (
        <div className="grid gap-2.5">
          <p className="text-xs leading-relaxed text-muted">
            Capture or select a clothing photograph to automatically isolate the garment, or
            add an item manually.
          </p>

          <button
            type="button"
            onClick={() => {
              setLastInputMode('camera');
              setStep('camera');
            }}
            className="glass-surface flex items-center gap-3.5 rounded-[24px] p-4 text-left transition-all hover:bg-white/90 active:scale-[0.99]"
          >
            <span className="glass-dark grid h-11 w-11 shrink-0 place-items-center rounded-full text-white">
              <Camera className="h-5 w-5" strokeWidth={1.6} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">Take Photo</p>
              <p className="mt-0.5 text-xs text-muted">
                Capture clothing directly with guided framing
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => galleryInputRef.current?.click()}
            className="glass-surface flex items-center gap-3.5 rounded-[24px] p-4 text-left transition-all hover:bg-white/90 active:scale-[0.99]"
          >
            <span className="glass-pill grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink">
              <ImageIcon className="h-5 w-5" strokeWidth={1.6} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">Upload from Gallery</p>
              <p className="mt-0.5 text-xs text-muted">
                AI extracts clothing &amp; removes background
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setLastInputMode('manual');
              setFinalImageDataUrl('');
              setOriginalImageDataUrl('');
              setExtractionResult(null);
              setStep('details');
            }}
            className="glass-surface flex items-center gap-3.5 rounded-[24px] p-4 text-left transition-all hover:bg-white/90 active:scale-[0.99]"
          >
            <span className="glass-pill grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink">
              <PenLine className="h-5 w-5" strokeWidth={1.6} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">Add Manually</p>
              <p className="mt-0.5 text-xs text-muted">
                Save item details without an image
              </p>
            </div>
          </button>
        </div>
      )}

      {/* STEP 2A: Camera Capture */}
      {step === 'camera' && (
        <CameraCaptureView
          onBack={() => setStep('choose')}
          onFallbackGallery={() => galleryInputRef.current?.click()}
          onConfirmCapture={(blob, previewUrl) => runExtraction(blob, previewUrl)}
        />
      )}

      {/* STEP 2B: Real AI Extraction Loading State */}
      {step === 'processing' && (
        <div className="grid gap-4 py-2 text-center">
          <div className="relative mx-auto aspect-[4/5] w-full max-w-[260px] overflow-hidden rounded-[26px] border border-white/80 bg-stone">
            {sourcePreviewUrl && (
              <img
                src={sourcePreviewUrl}
                alt="Processing garment"
                className="h-full w-full object-cover opacity-80"
              />
            )}
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/25 backdrop-blur-[2px]">
              <div className="glass-dock flex h-12 w-12 items-center justify-center rounded-full text-ink">
                <Sparkles className="h-5 w-5 animate-pulse" strokeWidth={1.6} />
              </div>
            </div>
          </div>

          <div className="mx-auto w-full max-w-[300px]">
            <div className="flex items-center justify-between text-xs font-semibold text-ink">
              <span className="truncate pr-2">{progress.label}</span>
              <span className="shrink-0 text-muted">{progress.percent}%</span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-stone">
              <div
                className="h-full rounded-full bg-ink transition-all duration-300"
                style={{ width: `${Math.max(8, progress.percent)}%` }}
              />
            </div>
            <p className="mt-2.5 text-[11px] text-muted">
              Running on-device garment segmentation &amp; background removal. First run downloads
              the neural weights once.
            </p>
          </div>
        </div>
      )}

      {/* STEP 2C: Honest Error / Failure State */}
      {step === 'error' && (
        <div className="glass-surface grid justify-items-center gap-3 rounded-[26px] p-5 text-center">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-[#8b392f]/10 text-[#8b392f]">
            <AlertCircle className="h-5 w-5" strokeWidth={1.7} />
          </span>
          <div>
            <p className="text-sm font-semibold text-ink">Extraction Could Not Complete</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">{extractionError}</p>
          </div>

          <div className="mt-2 grid w-full gap-2">
            {sourceBlob && (
              <button
                type="button"
                onClick={() => runExtraction(sourceBlob, sourcePreviewUrl)}
                className="glass-dark min-h-11 rounded-full px-4 text-xs font-semibold text-white"
              >
                Retry AI Extraction
              </button>
            )}
            {sourceBlob && (
              <button
                type="button"
                onClick={handleUseOriginalFallback}
                className="glass-pill min-h-11 rounded-full px-4 text-xs font-semibold text-ink"
              >
                Continue With Original Photo
              </button>
            )}
            <button
              type="button"
              onClick={() => setStep('choose')}
              className="min-h-10 text-xs font-semibold text-muted hover:text-ink"
            >
              Choose a Different Photo
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Minimal Image Editing & Preview */}
      {step === 'edit' && extractionResult && (
        <GarmentEditorView
          extractedDataUrl={extractionResult.processedDataUrl}
          originalDataUrl={extractionResult.originalDataUrl}
          personDetected={extractionResult.personDetected}
          partialOcclusionLikely={extractionResult.partialOcclusionLikely}
          notice={extractionResult.notice}
          onReplacePhoto={() => {
            if (lastInputMode === 'camera') setStep('camera');
            else setStep('choose');
          }}
          onConfirm={(finalDataUrl, bgMode) => {
            setFinalImageDataUrl(finalDataUrl);
            setFinalBgMode(bgMode);
            setStep('details');
          }}
        />
      )}

      {/* STEP 4: Save to My Closet */}
      {step === 'details' && (
        <form onSubmit={handleConfirmSave} className="grid gap-4">
          {/* Processed Thumbnail Preview or Manual Placeholder */}
          <div className="flex items-center gap-3.5 rounded-[24px] border border-white/85 bg-white/70 p-2.5 backdrop-blur-md">
            {finalImageDataUrl ? (
              <img
                src={finalImageDataUrl}
                alt="Final extracted garment"
                className="h-20 w-20 shrink-0 rounded-2xl bg-stone object-contain"
              />
            ) : (
              <div className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl bg-stone text-muted">
                <Shirt className="h-7 w-7" strokeWidth={1.4} />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-ink">
                {extractionResult
                  ? 'Catalog garment ready'
                  : finalImageDataUrl
                  ? 'Photo selected from gallery'
                  : 'Manual wardrobe entry'}
              </p>
              <p className="mt-0.5 text-[11px] text-muted">
                {extractionResult
                  ? 'Both processed and original photos are preserved locally.'
                  : finalImageDataUrl
                  ? 'Ready to save directly without editing.'
                  : 'You can add a photograph anytime from My Closet.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  if (extractionResult) {
                    setStep('edit');
                  } else {
                    directGalleryInputRef.current?.click();
                  }
                }}
                className="mt-1.5 text-[11px] font-semibold text-ink underline underline-offset-2"
              >
                {extractionResult
                  ? 'Back to Editor'
                  : finalImageDataUrl
                  ? 'Change Photo'
                  : 'Add Photo Instead'}
              </button>
            </div>
          </div>

          {/* Clothing Name */}
          <label className="grid gap-1.5 text-sm font-semibold">
            Clothing name *
            <input
              type="text"
              required
              autoFocus
              maxLength={65}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Oversized Ivory Shirt"
              className="min-h-12 w-full rounded-2xl border border-white/80 bg-white/80 px-4 text-[16px] sm:text-sm text-ink outline-none focus:border-ink/60 focus:bg-white"
            />
          </label>

          {/* Category */}
          <div className="grid gap-1.5">
            <span className="text-sm font-semibold">Category</span>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`min-h-9 rounded-full px-3.5 text-xs font-semibold transition-all ${
                    category === cat ? 'glass-dark text-white' : 'glass-pill text-muted hover:text-ink'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Colour Selector */}
          <div className="grid gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">Colour</span>
              <span className="text-xs text-muted">{selectedColor.name}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {GARMENT_COLOR_PALETTE.map((swatch) => {
                const active = selectedColor.hex === swatch.hex;
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    title={swatch.name}
                    aria-label={swatch.name}
                    onClick={() => setSelectedColor(swatch)}
                    className={`flex h-8 w-8 items-center justify-center rounded-full border transition-transform ${
                      active ? 'scale-110 border-ink ring-2 ring-ink/20' : 'border-ink/15'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  >
                    {active && (
                      <Check
                        className={`h-3.5 w-3.5 ${
                          swatch.hex === '#171717' ||
                          swatch.hex === '#3E3E3C' ||
                          swatch.hex === '#4E392E' ||
                          swatch.hex === '#283344' ||
                          swatch.hex === '#6E2B34'
                            ? 'text-white'
                            : 'text-ink'
                        }`}
                        strokeWidth={2.4}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Brand */}
          <label className="grid gap-1.5 text-sm font-semibold">
            Brand <span className="text-xs font-normal text-muted">(optional)</span>
            <input
              type="text"
              maxLength={50}
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="e.g. COS, Uniqlo, Nike"
              className="min-h-12 w-full rounded-2xl border border-white/80 bg-white/80 px-4 text-[16px] sm:text-sm text-ink outline-none focus:border-ink/60 focus:bg-white"
            />
          </label>

          {/* Optional Notes */}
          <label className="grid gap-1.5 text-sm font-semibold">
            Notes <span className="text-xs font-normal text-muted">(optional)</span>
            <textarea
              rows={2}
              maxLength={280}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Fit, fabric, or favourite pairings"
              className="w-full rounded-2xl border border-white/80 bg-white/80 px-4 py-3 text-[16px] sm:text-sm text-ink outline-none focus:border-ink/60 focus:bg-white"
            />
          </label>

          <button
            type="submit"
            disabled={saving || !name.trim()}
            className="glass-dark inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold text-white disabled:opacity-45"
          >
            {saving ? 'Saving to My Closet…' : 'Save to My Closet'}
          </button>
        </form>
      )}
    </div>
  );
};

import React, { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  Globe,
  Image as ImageIcon,
  PenLine,
  Shirt,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  DetectedColor,
  ExtractionProgress,
  GARMENT_COLOR_PALETTE,
} from '../../services/garmentExtraction';
import {
  DetectedClothingPiece,
  OutfitDetectionResult,
  classifyQuickPhoto,
  detectClothesFromPhoto,
} from '../../services/garmentDetection';
import {
  loadUploadedImage,
  processImageFile,
  saveUploadedImage,
} from '../../utils/imageStorage';
import { SmartImage } from '../SmartImage';
import { CameraCaptureView } from './CameraCaptureView';
import { GarmentEditorView, PreviewBgMode } from './GarmentEditorView';
import { OnlineMatchPicker } from './OnlineMatchPicker';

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
  onSaveItems?: (items: SmartUploadedGarment[]) => void;
  onboardingPhotos?: [string, string, string];
  initialScanPhotoRef?: string | null;
}

type FlowStep =
  | 'choose'
  | 'camera'
  | 'processing'
  | 'error'
  | 'match'
  | 'detected-multi'
  | 'edit'
  | 'details';

interface EditableDetectedPiece extends DetectedClothingPiece {
  selected: boolean;
  bgMode: PreviewBgMode;
  matchedOnline?: boolean;
}

async function persistGarmentImage(imageUrl: string): Promise<string> {
  if (!imageUrl) return '';
  if (imageUrl.startsWith('data:')) {
    return saveUploadedImage(imageUrl);
  }
  // Bundled local studio asset URLs (`/assets/...` or `/wardrobe/...`) load directly
  return imageUrl;
}

export const SmartUploadFlow: React.FC<SmartUploadFlowProps> = ({
  onSaveItem,
  onSaveItems,
  onboardingPhotos,
  initialScanPhotoRef,
}) => {
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const directGalleryInputRef = useRef<HTMLInputElement>(null);
  const autoScanTriggered = useRef(false);

  const [step, setStep] = useState<FlowStep>('choose');
  const [lastInputMode, setLastInputMode] = useState<'camera' | 'gallery' | 'manual' | 'online'>(
    'gallery'
  );

  // Detection & extraction state
  const [sourceInput, setSourceInput] = useState<Blob | string | null>(null);
  const [sourcePreviewUrl, setSourcePreviewUrl] = useState<string>('');
  const [progress, setProgress] = useState<ExtractionProgress>({
    stage: 'preparing',
    percent: 0,
    label: 'Preparing photograph…',
  });
  const [extractionError, setExtractionError] = useState('');
  const [detectionResult, setDetectionResult] = useState<OutfitDetectionResult | null>(null);

  // Multi-piece outfit detection state
  const [multiPieces, setMultiPieces] = useState<EditableDetectedPiece[]>([]);
  const [editingMultiId, setEditingMultiId] = useState<string | null>(null);
  const [matchingMultiId, setMatchingMultiId] = useState<string | null>(null);

  // Single-item confirmed image for Save step
  const [finalImageDataUrl, setFinalImageDataUrl] = useState<string>('');
  const [originalImageDataUrl, setOriginalImageDataUrl] = useState<string>('');
  const [finalBgMode, setFinalBgMode] = useState<PreviewBgMode>('beige');
  const [detectedBadge, setDetectedBadge] = useState<string>('');
  const [quickClassifying, setQuickClassifying] = useState(false);

  // Save to My Closet metadata fields
  const [name, setName] = useState('');
  const [category, setCategory] = useState<SmartUploadCategory>('Tops');
  const [selectedColor, setSelectedColor] = useState<DetectedColor>(GARMENT_COLOR_PALETTE[2]);
  const [brand, setBrand] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const runDetection = async (input: Blob | string, previewUrl: string) => {
    setSourceInput(input);
    setSourcePreviewUrl(previewUrl);
    setExtractionError('');
    setEditingMultiId(null);
    setMatchingMultiId(null);
    setStep('processing');

    try {
      const result = await detectClothesFromPhoto(input, (p) => setProgress(p));
      setDetectionResult(result);
      setOriginalImageDataUrl(result.originalDataUrl);

      if (result.pieces.length >= 2) {
        setMultiPieces(
          result.pieces.map((p) => ({
            ...p,
            selected: true,
            bgMode: 'beige' as PreviewBgMode,
          }))
        );
        setStep('detected-multi');
      } else if (result.pieces.length === 1) {
        const piece = result.pieces[0];
        setName(piece.name);
        setCategory(piece.category);
        setSelectedColor(piece.dominantColor);
        setDetectedBadge(
          piece.confidence === 'low'
            ? `Suggested: ${piece.garmentType} · ${piece.dominantColor.name}`
            : `Auto-detected: ${piece.garmentType} · ${piece.dominantColor.name}`
        );
        // When a person is wearing the garment (e.g., crossed arms), prefer clean studio/online matches first
        if (result.personDetected) {
          setStep('match');
        } else {
          setStep('edit');
        }
      } else {
        throw new Error('No clear clothing item could be detected in this photograph.');
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to detect clothing from this photograph.';
      setExtractionError(msg);
      setStep('error');
    }
  };

  // Scan an onboarding or saved `idb://` photo directly
  const scanSavedPhotoRef = async (photoRef: string) => {
    setLastInputMode('gallery');
    const resolved = await loadUploadedImage(photoRef);
    if (!resolved) {
      setExtractionError('Could not load the saved photograph.');
      setStep('error');
      return;
    }
    runDetection(resolved, resolved);
  };

  useEffect(() => {
    if (initialScanPhotoRef && !autoScanTriggered.current) {
      autoScanTriggered.current = true;
      scanSavedPhotoRef(initialScanPhotoRef);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialScanPhotoRef]);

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
    runDetection(file, url);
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
      setDetectionResult(null);
      setDetectedBadge('');

      // Run fast on-device classification so name, category, and colour auto-fill from the photo
      setQuickClassifying(true);
      try {
        const match = await classifyQuickPhoto(file);
        setName(match.name);
        setCategory(match.category);
        setSelectedColor(match.dominantColor);
        setDetectedBadge(`Auto-detected: ${match.garmentType} · ${match.dominantColor.name}`);
      } catch {
        // Leave fields editable if classifier cannot run offline
      } finally {
        setQuickClassifying(false);
      }
    } catch {
      // Keep current form state if file cannot be decoded
    } finally {
      e.target.value = '';
    }
  };

  const handleUseOriginalFallback = async () => {
    if (!sourceInput) return;
    try {
      let dataUrl: string;
      if (typeof sourceInput === 'string') {
        dataUrl = sourceInput;
      } else {
        const file =
          sourceInput instanceof File
            ? sourceInput
            : new File([sourceInput], 'garment.jpg', {
                type: sourceInput.type || 'image/jpeg',
              });
        dataUrl = await processImageFile(file, 900);
      }
      setFinalImageDataUrl(dataUrl);
      setOriginalImageDataUrl(dataUrl);
      setFinalBgMode('beige');
      setDetectionResult(null);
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
      const savedProcessedRef = await persistGarmentImage(finalImageDataUrl);
      const savedOriginalRef = originalImageDataUrl
        ? await persistGarmentImage(originalImageDataUrl)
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

  const handleSaveMultiPieces = async () => {
    const chosen = multiPieces.filter((p) => p.selected && p.name.trim());
    if (!chosen.length) return;
    setSaving(true);
    try {
      const savedOriginalRef = originalImageDataUrl
        ? await persistGarmentImage(originalImageDataUrl)
        : undefined;

      const created: SmartUploadedGarment[] = [];
      for (const piece of chosen) {
        const savedProcessedRef = await persistGarmentImage(piece.processedDataUrl);
        created.push({
          id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: piece.name.trim(),
          category: piece.category,
          image: savedProcessedRef,
          originalImage: savedOriginalRef,
          color: piece.dominantColor.name,
          colorHex: piece.dominantColor.hex,
          notes: piece.matchedOnline
            ? `Matched clean studio photo for ${piece.garmentType.toLowerCase()}.`
            : `Auto-detected ${piece.garmentType.toLowerCase()} from outfit photo.`,
          favorite: false,
          source: 'user',
          extractedBg: piece.bgMode,
        });
      }

      if (onSaveItems) {
        onSaveItems(created);
      } else {
        for (const item of created) onSaveItem(item);
      }
    } finally {
      setSaving(false);
    }
  };

  const activeSinglePiece = detectionResult?.pieces[0];
  const activeMultiEditPiece = editingMultiId
    ? multiPieces.find((p) => p.id === editingMultiId)
    : undefined;
  const activeMultiMatchPiece = matchingMultiId
    ? multiPieces.find((p) => p.id === matchingMultiId)
    : undefined;
  const selectedMultiCount = multiPieces.filter((p) => p.selected && p.name.trim()).length;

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
            Upload a photo to detect your clothes and match clean studio product photos online,
            or import directly from any store link.
          </p>

          <button
            type="button"
            onClick={() => galleryInputRef.current?.click()}
            className="glass-surface flex items-center gap-3.5 rounded-[24px] p-4 text-left transition-all hover:bg-white/90 active:scale-[0.99]"
          >
            <span className="glass-dark grid h-11 w-11 shrink-0 place-items-center rounded-full text-white">
              <ImageIcon className="h-5 w-5" strokeWidth={1.6} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">Upload from Gallery</p>
              <p className="mt-0.5 text-xs text-muted">
                Detects clothes &amp; finds clean studio product photos
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setLastInputMode('online');
              setDetectionResult(null);
              setOriginalImageDataUrl('');
              setMatchingMultiId(null);
              setName('');
              setCategory('Tops');
              setStep('match');
            }}
            className="glass-surface flex items-center gap-3.5 rounded-[24px] p-4 text-left transition-all hover:bg-white/90 active:scale-[0.99]"
          >
            <span className="glass-pill grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink">
              <Globe className="h-5 w-5" strokeWidth={1.6} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">Find Online / Paste Link</p>
              <p className="mt-0.5 text-xs text-muted">
                Search studio clothes or paste any brand store link
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setLastInputMode('camera');
              setStep('camera');
            }}
            className="glass-surface flex items-center gap-3.5 rounded-[24px] p-4 text-left transition-all hover:bg-white/90 active:scale-[0.99]"
          >
            <span className="glass-pill grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink">
              <Camera className="h-5 w-5" strokeWidth={1.6} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">Take Photo</p>
              <p className="mt-0.5 text-xs text-muted">
                Capture clothes directly with guided framing
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setLastInputMode('manual');
              setFinalImageDataUrl('');
              setOriginalImageDataUrl('');
              setDetectionResult(null);
              setDetectedBadge('');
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
                Add details or attach a photo without editing
              </p>
            </div>
          </button>

          {/* One-tap scan from the user's 3 onboarding photos */}
          {onboardingPhotos && (
            <div className="glass-surface mt-1 rounded-[24px] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-ink" strokeWidth={1.8} />
                  <p className="text-xs font-semibold text-ink">
                    Detect from Your Photos
                  </p>
                </div>
                <span className="text-[10.5px] text-muted">Tap a photo</span>
              </div>
              <div className="mt-2.5 grid grid-cols-3 gap-2">
                {onboardingPhotos.map((photoRef, idx) => (
                  <button
                    key={`${photoRef}-${idx}`}
                    type="button"
                    onClick={() => scanSavedPhotoRef(photoRef)}
                    aria-label={`Detect clothes in onboarding photo 0${idx + 1}`}
                    className="group relative aspect-[3/4] overflow-hidden rounded-2xl border border-white/90 bg-stone transition-transform hover:-translate-y-0.5 active:scale-95"
                  >
                    <SmartImage
                      src={photoRef}
                      alt={`Onboarding photo 0${idx + 1}`}
                      className="h-full w-full object-cover object-[center_20%]"
                    />
                    <span className="absolute inset-x-1.5 bottom-1.5 rounded-full bg-black/65 py-0.5 text-center text-[9.5px] font-semibold text-white backdrop-blur-sm">
                      Scan 0{idx + 1}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* STEP 2A: Camera Capture */}
      {step === 'camera' && (
        <CameraCaptureView
          onBack={() => setStep('choose')}
          onFallbackGallery={() => galleryInputRef.current?.click()}
          onConfirmCapture={(blob, previewUrl) => runDetection(blob, previewUrl)}
        />
      )}

      {/* STEP 2B: Real On-Device AI Detection Loading State */}
      {step === 'processing' && (
        <div className="grid gap-4 py-2 text-center">
          <div className="relative mx-auto aspect-[4/5] w-full max-w-[260px] overflow-hidden rounded-[26px] border border-white/80 bg-stone">
            {sourcePreviewUrl && (
              <img
                src={sourcePreviewUrl}
                alt="Analyzing clothing"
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
              Detecting garments, category &amp; colour to find clean studio product matches.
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
            <p className="text-sm font-semibold text-ink">Detection Could Not Complete</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">{extractionError}</p>
          </div>

          <div className="mt-2 grid w-full gap-2">
            <button
              type="button"
              onClick={() => setStep('match')}
              className="glass-dark min-h-11 rounded-full px-4 text-xs font-semibold text-white"
            >
              Find Clean Photo Online Instead
            </button>
            {sourceInput && (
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

      {/* STEP 3A: Clean Studio & Online Product Match Picker */}
      {step === 'match' && (
        <OnlineMatchPicker
          initialQuery={
            activeMultiMatchPiece
              ? activeMultiMatchPiece.name
              : name || activeSinglePiece?.name || 'Knit Sweater'
          }
          category={
            activeMultiMatchPiece
              ? activeMultiMatchPiece.category
              : category
          }
          colorHex={
            activeMultiMatchPiece
              ? activeMultiMatchPiece.dominantColor.hex
              : selectedColor.hex
          }
          sourcePhotoUrl={detectionResult?.originalDataUrl}
          occlusionNotice={Boolean(detectionResult?.partialOcclusionLikely)}
          onSelectPhoto={(chosenUrl, suggestedTitle) => {
            if (activeMultiMatchPiece) {
              setMultiPieces((prev) =>
                prev.map((p) =>
                  p.id === activeMultiMatchPiece.id
                    ? {
                        ...p,
                        processedDataUrl: chosenUrl,
                        matchedOnline: true,
                        name: suggestedTitle || p.name,
                      }
                    : p
                )
              );
              setMatchingMultiId(null);
              setStep('detected-multi');
            } else {
              setFinalImageDataUrl(chosenUrl);
              setFinalBgMode('beige');
              if (suggestedTitle && !name.trim()) {
                setName(suggestedTitle);
              }
              setDetectedBadge('Clean studio product match selected');
              setStep('details');
            }
          }}
          onSwitchToCutout={
            activeMultiMatchPiece
              ? () => {
                  const id = activeMultiMatchPiece.id;
                  setMatchingMultiId(null);
                  setEditingMultiId(id);
                  setStep('edit');
                }
              : activeSinglePiece
              ? () => setStep('edit')
              : undefined
          }
          onUseOriginalPhoto={
            detectionResult?.originalDataUrl && !activeMultiMatchPiece
              ? () => {
                  setFinalImageDataUrl(detectionResult.originalDataUrl);
                  setStep('details');
                }
              : undefined
          }
          onBack={() => {
            if (activeMultiMatchPiece) {
              setMatchingMultiId(null);
              setStep('detected-multi');
            } else {
              setStep('choose');
            }
          }}
        />
      )}

      {/* STEP 3B: Multi-Piece Detected Outfit Review */}
      {step === 'detected-multi' && detectionResult && (
        <div className="grid gap-3.5">
          {/* Source summary header */}
          <div className="flex items-center gap-3 rounded-[22px] border border-white/85 bg-white/75 p-2.5 backdrop-blur-md">
            <img
              src={detectionResult.originalDataUrl}
              alt="Scanned outfit"
              className="h-14 w-14 shrink-0 rounded-xl object-cover object-[center_20%]"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-ink">
                Detected {multiPieces.length} clothing{' '}
                {multiPieces.length === 1 ? 'piece' : 'pieces'}
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-muted">
                Tap <strong className="text-ink">Find Clean Photo</strong> on any piece to swap
                cutouts for a crisp studio product image.
              </p>
            </div>
          </div>

          {/* Detected Piece Cards */}
          <div className="grid gap-2.5">
            {multiPieces.map((piece) => (
              <div
                key={piece.id}
                className={`rounded-[22px] border p-3 transition-all ${
                  piece.selected
                    ? 'border-ink/15 bg-white shadow-sm'
                    : 'border-white/70 bg-white/50 opacity-60'
                }`}
              >
                <div className="flex items-start gap-3">
                  {/* Selection Checkbox */}
                  <button
                    type="button"
                    aria-pressed={piece.selected}
                    aria-label={`${piece.selected ? 'Deselect' : 'Select'} ${piece.name}`}
                    onClick={() =>
                      setMultiPieces((prev) =>
                        prev.map((p) =>
                          p.id === piece.id ? { ...p, selected: !p.selected } : p
                        )
                      )
                    }
                    className={`mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full border transition-colors ${
                      piece.selected
                        ? 'border-ink bg-ink text-white'
                        : 'border-ink/30 bg-white text-transparent'
                    }`}
                  >
                    <Check className="h-3 w-3" strokeWidth={2.8} />
                  </button>

                  {/* Cutout or Matched Studio Thumbnail */}
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-stone p-1">
                    <img
                      src={piece.processedDataUrl}
                      alt={piece.name}
                      className="h-full w-full object-contain"
                    />
                  </div>

                  {/* Editable Name + Actions */}
                  <div className="min-w-0 flex-1">
                    <input
                      type="text"
                      value={piece.name}
                      maxLength={65}
                      onChange={(e) => {
                        const val = e.target.value;
                        setMultiPieces((prev) =>
                          prev.map((p) => (p.id === piece.id ? { ...p, name: val } : p))
                        );
                      }}
                      className="w-full rounded-xl border border-ink/10 bg-[#F7F6F2] px-2.5 py-1.5 text-xs font-semibold text-ink outline-none focus:border-ink/50 focus:bg-white"
                    />

                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setMatchingMultiId(piece.id);
                          setStep('match');
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-[#171717] px-2.5 py-1 text-[10.5px] font-semibold text-white hover:bg-black"
                      >
                        <Globe className="h-3 w-3" />
                        {piece.matchedOnline ? 'Change Photo' : 'Find Clean Photo'}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingMultiId(piece.id);
                          setStep('edit');
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted hover:text-ink"
                      >
                        <SlidersHorizontal className="h-3 w-3" />
                        Refine
                      </button>
                    </div>
                  </div>
                </div>

                {/* Category pills */}
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() =>
                        setMultiPieces((prev) =>
                          prev.map((p) => (p.id === piece.id ? { ...p, category: cat } : p))
                        )
                      }
                      className={`rounded-full px-2.5 py-1 text-[10.5px] font-semibold transition-colors ${
                        piece.category === cat
                          ? 'bg-ink text-white'
                          : 'bg-[#F3F3F5] text-muted hover:text-ink'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Save All Selected CTA */}
          <div className="grid gap-2 pt-1">
            <button
              type="button"
              disabled={saving || selectedMultiCount === 0}
              onClick={handleSaveMultiPieces}
              className="glass-dark inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold text-white disabled:opacity-45"
            >
              {saving
                ? 'Saving to My Closet…'
                : `Save ${selectedMultiCount} ${
                    selectedMultiCount === 1 ? 'Piece' : 'Pieces'
                  } to My Closet`}
            </button>
            <button
              type="button"
              onClick={() => setStep('choose')}
              className="min-h-9 text-xs font-semibold text-muted hover:text-ink"
            >
              Scan a Different Photo
            </button>
          </div>
        </div>
      )}

      {/* STEP 3C: Minimal Image Editing & Preview (Single Piece or Refining a Multi-Piece Cutout) */}
      {step === 'edit' &&
        detectionResult &&
        (activeMultiEditPiece || activeSinglePiece) && (
          <div className="grid gap-3">
            <button
              type="button"
              onClick={() => {
                if (activeMultiEditPiece) {
                  const id = activeMultiEditPiece.id;
                  setEditingMultiId(null);
                  setMatchingMultiId(id);
                }
                setStep('match');
              }}
              className="glass-surface flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-left text-xs font-semibold text-ink hover:bg-white"
            >
              <span className="inline-flex items-center gap-2">
                <Globe className="h-4 w-4 shrink-0" />
                Prefer a clean studio / online photo instead?
              </span>
              <span className="shrink-0 underline underline-offset-2">Find match</span>
            </button>

            <GarmentEditorView
              extractedDataUrl={
                (activeMultiEditPiece ?? activeSinglePiece)!.processedDataUrl
              }
              originalDataUrl={detectionResult.originalDataUrl}
              personDetected={detectionResult.personDetected}
              partialOcclusionLikely={detectionResult.partialOcclusionLikely}
              notice={
                activeMultiEditPiece
                  ? `Refining ${activeMultiEditPiece.name} (${activeMultiEditPiece.category})`
                  : detectionResult.notice
              }
              onReplacePhoto={() => {
                if (activeMultiEditPiece) {
                  setEditingMultiId(null);
                  setStep('detected-multi');
                } else if (lastInputMode === 'camera') {
                  setStep('camera');
                } else {
                  setStep('choose');
                }
              }}
              onConfirm={(finalDataUrl, bgMode) => {
                if (activeMultiEditPiece) {
                  setMultiPieces((prev) =>
                    prev.map((p) =>
                      p.id === activeMultiEditPiece.id
                        ? { ...p, processedDataUrl: finalDataUrl, bgMode, matchedOnline: false }
                        : p
                    )
                  );
                  setEditingMultiId(null);
                  setStep('detected-multi');
                } else {
                  setFinalImageDataUrl(finalDataUrl);
                  setFinalBgMode(bgMode);
                  setStep('details');
                }
              }}
            />
          </div>
        )}

      {/* STEP 4: Save Single Item to My Closet */}
      {step === 'details' && (
        <form onSubmit={handleConfirmSave} className="grid gap-4">
          {/* Processed Thumbnail Preview or Manual Placeholder */}
          <div className="flex items-center gap-3.5 rounded-[24px] border border-white/85 bg-white/70 p-2.5 backdrop-blur-md">
            {finalImageDataUrl ? (
              <img
                src={finalImageDataUrl}
                alt="Final garment"
                className="h-20 w-20 shrink-0 rounded-2xl bg-stone object-contain"
              />
            ) : (
              <div className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl bg-stone text-muted">
                <Shirt className="h-7 w-7" strokeWidth={1.4} />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-ink">
                {finalImageDataUrl
                  ? quickClassifying
                    ? 'Detecting clothing details…'
                    : 'Garment photo ready'
                  : 'Manual wardrobe entry'}
              </p>
              <p className="mt-0.5 text-[11px] text-muted">
                {detectedBadge
                  ? detectedBadge
                  : finalImageDataUrl
                  ? 'Ready to save straight to My Closet.'
                  : 'You can add a photograph anytime from My Closet.'}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep('match')}
                  className="text-[11px] font-semibold text-ink underline underline-offset-2"
                >
                  Find Clean Online Photo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (detectionResult) {
                      setStep('edit');
                    } else {
                      directGalleryInputRef.current?.click();
                    }
                  }}
                  className="text-[11px] font-semibold text-muted underline underline-offset-2 hover:text-ink"
                >
                  {detectionResult
                    ? 'Edit Cutout'
                    : finalImageDataUrl
                    ? 'Change Photo'
                    : 'Add Photo Instead'}
                </button>
              </div>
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

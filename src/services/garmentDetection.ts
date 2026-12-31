/**
 * Real On-Device Clothing Detection & Multi-Garment Outfit Parser for VESTRA.
 *
 * Combines three real Google MediaPipe neural models running locally via WASM
 * (zero fake AI, zero external API keys required, works on iOS Safari, Android, and Desktop):
 * 1. ImageClassifier (`efficientnet_lite2.tflite`) — classifies garments, footwear, and accessories.
 * 2. PoseLandmarker (`pose_landmarker_lite.task`) — locates 33 body landmarks (shoulders, hips,
 *    knees, ankles, feet, head) to split full outfits into accurate Upper / Lower / Footwear / Accessory zones.
 * 3. ImageSegmenter (`selfie_multiclass_256x256.tflite`) — pixel-level clothing vs. skin/hair/face masks.
 */

import { FilesetResolver, ImageClassifier, PoseLandmarker } from '@mediapipe/tasks-vision';
import {
  DetectedColor,
  ExtractionProgress,
  GARMENT_COLOR_PALETTE,
  analyzePersonAndClothes,
  centerCropAndInspect,
  extractFlatLayFallback,
  extractGarmentFromPhoto,
  matchNearestPaletteColor,
  normalizeToCanvas,
  upsampleMaskToAlpha,
} from './garmentExtraction';

export type DetectedCategory = 'Tops' | 'Bottoms' | 'Outerwear' | 'Shoes' | 'Accessories';
export type DetectionZone = 'single' | 'upper' | 'lower' | 'footwear' | 'accessory';

export interface DetectedClothingPiece {
  id: string;
  /** Auto-detected editorial item name (e.g. "Ivory Knit Sweater", "White Sneakers") */
  name: string;
  /** Auto-detected VESTRA closet category */
  category: DetectedCategory;
  /** Short garment type (e.g. "Sneakers", "Denim Jeans", "Tailored Blazer") */
  garmentType: string;
  /** Centered transparent PNG cutout of this individual garment */
  processedDataUrl: string;
  /** Auto-detected dominant garment colour */
  dominantColor: DetectedColor;
  /** Confidence tier derived from real classifier score */
  confidence: 'high' | 'medium' | 'low';
  /** Raw classifier score 0..1 */
  score: number;
  /** Raw neural label when matched */
  rawLabel?: string;
  /** Body / image zone this item came from */
  zone: DetectionZone;
}

export interface OutfitDetectionResult {
  pieces: DetectedClothingPiece[];
  originalDataUrl: string;
  personDetected: boolean;
  partialOcclusionLikely: boolean;
  summary: string;
  notice?: string;
}

const MEDIAPIPE_WASM_ROOT = `${import.meta.env.BASE_URL}mediapipe/wasm`;
const IMAGE_CLASSIFIER_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/image_classifier/efficientnet_lite2/int8/latest/efficientnet_lite2.tflite';
const POSE_LANDMARKER_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task';

let classifierPromise: Promise<ImageClassifier> | null = null;
let poseLandmarkerPromise: Promise<PoseLandmarker> | null = null;

async function getImageClassifier(): Promise<ImageClassifier> {
  if (!classifierPromise) {
    classifierPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_ROOT);
      return ImageClassifier.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: IMAGE_CLASSIFIER_MODEL_URL,
          delegate: 'CPU',
        },
        runningMode: 'IMAGE',
        maxResults: 12,
        scoreThreshold: 0.025,
      });
    })().catch((err) => {
      classifierPromise = null;
      throw err;
    });
  }
  return classifierPromise;
}

async function getPoseLandmarker(): Promise<PoseLandmarker> {
  if (!poseLandmarkerPromise) {
    poseLandmarkerPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_ROOT);
      return PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: POSE_LANDMARKER_MODEL_URL,
          delegate: 'CPU',
        },
        runningMode: 'IMAGE',
        numPoses: 1,
        minPoseDetectionConfidence: 0.4,
        minPosePresenceConfidence: 0.4,
      });
    })().catch((err) => {
      poseLandmarkerPromise = null;
      throw err;
    });
  }
  return poseLandmarkerPromise;
}

interface TaxonomyRule {
  pattern: RegExp;
  category: DetectedCategory;
  garmentType: string;
  weight?: number;
}

const FASHION_TAXONOMY: TaxonomyRule[] = [
  // Shoes
  { pattern: /running shoe|sneaker|tennis shoe|trainer/, category: 'Shoes', garmentType: 'Sneakers', weight: 1.25 },
  { pattern: /\bloafer\b/, category: 'Shoes', garmentType: 'Loafers', weight: 1.25 },
  { pattern: /cowboy boot|\bboot\b/, category: 'Shoes', garmentType: 'Boots', weight: 1.2 },
  { pattern: /\bsandal\b/, category: 'Shoes', garmentType: 'Sandals', weight: 1.2 },
  { pattern: /\bclog\b|wooden shoe/, category: 'Shoes', garmentType: 'Mules', weight: 1.1 },

  // Outerwear
  { pattern: /trench coat/, category: 'Outerwear', garmentType: 'Trench Coat', weight: 1.25 },
  { pattern: /fur coat|overcoat/, category: 'Outerwear', garmentType: 'Overcoat', weight: 1.2 },
  { pattern: /lab coat/, category: 'Outerwear', garmentType: 'Long Coat', weight: 1.1 },
  { pattern: /\bsuit\b|blazer|tuxedo/, category: 'Outerwear', garmentType: 'Tailored Blazer', weight: 1.15 },
  { pattern: /cardigan/, category: 'Outerwear', garmentType: 'Cardigan', weight: 1.15 },
  { pattern: /bulletproof vest|\bvest\b/, category: 'Outerwear', garmentType: 'Utility Vest', weight: 1.05 },
  { pattern: /cloak|poncho|cape|windbreaker|jacket/, category: 'Outerwear', garmentType: 'Jacket', weight: 1.15 },

  // Bottoms
  { pattern: /\bjean\b|blue jean|denim/, category: 'Bottoms', garmentType: 'Denim Jeans', weight: 1.3 },
  { pattern: /miniskirt|hoopskirt|overskirt|\bskirt\b/, category: 'Bottoms', garmentType: 'Skirt', weight: 1.2 },
  { pattern: /swimming trunks|\bshorts\b|\btrunks\b/, category: 'Bottoms', garmentType: 'Shorts', weight: 1.15 },
  { pattern: /trouser|pant|chino|legging/, category: 'Bottoms', garmentType: 'Trousers', weight: 1.2 },

  // Tops
  { pattern: /sweatshirt|hoodie/, category: 'Tops', garmentType: 'Sweatshirt', weight: 1.2 },
  { pattern: /jersey|t-shirt|tee shirt/, category: 'Tops', garmentType: 'T-Shirt', weight: 1.2 },
  { pattern: /sweater|pullover|knitwear/, category: 'Tops', garmentType: 'Knit Sweater', weight: 1.2 },
  { pattern: /kimono|sarong|vestment|academic gown|\bgown\b|abayas?/, category: 'Tops', garmentType: 'Kurta / Tunic', weight: 1.05 },
  { pattern: /pajama|pyjama|shirt|blouse|polo/, category: 'Tops', garmentType: 'Shirt', weight: 1.1 },
  { pattern: /maillot|tank suit|brassiere|bikini/, category: 'Tops', garmentType: 'Fitted Top', weight: 1.0 },

  // Accessories
  { pattern: /sunglass|dark glasses|shades/, category: 'Accessories', garmentType: 'Sunglasses', weight: 1.3 },
  { pattern: /digital watch|analog clock|stopwatch|wristwatch|\bwatch\b/, category: 'Accessories', garmentType: 'Watch', weight: 1.2 },
  { pattern: /backpack|knapsack|rucksack/, category: 'Accessories', garmentType: 'Backpack', weight: 1.2 },
  { pattern: /purse|handbag|mailbag|satchel|tote/, category: 'Accessories', garmentType: 'Bag', weight: 1.2 },
  { pattern: /wallet|billfold/, category: 'Accessories', garmentType: 'Wallet', weight: 1.15 },
  { pattern: /bowtie|bow-tie|windsor tie|bolo tie|\btie\b/, category: 'Accessories', garmentType: 'Tie', weight: 1.15 },
  { pattern: /\bstole\b|feather boa|\bscarf\b/, category: 'Accessories', garmentType: 'Scarf', weight: 1.15 },
  { pattern: /cowboy hat|sombrero|bonnet|baseball cap|beanie|mortarboard|bearskin|bathing cap|shower cap|\bhat\b|\bcap\b/, category: 'Accessories', garmentType: 'Cap / Hat', weight: 1.15 },
  { pattern: /\bbuckle\b|\bbelt\b/, category: 'Accessories', garmentType: 'Belt', weight: 1.1 },
  { pattern: /mitten|glove/, category: 'Accessories', garmentType: 'Gloves', weight: 1.1 },
];

const SHORT_COLOR_LABEL: Record<string, string> = {
  'Optic White': 'White',
  'Warm Ivory': 'Ivory',
  'Oatmeal Beige': 'Beige',
  Sand: 'Sand',
  'Muted Taupe': 'Taupe',
  'Warm Grey': 'Grey',
  Charcoal: 'Charcoal',
  'Matte Black': 'Black',
  'Espresso Brown': 'Brown',
  'Navy / Indigo': 'Navy',
  'Sky Blue': 'Sky Blue',
  Olive: 'Olive',
  Burgundy: 'Burgundy',
  'Dusty Rose': 'Dusty Rose',
};

function buildGarmentName(color: DetectedColor, garmentType: string): string {
  const shortColor = SHORT_COLOR_LABEL[color.name] ?? color.name;
  return `${shortColor} ${garmentType}`;
}

/**
 * Composites a transparent garment canvas onto a clean neutral studio card
 * so ImageNet classification does not misread transparent pixels as black.
 */
function flattenOnStudioCard(source: HTMLCanvasElement, size = 320): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = size;
  out.height = size;
  const ctx = out.getContext('2d')!;
  ctx.fillStyle = '#F4F3EF';
  ctx.fillRect(0, 0, size, size);
  const scale = Math.min(size / source.width, size / source.height);
  const dw = Math.round(source.width * scale);
  const dh = Math.round(source.height * scale);
  ctx.drawImage(source, Math.round((size - dw) / 2), Math.round((size - dh) / 2), dw, dh);
  return out;
}

/**
 * Heuristic fallback based on garment shape & color when neural classifier scores are low.
 */
function inferFallbackFromGeometry(
  cutoutCanvas: HTMLCanvasElement,
  color: DetectedColor,
  zone: DetectionZone
): { category: DetectedCategory; garmentType: string } {
  if (zone === 'lower') {
    if (color.name === 'Navy / Indigo' || color.name === 'Sky Blue') {
      return { category: 'Bottoms', garmentType: 'Denim Jeans' };
    }
    return { category: 'Bottoms', garmentType: 'Tailored Trousers' };
  }
  if (zone === 'footwear') {
    return { category: 'Shoes', garmentType: 'Sneakers' };
  }
  if (zone === 'accessory') {
    return { category: 'Accessories', garmentType: 'Accessory' };
  }
  if (zone === 'upper') {
    return { category: 'Tops', garmentType: 'Shirt / Top' };
  }

  // Single garment geometry check (opaque bounding box & lower-half leg split)
  const w = cutoutCanvas.width;
  const h = cutoutCanvas.height;
  const data = cutoutCanvas.getContext('2d')!.getImageData(0, 0, w, h).data;
  let minX = w, maxX = 0, minY = h, maxY = 0;
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      if (data[(y * w + x) * 4 + 3] > 60) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  const bw = Math.max(1, maxX - minX);
  const bh = Math.max(1, maxY - minY);
  const aspect = bw / bh;

  if (aspect > 1.48) {
    return { category: 'Shoes', garmentType: 'Sneakers' };
  }

  // Check if lower center has a transparent vertical gap (typical of trousers/jeans)
  if (bh > bw * 1.1) {
    const midX = Math.round((minX + maxX) / 2);
    const startY = Math.round(minY + bh * 0.55);
    const endY = Math.round(minY + bh * 0.92);
    let gapRows = 0;
    let totalRows = 0;
    for (let y = startY; y < endY; y += 3) {
      totalRows++;
      const centerAlpha = data[(y * w + midX) * 4 + 3];
      const leftAlpha = data[(y * w + Math.round(minX + bw * 0.25)) * 4 + 3];
      const rightAlpha = data[(y * w + Math.round(minX + bw * 0.75)) * 4 + 3];
      if (centerAlpha < 40 && leftAlpha > 140 && rightAlpha > 140) {
        gapRows++;
      }
    }
    if (totalRows > 0 && gapRows / totalRows > 0.35) {
      const isDenim = color.name === 'Navy / Indigo' || color.name === 'Sky Blue';
      return {
        category: 'Bottoms',
        garmentType: isDenim ? 'Denim Jeans' : 'Trousers',
      };
    }
  }

  return { category: 'Tops', garmentType: 'Shirt / Top' };
}

export interface ClassificationMatch {
  category: DetectedCategory;
  garmentType: string;
  name: string;
  confidence: 'high' | 'medium' | 'low';
  score: number;
  rawLabel?: string;
}

/**
 * Classifies a garment canvas using MediaPipe EfficientNet-Lite2 (ImageNet-1000)
 * mapped cleanly onto VESTRA's wardrobe categories.
 */
export async function classifyGarmentCanvas(
  canvas: HTMLCanvasElement,
  dominantColor: DetectedColor,
  zone: DetectionZone = 'single'
): Promise<ClassificationMatch> {
  const allowedByZone: Record<DetectionZone, Set<DetectedCategory>> = {
    single: new Set(['Tops', 'Bottoms', 'Outerwear', 'Shoes', 'Accessories']),
    upper: new Set(['Tops', 'Outerwear']),
    lower: new Set(['Bottoms']),
    footwear: new Set(['Shoes']),
    accessory: new Set(['Accessories']),
  };

  try {
    const classifier = await getImageClassifier();
    const studioCard = flattenOnStudioCard(canvas, 320);
    const res = classifier.classify(studioCard);
    const categories = res.classifications?.[0]?.categories ?? [];

    let bestMatch: {
      category: DetectedCategory;
      garmentType: string;
      weightedScore: number;
      rawScore: number;
      rawLabel: string;
    } | null = null;

    for (const item of categories) {
      const label = (item.categoryName || item.displayName || '').toLowerCase();
      if (!label) continue;

      for (const rule of FASHION_TAXONOMY) {
        if (!allowedByZone[zone].has(rule.category)) continue;
        if (rule.pattern.test(label)) {
          const weighted = item.score * (rule.weight ?? 1);
          if (!bestMatch || weighted > bestMatch.weightedScore) {
            bestMatch = {
              category: rule.category,
              garmentType: rule.garmentType,
              weightedScore: weighted,
              rawScore: item.score,
              rawLabel: item.categoryName || item.displayName || label,
            };
          }
          break;
        }
      }
    }

    if (bestMatch && bestMatch.rawScore >= 0.05) {
      const confidence: 'high' | 'medium' | 'low' =
        bestMatch.rawScore >= 0.3
          ? 'high'
          : bestMatch.rawScore >= 0.12
          ? 'medium'
          : 'low';

      return {
        category: bestMatch.category,
        garmentType: bestMatch.garmentType,
        name: buildGarmentName(dominantColor, bestMatch.garmentType),
        confidence,
        score: bestMatch.rawScore,
        rawLabel: bestMatch.rawLabel,
      };
    }
  } catch {
    // Graceful fallback below if classifier model download fails offline
  }

  const fallback = inferFallbackFromGeometry(canvas, dominantColor, zone);
  return {
    category: fallback.category,
    garmentType: fallback.garmentType,
    name: buildGarmentName(dominantColor, fallback.garmentType),
    confidence: 'low',
    score: 0,
  };
}

/**
 * Fast single-photo classification for direct gallery uploads (no background editor).
 */
export async function classifyQuickPhoto(
  source: File | Blob | string
): Promise<ClassificationMatch & { dominantColor: DetectedColor }> {
  const { canvas } = await normalizeToCanvas(source, 480);

  // Sample central 50% of image for quick dominant colour estimate
  const w = canvas.width;
  const h = canvas.height;
  const data = canvas.getContext('2d')!.getImageData(0, 0, w, h).data;
  const x0 = Math.round(w * 0.25);
  const x1 = Math.round(w * 0.75);
  const y0 = Math.round(h * 0.25);
  const y1 = Math.round(h * 0.75);
  let r = 0, g = 0, b = 0, n = 0;
  for (let y = y0; y < y1; y += 3) {
    for (let x = x0; x < x1; x += 3) {
      const o = (y * w + x) * 4;
      r += data[o];
      g += data[o + 1];
      b += data[o + 2];
      n++;
    }
  }
  const dominantColor =
    n > 0 ? matchNearestPaletteColor(r / n, g / n, b / n) : GARMENT_COLOR_PALETTE[2];

  const classified = await classifyGarmentCanvas(canvas, dominantColor, 'single');
  return { ...classified, dominantColor };
}

/**
 * Extracts a specific vertical region of the isolated clothing mask from a person photo.
 */
function buildMaskedZoneCanvas(
  sourceCanvas: HTMLCanvasElement,
  clothesAlpha: Uint8ClampedArray,
  bodyAlpha: Uint8ClampedArray,
  yStart: number,
  yEnd: number,
  xStart = 0,
  xEnd = sourceCanvas.width
): { canvas: HTMLCanvasElement; opaquePixels: number } {
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const sy = Math.max(0, Math.min(h - 1, Math.round(yStart)));
  const ey = Math.max(sy + 1, Math.min(h, Math.round(yEnd)));
  const sx = Math.max(0, Math.min(w - 1, Math.round(xStart)));
  const ex = Math.max(sx + 1, Math.min(w, Math.round(xEnd)));

  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d')!;
  ctx.drawImage(sourceCanvas, 0, 0);
  const img = ctx.getImageData(0, 0, w, h);
  const px = img.data;
  let opaquePixels = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const o = i * 4;
      if (y < sy || y >= ey || x < sx || x >= ex) {
        px[o + 3] = 0;
        continue;
      }
      const cA = clothesAlpha[i];
      const bA = bodyAlpha[i];
      if (bA > 82 && bA >= cA) {
        px[o + 3] = 0;
        continue;
      }
      if (cA < 42) {
        px[o + 3] = 0;
      } else {
        const clothWeight = Math.min(1, (cA - 42) / 90);
        const bodySuppression = Math.max(0, 1 - bA / 110);
        const finalA = Math.round(255 * clothWeight * bodySuppression);
        px[o + 3] = finalA;
        if (finalA > 90) opaquePixels++;
      }
    }
  }

  ctx.putImageData(img, 0, 0);
  return { canvas: out, opaquePixels };
}

function cropCanvasBox(
  source: HTMLCanvasElement,
  x: number,
  y: number,
  cw: number,
  ch: number
): HTMLCanvasElement {
  const sx = Math.max(0, Math.min(source.width - 2, Math.round(x)));
  const sy = Math.max(0, Math.min(source.height - 2, Math.round(y)));
  const sw = Math.max(2, Math.min(source.width - sx, Math.round(cw)));
  const sh = Math.max(2, Math.min(source.height - sy, Math.round(ch)));
  const out = document.createElement('canvas');
  out.width = sw;
  out.height = sh;
  out.getContext('2d')!.drawImage(source, sx, sy, sw, sh, 0, 0, sw, sh);
  return out;
}

/**
 * Main Smart Clothing Detector:
 * - Detects ALL visible clothes in a person/outfit photo (Upper Wear, Bottoms, Footwear, Sunglasses/Accessories)
 *   using MediaPipe PoseLandmarker + Multiclass Clothes Segmenter + EfficientNet-Lite2 Classifier.
 * - Or isolates & classifies a single garment/shoe/accessory photo cleanly.
 */
export async function detectClothesFromPhoto(
  source: File | Blob | string,
  onProgress?: (p: ExtractionProgress) => void
): Promise<OutfitDetectionResult> {
  onProgress?.({
    stage: 'preparing',
    percent: 8,
    label: 'Preparing photograph…',
  });

  const { canvas: sourceCanvas, dataUrl: originalDataUrl, blob } = await normalizeToCanvas(
    source,
    960
  );
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;

  // Step 1: Person & Clothes Multiclass Segmentation
  onProgress?.({
    stage: 'segmenting_person',
    percent: 24,
    label: 'Scanning photograph for clothes…',
  });
  const personAnalysis = await analyzePersonAndClothes(sourceCanvas);

  // If a person wearing clothes is detected, run 33-point PoseLandmarker to split outfit into separate pieces
  if (personAnalysis && personAnalysis.personDetected && personAnalysis.clothesFound) {
    onProgress?.({
      stage: 'loading_models',
      percent: 42,
      label: 'Detecting outfit regions (tops, bottoms, shoes)…',
    });

    let landmarks: Array<{ x: number; y: number; visibility?: number }> | null = null;
    try {
      const landmarker = await getPoseLandmarker();
      const poseRes = landmarker.detect(sourceCanvas);
      if (poseRes.landmarks && poseRes.landmarks.length > 0) {
        landmarks = poseRes.landmarks[0];
      }
    } catch {
      landmarks = null;
    }

    const clothesAlpha = upsampleMaskToAlpha(
      personAnalysis.clothesMask,
      personAnalysis.maskWidth,
      personAnalysis.maskHeight,
      w,
      h,
      2
    );
    const bodyAlpha = upsampleMaskToAlpha(
      personAnalysis.bodyMask,
      personAnalysis.maskWidth,
      personAnalysis.maskHeight,
      w,
      h,
      3
    );

    // Measure full vertical span of clothes mask
    let maskMinY = h;
    let maskMaxY = 0;
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        if (clothesAlpha[y * w + x] > 80) {
          if (y < maskMinY) maskMinY = y;
          if (y > maskMaxY) maskMaxY = y;
        }
      }
    }

    const detectedPieces: DetectedClothingPiece[] = [];
    const minRegionPixels = Math.max(900, Math.round(w * h * 0.012));

    if (landmarks && landmarks.length >= 29) {
      const vis = (idx: number) => (landmarks![idx]?.visibility ?? 0.8) > 0.35;
      const lmY = (idx: number) => landmarks![idx].y * h;
      const lmX = (idx: number) => landmarks![idx].x * w;

      const hasShoulders = vis(11) || vis(12);
      const hasHips = vis(23) || vis(24);
      const hasKnees = (vis(25) && landmarks[25].y < 0.96) || (vis(26) && landmarks[26].y < 0.96);
      const hasAnkles =
        (vis(27) && landmarks[27].y < 0.96) || (vis(28) && landmarks[28].y < 0.96);

      const shoulderY = hasShoulders
        ? Math.min(vis(11) ? lmY(11) : h, vis(12) ? lmY(12) : h)
        : maskMinY;
      const hipY = hasHips
        ? ( (vis(23) ? lmY(23) : lmY(24)) + (vis(24) ? lmY(24) : lmY(23)) ) / 2
        : h * 0.62;

      const torsoHeight = Math.max(h * 0.14, hipY - shoulderY);
      const lowerBodyVisible = hasHips && hipY < h * 0.78 && (hasKnees || maskMaxY > hipY + torsoHeight * 0.45);

      onProgress?.({
        stage: 'removing_background',
        percent: 62,
        label: 'Isolating & identifying each detected garment…',
      });

      // 1. UPPER WEAR (Top / Outerwear)
      const upperTop = Math.max(0, shoulderY - torsoHeight * 0.24);
      const upperBottom = lowerBodyVisible ? Math.min(h, hipY + torsoHeight * 0.1) : h;
      const upperZone = buildMaskedZoneCanvas(
        sourceCanvas,
        clothesAlpha,
        bodyAlpha,
        upperTop,
        upperBottom
      );

      if (upperZone.opaquePixels >= minRegionPixels) {
        try {
          const { centeredDataUrl, dominantColor } = centerCropAndInspect(upperZone.canvas);
          const cls = await classifyGarmentCanvas(upperZone.canvas, dominantColor, 'upper');
          detectedPieces.push({
            id: `det-upper-${Date.now()}`,
            name: cls.name,
            category: cls.category,
            garmentType: cls.garmentType,
            processedDataUrl: centeredDataUrl,
            dominantColor,
            confidence: cls.confidence,
            score: cls.score,
            rawLabel: cls.rawLabel,
            zone: 'upper',
          });
        } catch {
          // Skip if crop fails
        }
      }

      // 2. LOWER WEAR (Bottoms — only if clearly visible below waist!)
      if (lowerBodyVisible) {
        const lowerTop = Math.max(0, hipY - torsoHeight * 0.08);
        const ankleY = hasAnkles
          ? Math.max(vis(27) ? lmY(27) : 0, vis(28) ? lmY(28) : 0)
          : maskMaxY;
        const lowerBottom = Math.min(h, Math.max(ankleY + h * 0.03, maskMaxY));
        const lowerZone = buildMaskedZoneCanvas(
          sourceCanvas,
          clothesAlpha,
          bodyAlpha,
          lowerTop,
          lowerBottom
        );

        if (lowerZone.opaquePixels >= minRegionPixels * 0.85) {
          try {
            const { centeredDataUrl, dominantColor } = centerCropAndInspect(lowerZone.canvas);
            const cls = await classifyGarmentCanvas(lowerZone.canvas, dominantColor, 'lower');
            detectedPieces.push({
              id: `det-lower-${Date.now()}`,
              name: cls.name,
              category: 'Bottoms',
              garmentType: cls.garmentType,
              processedDataUrl: centeredDataUrl,
              dominantColor,
              confidence: cls.confidence,
              score: cls.score,
              rawLabel: cls.rawLabel,
              zone: 'lower',
            });
          } catch {
            // Skip if crop fails
          }
        }
      }

      // 3. FOOTWEAR (Shoes — only if ankles & feet are genuinely inside the frame!)
      if (hasAnkles) {
        const footIndices = [27, 28, 29, 30, 31, 32].filter(
          (idx) => landmarks![idx] && (landmarks![idx].visibility ?? 0) > 0.35
        );
        if (footIndices.length >= 2) {
          const xs = footIndices.map((idx) => lmX(idx));
          const ys = footIndices.map((idx) => lmY(idx));
          const minFx = Math.min(...xs);
          const maxFx = Math.max(...xs);
          const minFy = Math.min(...ys);
          const maxFy = Math.max(...ys);

          if (minFy < h * 0.94 && maxFy < h * 0.995) {
            const padX = Math.max(w * 0.08, (maxFx - minFx) * 0.32);
            const padY = Math.max(h * 0.04, (maxFy - minFy) * 0.45);
            const footCrop = cropCanvasBox(
              sourceCanvas,
              minFx - padX,
              minFy - padY * 0.5,
              maxFx - minFx + padX * 2,
              maxFy - minFy + padY * 1.8
            );

            try {
              const mattedFoot = await extractFlatLayFallback(footCrop);
              const { centeredDataUrl, dominantColor } = centerCropAndInspect(mattedFoot);
              const cls = await classifyGarmentCanvas(mattedFoot, dominantColor, 'footwear');
              if (cls.score >= 0.05 || footIndices.length >= 4) {
                detectedPieces.push({
                  id: `det-shoes-${Date.now()}`,
                  name: cls.name,
                  category: 'Shoes',
                  garmentType: cls.garmentType,
                  processedDataUrl: centeredDataUrl,
                  dominantColor,
                  confidence: cls.confidence,
                  score: cls.score,
                  rawLabel: cls.rawLabel,
                  zone: 'footwear',
                });
              }
            } catch {
              // Foot crop could not be cleanly isolated; omit honestly
            }
          }
        }
      }

      // 4. VISIBLE EYEWEAR / HEADWEAR (only if classifier genuinely detects sunglasses or hat!)
      if (vis(0) && (vis(2) || vis(5))) {
        const headX = lmX(0);
        const headY = lmY(0);
        const eyeSpan =
          vis(7) && vis(8) ? Math.abs(lmX(7) - lmX(8)) : Math.max(w * 0.14, torsoHeight * 0.42);
        const faceCrop = cropCanvasBox(
          sourceCanvas,
          headX - eyeSpan * 0.9,
          headY - eyeSpan * 0.85,
          eyeSpan * 1.8,
          eyeSpan * 1.4
        );
        try {
          const quickFaceCls = await classifyGarmentCanvas(
            faceCrop,
            GARMENT_COLOR_PALETTE[7],
            'accessory'
          );
          if (
            quickFaceCls.score >= 0.16 &&
            (quickFaceCls.garmentType === 'Sunglasses' || quickFaceCls.garmentType === 'Cap / Hat')
          ) {
            const accColor =
              quickFaceCls.garmentType === 'Sunglasses'
                ? GARMENT_COLOR_PALETTE[7]
                : GARMENT_COLOR_PALETTE[2];
            const { centeredDataUrl } = centerCropAndInspect(faceCrop);
            detectedPieces.push({
              id: `det-acc-${Date.now()}`,
              name: buildGarmentName(accColor, quickFaceCls.garmentType),
              category: 'Accessories',
              garmentType: quickFaceCls.garmentType,
              processedDataUrl: centeredDataUrl,
              dominantColor: accColor,
              confidence: quickFaceCls.confidence,
              score: quickFaceCls.score,
              rawLabel: quickFaceCls.rawLabel,
              zone: 'accessory',
            });
          }
        } catch {
          // Ignore accessory check failure
        }
      }
    }

    // If multi-piece detection found 2+ distinct pieces, return all of them!
    if (detectedPieces.length >= 2) {
      onProgress?.({
        stage: 'complete',
        percent: 100,
        label: `Detected ${detectedPieces.length} clothing pieces`,
      });
      return {
        pieces: detectedPieces,
        originalDataUrl,
        personDetected: true,
        partialOcclusionLikely: personAnalysis.partialOcclusionLikely,
        summary: `Detected ${detectedPieces.length} pieces: ${detectedPieces
          .map((p) => p.name)
          .join(' · ')}`,
        notice:
          'Detected individual pieces from your outfit photo using on-device pose & garment segmentation. Review, rename, or uncheck any piece before saving.',
      };
    }
  }

  // Single Garment / Flat-Lay / Half-Body Portrait Path:
  // Use full-resolution extractGarmentFromPhoto + real EfficientNet-Lite2 classification
  const extracted = await extractGarmentFromPhoto(blob, (p) => {
    onProgress?.({
      ...p,
      percent: Math.min(88, Math.max(30, p.percent)),
    });
  });

  onProgress?.({
    stage: 'cropping',
    percent: 93,
    label: 'Identifying garment category & style…',
  });

  const cutoutImg = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to inspect extracted garment.'));
    img.src = extracted.processedDataUrl;
  });
  const cutoutCanvas = document.createElement('canvas');
  cutoutCanvas.width = cutoutImg.naturalWidth;
  cutoutCanvas.height = cutoutImg.naturalHeight;
  cutoutCanvas.getContext('2d')!.drawImage(cutoutImg, 0, 0);

  const cls = await classifyGarmentCanvas(
    cutoutCanvas,
    extracted.dominantColor,
    extracted.personDetected ? 'upper' : 'single'
  );

  onProgress?.({
    stage: 'complete',
    percent: 100,
    label: `Detected ${cls.name}`,
  });

  return {
    pieces: [
      {
        id: `det-single-${Date.now()}`,
        name: cls.name,
        category: cls.category,
        garmentType: cls.garmentType,
        processedDataUrl: extracted.processedDataUrl,
        dominantColor: extracted.dominantColor,
        confidence: cls.confidence,
        score: cls.score,
        rawLabel: cls.rawLabel,
        zone: extracted.personDetected ? 'upper' : 'single',
      },
    ],
    originalDataUrl: extracted.originalDataUrl,
    personDetected: extracted.personDetected,
    partialOcclusionLikely: extracted.partialOcclusionLikely,
    summary: `Detected ${cls.name} (${cls.category})`,
    notice: extracted.notice,
  };
}

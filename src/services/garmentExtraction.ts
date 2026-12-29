/**
 * Modular AI Garment Extraction & Segmentation Service for VESTRA.
 *
 * Uses REAL on-device neural networks (no simulated/fake delays):
 * 1. MediaPipe Multiclass Image Segmenter (`selfie_multiclass_256x256.tflite`)
 *    - Class 0: Background
 *    - Class 1: Hair
 *    - Class 2: Body-skin (arms, hands, neck, legs)
 *    - Class 3: Face-skin
 *    - Class 4: Clothes
 *    - Class 5: Accessories / Others
 *    Detects whether a person is present in the photograph and isolates ONLY visible
 *    clothing pixels while excluding face, hair, and skin.
 * 2. `@imgly/background-removal` (ONNX IS-Net salient object matting)
 *    Generates crisp, high-resolution foreground alpha boundaries for both flat-lay/hanging
 *    garments and person-worn silhouettes.
 * 3. Optional External API Adapter (`VITE_GARMENT_EXTRACTION_API_URL`)
 *    Clean connection contract for routing extraction to a custom cloud garment-parsing backend.
 */

export type ExtractionStage =
  | 'preparing'
  | 'loading_models'
  | 'segmenting_person'
  | 'removing_background'
  | 'cropping'
  | 'complete';

export interface ExtractionProgress {
  stage: ExtractionStage;
  percent: number;
  label: string;
}

export interface DetectedColor {
  name: string;
  hex: string;
}

export interface ExtractionResult {
  /** Centered, cropped transparent PNG data URL of the isolated garment */
  processedDataUrl: string;
  /** Preserved normalized original photo data URL */
  originalDataUrl: string;
  /** Whether a human subject was detected in the source photo */
  personDetected: boolean;
  /** Whether body parts (hands/arms/hair) overlapped or bordered the garment region */
  partialOcclusionLikely: boolean;
  /** Which real engine produced this mask */
  engine: 'external-api' | 'mediapipe+onnx' | 'onnx-flatlay';
  /** Auto-detected dominant garment colour mapped to VESTRA palette */
  dominantColor: DetectedColor;
  /** Non-fatal honest guidance note for the user */
  notice?: string;
}

export const GARMENT_COLOR_PALETTE: DetectedColor[] = [
  { name: 'Optic White', hex: '#FAF9F6' },
  { name: 'Warm Ivory', hex: '#EFECE4' },
  { name: 'Oatmeal Beige', hex: '#D8CEBE' },
  { name: 'Sand', hex: '#CBBFA9' },
  { name: 'Muted Taupe', hex: '#B4A99A' },
  { name: 'Warm Grey', hex: '#8F8E8B' },
  { name: 'Charcoal', hex: '#3E3E3C' },
  { name: 'Matte Black', hex: '#171717' },
  { name: 'Espresso Brown', hex: '#4E392E' },
  { name: 'Navy / Indigo', hex: '#283344' },
  { name: 'Sky Blue', hex: '#8BAAD4' },
  { name: 'Olive', hex: '#636853' },
  { name: 'Burgundy', hex: '#6E2B34' },
  { name: 'Dusty Rose', hex: '#C98F96' },
];

const MEDIAPIPE_WASM_ROOT = `${import.meta.env.BASE_URL}mediapipe/wasm`;
const MEDIAPIPE_MULTICLASS_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite';

// Cached singleton for MediaPipe ImageSegmenter so subsequent extractions are fast
let segmenterPromise: Promise<import('@mediapipe/tasks-vision').ImageSegmenter> | null = null;

async function getPersonClothesSegmenter(): Promise<
  import('@mediapipe/tasks-vision').ImageSegmenter
> {
  if (!segmenterPromise) {
    segmenterPromise = (async () => {
      const { FilesetResolver, ImageSegmenter } = await import('@mediapipe/tasks-vision');
      const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_ROOT);
      return ImageSegmenter.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: MEDIAPIPE_MULTICLASS_MODEL_URL,
          delegate: 'CPU',
        },
        runningMode: 'IMAGE',
        outputCategoryMask: true,
        outputConfidenceMasks: true,
      });
    })().catch((err) => {
      segmenterPromise = null;
      throw err;
    });
  }
  return segmenterPromise;
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image data.'));
    img.src = src;
  });
}

function fileToDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Could not read uploaded image file.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Normalizes any uploaded/captured image into a clean working canvas (<= 1100px)
 * while preserving original colour, orientation, and proportions.
 */
async function normalizeToCanvas(
  source: File | Blob | string,
  maxDim = 1100
): Promise<{ canvas: HTMLCanvasElement; dataUrl: string; blob: Blob }> {
  const rawUrl = typeof source === 'string' ? source : await fileToDataUrl(source);
  const img = await loadHtmlImage(rawUrl);

  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');
  ctx.drawImage(img, 0, 0, width, height);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to encode working image.'))),
      'image/jpeg',
      0.92
    )
  );

  return { canvas, dataUrl, blob };
}

/**
 * Optional external cloud garment-segmentation API integration.
 * Activated when VITE_GARMENT_EXTRACTION_API_URL is configured in .env.
 */
async function extractViaExternalApi(
  blob: Blob,
  originalDataUrl: string,
  onProgress?: (p: ExtractionProgress) => void
): Promise<ExtractionResult> {
  const endpoint = import.meta.env.VITE_GARMENT_EXTRACTION_API_URL as string;
  const apiKey = import.meta.env.VITE_GARMENT_EXTRACTION_API_KEY as string | undefined;

  onProgress?.({
    stage: 'removing_background',
    percent: 45,
    label: 'Sending photograph to garment extraction API…',
  });

  const form = new FormData();
  form.append('image', blob, 'garment.jpg');
  form.append('mode', 'garment_only');
  form.append('output_format', 'png');

  const headers: Record<string, string> = {};
  if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: form,
  });

  if (!response.ok) {
    throw new Error(`Garment extraction API returned HTTP ${response.status}.`);
  }

  const contentType = response.headers.get('content-type') || '';
  let pngDataUrl: string;
  let personDetected = false;
  let partialOcclusionLikely = false;

  if (contentType.includes('application/json')) {
    const json = (await response.json()) as {
      imageDataUrl?: string;
      personDetected?: boolean;
      partialOcclusionLikely?: boolean;
    };
    if (!json.imageDataUrl) {
      throw new Error('Extraction API response did not include an extracted image.');
    }
    pngDataUrl = json.imageDataUrl;
    personDetected = Boolean(json.personDetected);
    partialOcclusionLikely = Boolean(json.partialOcclusionLikely);
  } else {
    const outBlob = await response.blob();
    pngDataUrl = await fileToDataUrl(outBlob);
  }

  onProgress?.({
    stage: 'cropping',
    percent: 85,
    label: 'Centering and framing extracted garment…',
  });

  const img = await loadHtmlImage(pngDataUrl);
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0);

  const { centeredDataUrl, dominantColor } = centerCropAndInspect(canvas);

  onProgress?.({ stage: 'complete', percent: 100, label: 'Garment extracted' });

  return {
    processedDataUrl: centeredDataUrl,
    originalDataUrl,
    personDetected,
    partialOcclusionLikely,
    engine: 'external-api',
    dominantColor,
  };
}

interface PersonSegmentationAnalysis {
  personDetected: boolean;
  clothesFound: boolean;
  partialOcclusionLikely: boolean;
  maskWidth: number;
  maskHeight: number;
  /** 0..255 mask of Class 4 (clothes) confidence */
  clothesMask: Uint8Array;
  /** 0..255 mask of Class 1 (hair) + Class 2 (body-skin) + Class 3 (face-skin) */
  bodyMask: Uint8Array;
}

/**
 * Runs Google MediaPipe's real multiclass selfie segmenter to detect whether a person
 * is wearing clothing and compute separate Clothes vs Hair/Face/Body-Skin masks.
 */
async function analyzePersonAndClothes(
  sourceCanvas: HTMLCanvasElement
): Promise<PersonSegmentationAnalysis | null> {
  try {
    const segmenter = await getPersonClothesSegmenter();
    const result = segmenter.segment(sourceCanvas);

    const catMask = result.categoryMask;
    const confMasks = result.confidenceMasks;
    if (!catMask) {
      result.close();
      return null;
    }

    const mw = catMask.width;
    const mh = catMask.height;
    const total = mw * mh;
    const categories = catMask.getAsUint8Array();

    let hairCount = 0;
    let bodySkinCount = 0;
    let faceSkinCount = 0;
    let clothesCount = 0;

    // Bounding box of clothes pixels to check if hands/arms overlap the garment region
    let cMinX = mw;
    let cMaxX = 0;
    let cMinY = mh;
    let cMaxY = 0;

    for (let y = 0; y < mh; y++) {
      for (let x = 0; x < mw; x++) {
        const cls = categories[y * mw + x];
        if (cls === 1) hairCount++;
        else if (cls === 2) bodySkinCount++;
        else if (cls === 3) faceSkinCount++;
        else if (cls === 4) {
          clothesCount++;
          if (x < cMinX) cMinX = x;
          if (x > cMaxX) cMaxX = x;
          if (y < cMinY) cMinY = y;
          if (y > cMaxY) cMaxY = y;
        }
      }
    }

    const personRatio = (hairCount + bodySkinCount + faceSkinCount) / total;
    const faceOrHairRatio = (hairCount + faceSkinCount) / total;
    const clothesRatio = clothesCount / total;

    // Require clear human features (face/hair/skin) AND clothes to activate person-garment isolation
    const personDetected =
      (faceOrHairRatio > 0.012 || personRatio > 0.03) && clothesRatio > 0.015;
    const clothesFound = clothesRatio > 0.015;

    // Detect if body skin (arms/hands) sits inside the garment's bounding rectangle
    let skinInsideClothesBox = 0;
    if (personDetected && cMaxX > cMinX && cMaxY > cMinY) {
      for (let y = cMinY; y <= cMaxY; y++) {
        for (let x = cMinX; x <= cMaxX; x++) {
          const cls = categories[y * mw + x];
          if (cls === 2) skinInsideClothesBox++;
        }
      }
    }
    const partialOcclusionLikely =
      personDetected && clothesCount > 0 && skinInsideClothesBox / clothesCount > 0.06;

    const clothesMask = new Uint8Array(total);
    const bodyMask = new Uint8Array(total);

    if (confMasks && confMasks.length >= 5) {
      const hairConf = confMasks[1].getAsFloat32Array();
      const bodyConf = confMasks[2].getAsFloat32Array();
      const faceConf = confMasks[3].getAsFloat32Array();
      const clothesConf = confMasks[4].getAsFloat32Array();

      for (let i = 0; i < total; i++) {
        const cVal = clothesConf[i];
        const bVal = Math.min(1, hairConf[i] + bodyConf[i] + faceConf[i]);
        // Keep clothes confidence strictly where it outweighs body/face/hair
        clothesMask[i] = cVal > bVal ? Math.round(cVal * 255) : 0;
        bodyMask[i] = Math.round(bVal * 255);
      }
    } else {
      for (let i = 0; i < total; i++) {
        const cls = categories[i];
        clothesMask[i] = cls === 4 ? 255 : 0;
        bodyMask[i] = cls === 1 || cls === 2 || cls === 3 ? 255 : 0;
      }
    }

    result.close();

    return {
      personDetected,
      clothesFound,
      partialOcclusionLikely,
      maskWidth: mw,
      maskHeight: mh,
      clothesMask,
      bodyMask,
    };
  } catch {
    // Graceful fallback if offline or model blocked — caller still runs ONNX background removal
    return null;
  }
}

/**
 * Upsamples a low-res neural mask cleanly onto target dimensions using Canvas bilinear smoothing.
 */
function upsampleMaskToAlpha(
  mask: Uint8Array,
  mw: number,
  mh: number,
  targetW: number,
  targetH: number,
  blurPx = 2
): Uint8ClampedArray {
  const small = document.createElement('canvas');
  small.width = mw;
  small.height = mh;
  const sCtx = small.getContext('2d')!;
  const sImg = sCtx.createImageData(mw, mh);
  for (let i = 0; i < mw * mh; i++) {
    const v = mask[i];
    const o = i * 4;
    sImg.data[o] = v;
    sImg.data[o + 1] = v;
    sImg.data[o + 2] = v;
    sImg.data[o + 3] = 255;
  }
  sCtx.putImageData(sImg, 0, 0);

  const big = document.createElement('canvas');
  big.width = targetW;
  big.height = targetH;
  const bCtx = big.getContext('2d')!;
  bCtx.imageSmoothingEnabled = true;
  bCtx.imageSmoothingQuality = 'high';
  if (blurPx > 0) {
    bCtx.filter = `blur(${blurPx}px)`;
  }
  bCtx.drawImage(small, 0, 0, targetW, targetH);

  const outData = bCtx.getImageData(0, 0, targetW, targetH).data;
  const alpha = new Uint8ClampedArray(targetW * targetH);
  for (let i = 0; i < targetW * targetH; i++) {
    alpha[i] = outData[i * 4];
  }
  return alpha;
}

/**
 * Maps an RGB garment color to the closest curated VESTRA colour swatch.
 */
function matchNearestPaletteColor(r: number, g: number, b: number): DetectedColor {
  let best = GARMENT_COLOR_PALETTE[2];
  let bestDist = Infinity;
  for (const swatch of GARMENT_COLOR_PALETTE) {
    const hex = swatch.hex.replace('#', '');
    const sr = parseInt(hex.slice(0, 2), 16);
    const sg = parseInt(hex.slice(2, 4), 16);
    const sb = parseInt(hex.slice(4, 6), 16);
    const dr = r - sr;
    const dg = g - sg;
    const db = b - sb;
    const d = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11;
    if (d < bestDist) {
      bestDist = d;
      best = swatch;
    }
  }
  return best;
}

/**
 * Tightly crops around opaque garment pixels, centers onto a clean 1000x1000
 * transparent PNG canvas with catalog margins, and detects dominant colour.
 */
function centerCropAndInspect(canvas: HTMLCanvasElement): {
  centeredDataUrl: string;
  dominantColor: DetectedColor;
} {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d')!;
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  let opaqueCount = 0;

  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let colorSamples = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const a = data[idx + 3];
      if (a > 28) {
        opaqueCount++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;

        if (a > 200) {
          rSum += data[idx];
          gSum += data[idx + 1];
          bSum += data[idx + 2];
          colorSamples++;
        }
      }
    }
  }

  if (opaqueCount < Math.max(180, w * h * 0.004) || maxX <= minX || maxY <= minY) {
    throw new Error(
      'No clear clothing item could be isolated from this photograph. Try photographing the garment flat or hanging on a plain background.'
    );
  }

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;

  const outSize = 1000;
  const usable = outSize * 0.8; // 10% catalog breathing margin on every side
  const scale = Math.min(usable / cropW, usable / cropH);
  const drawW = Math.round(cropW * scale);
  const drawH = Math.round(cropH * scale);
  const drawX = Math.round((outSize - drawW) / 2);
  const drawY = Math.round((outSize - drawH) / 2);

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outSize;
  outCanvas.height = outSize;
  const outCtx = outCanvas.getContext('2d')!;
  outCtx.imageSmoothingEnabled = true;
  outCtx.imageSmoothingQuality = 'high';
  outCtx.drawImage(canvas, minX, minY, cropW, cropH, drawX, drawY, drawW, drawH);

  const dominantColor =
    colorSamples > 0
      ? matchNearestPaletteColor(
          rSum / colorSamples,
          gSum / colorSamples,
          bSum / colorSamples
        )
      : GARMENT_COLOR_PALETTE[2];

  return {
    centeredDataUrl: outCanvas.toDataURL('image/png'),
    dominantColor,
  };
}

/**
 * Main AI Garment Extraction entry point.
 * Runs real neural segmentation to produce a centered transparent PNG garment asset.
 */
export async function extractGarmentFromPhoto(
  source: File | Blob | string,
  onProgress?: (p: ExtractionProgress) => void
): Promise<ExtractionResult> {
  onProgress?.({
    stage: 'preparing',
    percent: 8,
    label: 'Preparing photograph…',
  });

  const { canvas: sourceCanvas, dataUrl: originalDataUrl, blob } = await normalizeToCanvas(
    source,
    1100
  );

  // Route to external garment-segmentation API if configured
  if (import.meta.env.VITE_GARMENT_EXTRACTION_API_URL) {
    return extractViaExternalApi(blob, originalDataUrl, onProgress);
  }

  // Step 1: Person & Clothes Multiclass Segmentation (MediaPipe)
  onProgress?.({
    stage: 'segmenting_person',
    percent: 22,
    label: 'Detecting clothing & checking for person…',
  });
  const personAnalysis = await analyzePersonAndClothes(sourceCanvas);

  // Step 2: High-resolution Foreground Matting (ONNX via @imgly/background-removal)
  onProgress?.({
    stage: 'removing_background',
    percent: 38,
    label: personAnalysis?.personDetected
      ? 'Separating garment from person & background…'
      : 'Isolating garment boundaries & removing background…',
  });

  const { removeBackground } = await import('@imgly/background-removal');
  const mattedBlob = await removeBackground(blob, {
    model: 'isnet_quint8',
    output: {
      format: 'image/png',
      quality: 0.92,
    },
    progress: (key: string, current: number, total: number) => {
      if (total > 0) {
        const ratio = Math.min(1, current / total);
        const mapped = Math.round(38 + ratio * 44);
        const isDownload = key.includes('fetch') || key.includes('model');
        onProgress?.({
          stage: isDownload ? 'loading_models' : 'removing_background',
          percent: mapped,
          label: isDownload
            ? 'Loading on-device AI segmentation model…'
            : personAnalysis?.personDetected
            ? 'Isolating visible garment boundaries…'
            : 'Removing surrounding background…',
        });
      }
    },
  });

  const mattedUrl = await fileToDataUrl(mattedBlob);
  const mattedImg = await loadHtmlImage(mattedUrl);

  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const compositeCanvas = document.createElement('canvas');
  compositeCanvas.width = w;
  compositeCanvas.height = h;
  const compCtx = compositeCanvas.getContext('2d')!;
  compCtx.drawImage(mattedImg, 0, 0, w, h);

  let engine: ExtractionResult['engine'] = 'onnx-flatlay';
  let notice: string | undefined;

  // Step 3: If a person is wearing the garment, subtract hair/face/skin using MediaPipe's real clothes class
  if (personAnalysis && personAnalysis.personDetected && personAnalysis.clothesFound) {
    engine = 'mediapipe+onnx';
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

    const compData = compCtx.getImageData(0, 0, w, h);
    const px = compData.data;

    for (let i = 0; i < w * h; i++) {
      const o = i * 4;
      const onnxA = px[o + 3];
      const clothA = clothesAlpha[i];
      const bodyA = bodyAlpha[i];

      // Remove any face, hair, neck, arm, or hand pixels cleanly
      if (bodyA > 85 && bodyA >= clothA) {
        px[o + 3] = 0;
        continue;
      }

      // Combine high-res ONNX boundary with MediaPipe's clothes region
      if (clothA < 35) {
        px[o + 3] = 0;
      } else {
        const clothWeight = Math.min(1, (clothA - 35) / 95);
        const bodySuppression = Math.max(0, 1 - bodyA / 110);
        px[o + 3] = Math.round(onnxA * clothWeight * bodySuppression);
      }
    }

    compCtx.putImageData(compData, 0, 0);

    notice = personAnalysis.partialOcclusionLikely
      ? 'Person detected — visible clothing isolated and body parts removed. Parts hidden by arms or posture are not reconstructed; refine with Erase/Crop below or upload a flat-lay photo.'
      : 'Person detected — visible clothing isolated with face, hair, and skin removed. Review or refine edges below.';
  }

  onProgress?.({
    stage: 'cropping',
    percent: 90,
    label: 'Centering and cropping garment…',
  });

  const { centeredDataUrl, dominantColor } = centerCropAndInspect(compositeCanvas);

  onProgress?.({
    stage: 'complete',
    percent: 100,
    label: 'Garment ready for review',
  });

  return {
    processedDataUrl: centeredDataUrl,
    originalDataUrl,
    personDetected: Boolean(personAnalysis?.personDetected),
    partialOcclusionLikely: Boolean(personAnalysis?.partialOcclusionLikely),
    engine,
    dominantColor,
    notice,
  };
}

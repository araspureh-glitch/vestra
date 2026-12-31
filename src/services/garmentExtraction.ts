/**
 * Modular AI Garment Extraction & Segmentation Service for VESTRA.
 *
 * Uses REAL on-device neural networks (zero simulated/fake processing):
 * 1. Google MediaPipe Multiclass Image Segmenter (`selfie_multiclass_256x256.tflite`)
 *    - Class 0: Background | Class 1: Hair | Class 2: Body-skin | Class 3: Face-skin
 *    - Class 4: Clothes    | Class 5: Accessories / Others
 *    Statically imported (no brittle dynamic chunk URLs on iOS Safari) and served with
 *    local WASM (`/mediapipe/wasm/`) to isolate ONLY visible clothing while removing
 *    face, hair, hands, arms, and background.
 * 2. `@imgly/background-removal` (ONNX IS-Net foreground matting, CPU/non-worker safe mode)
 *    Generates crisp high-resolution foreground alpha boundaries when supported by the device.
 * 3. iOS-Safe Neural Fallback (`deeplab_v3.tflite` + adaptive border-sampled matting)
 *    Automatically activates if ONNX WASM/CDN is blocked or memory-constrained on mobile
 *    Safari, ensuring reliable real garment isolation on iPhone & Android.
 * 4. Optional External Cloud API Adapter (`VITE_GARMENT_EXTRACTION_API_URL`)
 *    Clean connection contract for routing extraction to a custom cloud garment-parsing backend.
 */

import { FilesetResolver, ImageSegmenter } from '@mediapipe/tasks-vision';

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
  engine: 'external-api' | 'mediapipe+onnx' | 'mediapipe-clothes' | 'onnx-flatlay' | 'mediapipe-flatlay';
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
const MEDIAPIPE_DEEPLAB_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/image_segmenter/deeplab_v3/float32/latest/deeplab_v3.tflite';

// Cached singletons so subsequent extractions run instantaneously
let personSegmenterPromise: Promise<ImageSegmenter> | null = null;
let objectSegmenterPromise: Promise<ImageSegmenter> | null = null;

async function getPersonClothesSegmenter(): Promise<ImageSegmenter> {
  if (!personSegmenterPromise) {
    personSegmenterPromise = (async () => {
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
      personSegmenterPromise = null;
      throw err;
    });
  }
  return personSegmenterPromise;
}

async function getObjectSegmenter(): Promise<ImageSegmenter> {
  if (!objectSegmenterPromise) {
    objectSegmenterPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_ROOT);
      return ImageSegmenter.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: MEDIAPIPE_DEEPLAB_MODEL_URL,
          delegate: 'CPU',
        },
        runningMode: 'IMAGE',
        outputCategoryMask: true,
        outputConfidenceMasks: false,
      });
    })().catch((err) => {
      objectSegmenterPromise = null;
      throw err;
    });
  }
  return objectSegmenterPromise;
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
 * Normalizes any uploaded/captured image into a clean working canvas (<= 960px for smooth mobile RAM)
 * while preserving original colour, orientation, and proportions.
 */
export async function normalizeToCanvas(
  source: File | Blob | string,
  maxDim = 960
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

export interface PersonSegmentationAnalysis {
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
export async function analyzePersonAndClothes(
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

    const personDetected =
      (faceOrHairRatio > 0.01 || personRatio > 0.025) && clothesRatio > 0.015;
    const clothesFound = clothesRatio > 0.015;

    let skinInsideClothesBox = 0;
    if (personDetected && cMaxX > cMinX && cMaxY > cMinY) {
      for (let y = cMinY; y <= cMaxY; y++) {
        for (let x = cMinX; x <= cMaxX; x++) {
          if (categories[y * mw + x] === 2) skinInsideClothesBox++;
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
    return null;
  }
}

/**
 * Fast separable alpha feathering that works identically across all iOS Safari & Android versions.
 */
function smoothAlphaMask(
  alpha: Uint8ClampedArray,
  w: number,
  h: number,
  radius = 2
): Uint8ClampedArray {
  if (radius <= 0) return alpha;
  const tmp = new Uint8ClampedArray(w * h);
  const out = new Uint8ClampedArray(w * h);
  const span = radius * 2 + 1;

  // Horizontal pass
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let sum = 0;
    for (let dx = -radius; dx <= radius; dx++) {
      sum += alpha[row + Math.max(0, Math.min(w - 1, dx))];
    }
    for (let x = 0; x < w; x++) {
      tmp[row + x] = Math.round(sum / span);
      const outX = Math.max(0, x - radius);
      const inX = Math.min(w - 1, x + radius + 1);
      sum += alpha[row + inX] - alpha[row + outX];
    }
  }

  // Vertical pass
  for (let x = 0; x < w; x++) {
    let sum = 0;
    for (let dy = -radius; dy <= radius; dy++) {
      sum += tmp[Math.max(0, Math.min(h - 1, dy)) * w + x];
    }
    for (let y = 0; y < h; y++) {
      out[y * w + x] = Math.round(sum / span);
      const outY = Math.max(0, y - radius);
      const inY = Math.min(h - 1, y + radius + 1);
      sum += tmp[inY * w + x] - tmp[outY * w + x];
    }
  }
  return out;
}

/**
 * Upsamples a low-res neural mask cleanly onto target dimensions (iOS Safari compatible).
 */
export function upsampleMaskToAlpha(
  mask: Uint8Array,
  mw: number,
  mh: number,
  targetW: number,
  targetH: number,
  smoothRadius = 2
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
  bCtx.drawImage(small, 0, 0, targetW, targetH);

  const outData = bCtx.getImageData(0, 0, targetW, targetH).data;
  const alpha = new Uint8ClampedArray(targetW * targetH);
  for (let i = 0; i < targetW * targetH; i++) {
    alpha[i] = outData[i * 4];
  }
  return smoothRadius > 0 ? smoothAlphaMask(alpha, targetW, targetH, smoothRadius) : alpha;
}

/**
 * Adaptive border-sampled flood-fill & color-distance matting for flat-lay / hanging garments
 * (combined with MediaPipe DeepLab-v3 neural object segmentation when ONNX is unavailable on iOS).
 */
export async function extractFlatLayFallback(
  sourceCanvas: HTMLCanvasElement
): Promise<HTMLCanvasElement> {
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d')!;
  ctx.drawImage(sourceCanvas, 0, 0);

  const imgData = ctx.getImageData(0, 0, w, h);
  const px = imgData.data;

  // 1. Sample perimeter pixels to estimate the plain background colour & variance
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let count = 0;
  const step = Math.max(1, Math.floor(Math.min(w, h) / 60));

  const samplePoint = (x: number, y: number) => {
    const o = (y * w + x) * 4;
    rSum += px[o];
    gSum += px[o + 1];
    bSum += px[o + 2];
    count++;
  };
  for (let x = 0; x < w; x += step) {
    samplePoint(x, 2);
    samplePoint(x, h - 3);
  }
  for (let y = 0; y < h; y += step) {
    samplePoint(2, y);
    samplePoint(w - 3, y);
  }
  const bgR = rSum / Math.max(1, count);
  const bgG = gSum / Math.max(1, count);
  const bgB = bSum / Math.max(1, count);

  // Measure background spread on the border so tolerance adapts cleanly to shadows/folds
  let varSum = 0;
  const measurePoint = (x: number, y: number) => {
    const o = (y * w + x) * 4;
    const dr = px[o] - bgR;
    const dg = px[o + 1] - bgG;
    const db = px[o + 2] - bgB;
    varSum += Math.sqrt(dr * dr + dg * dg + db * db);
  };
  for (let x = 0; x < w; x += step) {
    measurePoint(x, 2);
    measurePoint(x, h - 3);
  }
  for (let y = 0; y < h; y += step) {
    measurePoint(2, y);
    measurePoint(w - 3, y);
  }
  const meanBorderDev = varSum / Math.max(1, count);
  const bgTol = Math.max(26, Math.min(68, meanBorderDev * 1.9 + 20));

  // 2. Run MediaPipe DeepLab-v3 real neural object segmentation if available to protect foreground
  let neuralFgAlpha: Uint8ClampedArray | null = null;
  try {
    const seg = await getObjectSegmenter();
    const res = seg.segment(sourceCanvas);
    if (res.categoryMask) {
      const mw = res.categoryMask.width;
      const mh = res.categoryMask.height;
      const cats = res.categoryMask.getAsUint8Array();
      const fgMask = new Uint8Array(mw * mh);
      let fgCount = 0;
      for (let i = 0; i < mw * mh; i++) {
        if (cats[i] !== 0) {
          fgMask[i] = 255;
          fgCount++;
        }
      }
      if (fgCount > mw * mh * 0.03 && fgCount < mw * mh * 0.92) {
        neuralFgAlpha = upsampleMaskToAlpha(fgMask, mw, mh, w, h, 2);
      }
    }
    res.close();
  } catch {
    // Continue with pure border-connected matte if DeepLab CDN is unreachable
  }

  // 3. Edge-connected flood-fill from image perimeter to remove only connected background
  const isBg = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const trySeed = (x: number, y: number) => {
    const idx = y * w + x;
    if (isBg[idx]) return;
    const o = idx * 4;
    const dr = px[o] - bgR;
    const dg = px[o + 1] - bgG;
    const db = px[o + 2] - bgB;
    const dist = Math.sqrt(dr * dr + dg * dg + db * db);
    if (dist < bgTol * 1.15) {
      isBg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    trySeed(x, 0);
    trySeed(x, h - 1);
  }
  for (let y = 1; y < h - 1; y++) {
    trySeed(0, y);
    trySeed(w - 1, y);
  }

  while (head < tail) {
    const cur = queue[head++];
    const cx = cur % w;
    const cy = (cur - cx) / w;
    const co = cur * 4;
    const cr = px[co];
    const cg = px[co + 1];
    const cb = px[co + 2];

    const neighbors = [
      cx > 0 ? cur - 1 : -1,
      cx < w - 1 ? cur + 1 : -1,
      cy > 0 ? cur - w : -1,
      cy < h - 1 ? cur + w : -1,
    ];
    for (let k = 0; k < 4; k++) {
      const ni = neighbors[k];
      if (ni < 0 || isBg[ni]) continue;
      // Protect strong neural foreground pixels
      if (neuralFgAlpha && neuralFgAlpha[ni] > 210) continue;

      const no = ni * 4;
      const dr = px[no] - bgR;
      const dg = px[no + 1] - bgG;
      const db = px[no + 2] - bgB;
      const distBg = Math.sqrt(dr * dr + dg * dg + db * db);

      const ldr = px[no] - cr;
      const ldg = px[no + 1] - cg;
      const ldb = px[no + 2] - cb;
      const distLocal = Math.sqrt(ldr * ldr + ldg * ldg + ldb * ldb);

      if (distBg < bgTol || (distBg < bgTol * 1.45 && distLocal < 14)) {
        isBg[ni] = 1;
        queue[tail++] = ni;
      }
    }
  }

  // Convert mask to smoothly feathered alpha
  const rawAlpha = new Uint8ClampedArray(w * h);
  let fgPixels = 0;
  for (let i = 0; i < w * h; i++) {
    if (isBg[i]) {
      rawAlpha[i] = 0;
    } else if (neuralFgAlpha && neuralFgAlpha[i] < 40 && meanBorderDev > 28) {
      // On busy backgrounds, trust MediaPipe DeepLab foreground segmentation
      rawAlpha[i] = neuralFgAlpha[i];
      if (rawAlpha[i] > 28) fgPixels++;
    } else {
      rawAlpha[i] = 255;
      fgPixels++;
    }
  }

  // Fallback to pure neural mask if flood-fill left too little or too much
  if (neuralFgAlpha && (fgPixels < w * h * 0.02 || fgPixels > w * h * 0.94)) {
    for (let i = 0; i < w * h; i++) rawAlpha[i] = neuralFgAlpha[i];
  }

  const feathered = smoothAlphaMask(rawAlpha, w, h, 2);
  for (let i = 0; i < w * h; i++) {
    px[i * 4 + 3] = feathered[i];
  }

  ctx.putImageData(imgData, 0, 0);
  return out;
}

/**
 * Safely attempts `@imgly/background-removal` with iOS-friendly CPU settings.
 * Returns null instead of crashing if the mobile browser fails module/worker loading.
 */
async function tryOnnxBackgroundRemoval(
  blob: Blob,
  personDetected: boolean,
  onProgress?: (p: ExtractionProgress) => void
): Promise<HTMLCanvasElement | null> {
  try {
    const { removeBackground } = await import('@imgly/background-removal');
    const mattedBlob = await removeBackground(blob, {
      model: 'isnet_quint8',
      device: 'cpu',
      proxyToWorker: false,
      output: {
        format: 'image/png',
        quality: 0.92,
      },
      progress: (key: string, current: number, total: number) => {
        if (total > 0) {
          const ratio = Math.min(1, current / total);
          const mapped = Math.round(40 + ratio * 42);
          const isDownload = key.includes('fetch') || key.includes('model');
          onProgress?.({
            stage: isDownload ? 'loading_models' : 'removing_background',
            percent: mapped,
            label: isDownload
              ? 'Loading AI matting weights…'
              : personDetected
              ? 'Isolating visible garment boundaries…'
              : 'Removing surrounding background…',
          });
        }
      },
    });

    const mattedUrl = await fileToDataUrl(mattedBlob);
    const mattedImg = await loadHtmlImage(mattedUrl);
    const canvas = document.createElement('canvas');
    canvas.width = mattedImg.naturalWidth;
    canvas.height = mattedImg.naturalHeight;
    canvas.getContext('2d')!.drawImage(mattedImg, 0, 0);
    return canvas;
  } catch {
    return null;
  }
}

/**
 * Maps an RGB garment color to the closest curated VESTRA colour swatch.
 */
export function matchNearestPaletteColor(r: number, g: number, b: number): DetectedColor {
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
export function centerCropAndInspect(canvas: HTMLCanvasElement): {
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
  const usable = outSize * 0.8;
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
 * Works reliably across iOS Safari, Android Chrome, and Desktop browsers.
 */
export async function extractGarmentFromPhoto(
  source: File | Blob | string,
  onProgress?: (p: ExtractionProgress) => void
): Promise<ExtractionResult> {
  onProgress?.({
    stage: 'preparing',
    percent: 10,
    label: 'Preparing photograph…',
  });

  const { canvas: sourceCanvas, dataUrl: originalDataUrl, blob } = await normalizeToCanvas(
    source,
    960
  );

  // Route to external garment-segmentation API if configured
  if (import.meta.env.VITE_GARMENT_EXTRACTION_API_URL) {
    return extractViaExternalApi(blob, originalDataUrl, onProgress);
  }

  // Step 1: Person & Clothes Multiclass Segmentation (MediaPipe local WASM — iOS Safari safe)
  onProgress?.({
    stage: 'segmenting_person',
    percent: 25,
    label: 'Detecting clothing & checking for person…',
  });
  const personAnalysis = await analyzePersonAndClothes(sourceCanvas);
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;

  // Step 2: Foreground Matting (try ONNX first, seamlessly fall back to MediaPipe on iOS/constrained browsers)
  onProgress?.({
    stage: 'removing_background',
    percent: 42,
    label: personAnalysis?.personDetected
      ? 'Separating garment from person & background…'
      : 'Isolating garment & removing background…',
  });

  // On iOS Safari, MediaPipe runs fast & reliably in-memory whereas large ONNX WASM can OOM or fail module imports
  const isIOS =
    typeof navigator !== 'undefined' &&
    /iPad|iPhone|iPod/.test(navigator.userAgent);

  let onnxCanvas: HTMLCanvasElement | null = null;
  if (!isIOS) {
    onnxCanvas = await tryOnnxBackgroundRemoval(
      blob,
      Boolean(personAnalysis?.personDetected),
      onProgress
    );
  }

  const compositeCanvas = document.createElement('canvas');
  compositeCanvas.width = w;
  compositeCanvas.height = h;
  const compCtx = compositeCanvas.getContext('2d')!;

  let engine: ExtractionResult['engine'] = 'mediapipe-flatlay';
  let notice: string | undefined;

  if (personAnalysis && personAnalysis.personDetected && personAnalysis.clothesFound) {
    // Person detected — isolate ONLY Class 4 (clothes) and remove face, hair, hands, and skin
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

    if (onnxCanvas) {
      engine = 'mediapipe+onnx';
      compCtx.drawImage(onnxCanvas, 0, 0, w, h);
    } else {
      engine = 'mediapipe-clothes';
      compCtx.drawImage(sourceCanvas, 0, 0, w, h);
    }

    const compData = compCtx.getImageData(0, 0, w, h);
    const px = compData.data;

    for (let i = 0; i < w * h; i++) {
      const o = i * 4;
      const baseA = onnxCanvas ? px[o + 3] : 255;
      const clothA = clothesAlpha[i];
      const bodyA = bodyAlpha[i];

      if (bodyA > 82 && bodyA >= clothA) {
        px[o + 3] = 0;
        continue;
      }

      if (clothA < 38) {
        px[o + 3] = 0;
      } else {
        const clothWeight = Math.min(1, (clothA - 38) / 92);
        const bodySuppression = Math.max(0, 1 - bodyA / 110);
        px[o + 3] = Math.round(baseA * clothWeight * bodySuppression);
      }
    }

    compCtx.putImageData(compData, 0, 0);

    notice = personAnalysis.partialOcclusionLikely
      ? 'Person detected — isolated visible clothing and removed body parts. Hidden areas behind hands or arms are not reconstructed; refine with Erase/Crop below or upload a flat-lay photo.'
      : 'Person detected — visible clothing isolated with face, hair, and skin removed. Review or refine edges below.';
  } else if (onnxCanvas) {
    engine = 'onnx-flatlay';
    compCtx.drawImage(onnxCanvas, 0, 0, w, h);
  } else {
    // Flat-lay / hanging garment on iOS or when ONNX is unavailable -> MediaPipe DeepLab-v3 + adaptive border matting
    onProgress?.({
      stage: 'removing_background',
      percent: 68,
      label: 'Running mobile garment boundary isolation…',
    });
    engine = 'mediapipe-flatlay';
    const flatCanvas = await extractFlatLayFallback(sourceCanvas);
    compCtx.drawImage(flatCanvas, 0, 0, w, h);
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

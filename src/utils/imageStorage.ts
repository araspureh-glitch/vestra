/**
 * Lightweight IndexedDB image store for user-uploaded wardrobe photographs.
 * Automatically resizes uploaded images cleanly on a canvas so they load instantaneously
 * and persist across reloads without hitting localStorage's ~5MB quota.
 */

const DB_NAME = 'vestra_media_db';
const STORE_NAME = 'uploaded_images';
const DB_VERSION = 1;
const IDB_PREFIX = 'idb://';

function openMediaDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB not available'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function isIndexedDbImage(url?: string): boolean {
  return Boolean(url && url.startsWith(IDB_PREFIX));
}

export async function processImageFile(file: File, maxDimension = 1000): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        // Soft warm alabaster fill for transparent PNGs if exported as JPEG, or keep PNG transparency
        const isPng = file.type === 'image/png' || file.type === 'image/webp';
        if (!isPng) {
          ctx.fillStyle = '#F2F0EC';
          ctx.fillRect(0, 0, width, height);
        }
        ctx.drawImage(img, 0, 0, width, height);
        const output = isPng
          ? canvas.toDataURL('image/webp', 0.9)
          : canvas.toDataURL('image/jpeg', 0.86);
        resolve(output);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Reads an image file verbatim without resizing, re-encoding, or altering colors,
 * and persists the exact original data URL in IndexedDB so original photography
 * is preserved faithfully across reloads.
 */
export async function saveOriginalImageFile(file: File): Promise<{
  idbRef: string;
  dataUrl: string;
}> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.startsWith('data:image/')) {
        resolve(reader.result);
      } else {
        reject(new Error('Unsupported image format'));
      }
    };
    reader.readAsDataURL(file);
  });

  const idbRef = await saveUploadedImage(dataUrl);
  return { idbRef, dataUrl };
}

export async function saveUploadedImage(dataUrl: string): Promise<string> {
  const key = `img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  try {
    const db = await openMediaDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(dataUrl, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return `${IDB_PREFIX}${key}`;
  } catch {
    // Graceful fallback to direct dataUrl if IndexedDB is restricted
    return dataUrl;
  }
}

export async function loadUploadedImage(imageRef: string): Promise<string | null> {
  if (!isIndexedDbImage(imageRef)) return imageRef;
  const key = imageRef.slice(IDB_PREFIX.length);
  try {
    const db = await openMediaDB();
    return await new Promise<string | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve((req.result as string) || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function clearUploadedImages(): Promise<void> {
  try {
    const db = await openMediaDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore cleanup errors
  }
}

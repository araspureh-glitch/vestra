import type { DetectedCategory } from './garmentDetection';

export interface ProductPhotoCandidate {
  id: string;
  title: string;
  imageUrl: string;
  source: string;
  category: DetectedCategory;
  colorHex?: string;
  isExternal: boolean;
  productUrl?: string;
}

interface StudioCatalogEntry {
  id: string;
  title: string;
  path: string;
  category: DetectedCategory;
  colorHex: string;
  tags: string[];
}

const base = import.meta.env.BASE_URL;

/**
 * Curated high-resolution studio-lit isolated product catalog bundled with VESTRA
 * for instant, zero-occlusion clean product matching across all 5 wardrobe categories.
 */
const STUDIO_CATALOG: StudioCatalogEntry[] = [
  // TOPS
  {
    id: 'studio-top-oatmeal-sweater',
    title: 'Oatmeal Knit Sweater',
    path: `${base}wardrobe/item-06.webp`,
    category: 'Tops',
    colorHex: '#E6DFD3',
    tags: ['sweater', 'knit', 'cable', 'pullover', 'jumper', 'ivory', 'cream', 'beige', 'oatmeal', 'sweatshirt', 'top'],
  },
  {
    id: 'studio-top-beige-cashmere',
    title: 'Beige Knit Tee',
    path: `${base}assets/wardrobe/top-beige-cashmere-sweater.jpg`,
    category: 'Tops',
    colorHex: '#D8CEBE',
    tags: ['tee', 't-shirt', 'sweater', 'knit', 'cashmere', 'beige', 'oatmeal', 'sand', 'ivory', 'top'],
  },
  {
    id: 'studio-top-taupe-merino',
    title: 'Taupe Merino Knit',
    path: `${base}assets/wardrobe/top-taupe-merino-knit.jpg`,
    category: 'Tops',
    colorHex: '#B4A99A',
    tags: ['knit', 'sweater', 'polo', 'merino', 'taupe', 'beige', 'brown', 'top'],
  },
  {
    id: 'studio-top-stripe-polo',
    title: 'Striped Knit Polo',
    path: `${base}assets/wardrobe/top-stripe-knit-polo.jpg`,
    category: 'Tops',
    colorHex: '#EFECE4',
    tags: ['polo', 'knit', 'sweater', 'striped', 'ivory', 'white', 'navy', 'shirt', 'top'],
  },
  {
    id: 'studio-top-white-poplin',
    title: 'White Poplin Shirt',
    path: `${base}assets/wardrobe/top-white-poplin-shirt.jpg`,
    category: 'Tops',
    colorHex: '#FAF9F6',
    tags: ['shirt', 'oxford', 'poplin', 'button', 'formal', 'white', 'ivory', 'top'],
  },
  {
    id: 'studio-top-oversized-poplin',
    title: 'Oversized Poplin Shirt',
    path: `${base}wardrobe/item-02.webp`,
    category: 'Tops',
    colorHex: '#F7F6F2',
    tags: ['shirt', 'poplin', 'oxford', 'oversized', 'white', 'ivory', 'sky blue', 'top'],
  },
  {
    id: 'studio-top-ivory-tee',
    title: 'Ivory Oversized Tee',
    path: `${base}assets/wardrobe/top-oversized-tee-ivory.jpg`,
    category: 'Tops',
    colorHex: '#EFECE4',
    tags: ['tee', 't-shirt', 'crewneck', 'ivory', 'cream', 'white', 'top'],
  },
  {
    id: 'studio-top-white-tee',
    title: 'Heavyweight White Tee',
    path: `${base}wardrobe/item-08.webp`,
    category: 'Tops',
    colorHex: '#FAF9F6',
    tags: ['tee', 't-shirt', 'crewneck', 'white', 'top'],
  },
  {
    id: 'studio-top-stone-tee',
    title: 'Stone Cotton Tee',
    path: `${base}wardrobe/item-14.webp`,
    category: 'Tops',
    colorHex: '#CBBFA9',
    tags: ['tee', 't-shirt', 'stone', 'beige', 'sand', 'grey', 'top'],
  },
  {
    id: 'studio-top-charcoal-tee',
    title: 'Charcoal Oversized Tee',
    path: `${base}assets/wardrobe/top-oversized-tee-charcoal.jpg`,
    category: 'Tops',
    colorHex: '#3E3E3C',
    tags: ['tee', 't-shirt', 'charcoal', 'grey', 'dark', 'black', 'top'],
  },
  {
    id: 'studio-top-black-tee',
    title: 'Oversized Black Tee',
    path: `${base}wardrobe/item-07.webp`,
    category: 'Tops',
    colorHex: '#171717',
    tags: ['tee', 't-shirt', 'black', 'dark', 'top'],
  },
  {
    id: 'studio-top-black-shirt',
    title: 'Black Oxford Shirt',
    path: `${base}wardrobe/item-13.webp`,
    category: 'Tops',
    colorHex: '#171717',
    tags: ['shirt', 'oxford', 'formal', 'button', 'black', 'dark', 'top'],
  },
  {
    id: 'studio-top-black-heavy',
    title: 'Matte Black Knit Top',
    path: `${base}assets/wardrobe/top-black-oxford-shirt.jpg`,
    category: 'Tops',
    colorHex: '#1C1C1B',
    tags: ['shirt', 'tee', 'sweater', 'black', 'matte', 'dark', 'top'],
  },

  // OUTERWEAR
  {
    id: 'studio-outer-suede-bomber',
    title: 'Brown Suede Bomber',
    path: `${base}wardrobe/item-01.webp`,
    category: 'Outerwear',
    colorHex: '#5C4030',
    tags: ['jacket', 'bomber', 'suede', 'brown', 'espresso', 'coat', 'outerwear'],
  },
  {
    id: 'studio-outer-brown-jacket',
    title: 'Espresso Utility Jacket',
    path: `${base}assets/wardrobe/outer-brown-suede-jacket.jpg`,
    category: 'Outerwear',
    colorHex: '#4E392E',
    tags: ['jacket', 'suede', 'denim', 'brown', 'espresso', 'overshirt', 'outerwear'],
  },
  {
    id: 'studio-outer-camel-coat',
    title: 'Camel Wool Overcoat',
    path: `${base}assets/wardrobe/outer-camel-wool-overcoat.jpg`,
    category: 'Outerwear',
    colorHex: '#C5A880',
    tags: ['coat', 'overcoat', 'trench', 'wool', 'camel', 'beige', 'sand', 'tan', 'outerwear'],
  },
  {
    id: 'studio-outer-long-coat',
    title: 'Long Wool Coat',
    path: `${base}wardrobe/item-12.webp`,
    category: 'Outerwear',
    colorHex: '#2B2B2B',
    tags: ['coat', 'overcoat', 'trench', 'wool', 'black', 'charcoal', 'outerwear'],
  },
  {
    id: 'studio-outer-charcoal-blazer',
    title: 'Charcoal Tailored Blazer',
    path: `${base}assets/wardrobe/outer-charcoal-blazer.jpg`,
    category: 'Outerwear',
    colorHex: '#3E3E3C',
    tags: ['blazer', 'suit', 'jacket', 'tailored', 'formal', 'charcoal', 'black', 'grey', 'outerwear'],
  },
  {
    id: 'studio-outer-indigo-denim',
    title: 'Indigo Denim Jacket',
    path: `${base}assets/wardrobe/outer-indigo-denim-jacket.jpg`,
    category: 'Outerwear',
    colorHex: '#283344',
    tags: ['jacket', 'denim', 'jean', 'indigo', 'navy', 'blue', 'outerwear'],
  },
  {
    id: 'studio-outer-vintage-denim',
    title: 'Vintage Denim Jacket',
    path: `${base}wardrobe/item-11.webp`,
    category: 'Outerwear',
    colorHex: '#4C6484',
    tags: ['jacket', 'denim', 'jean', 'blue', 'sky blue', 'outerwear'],
  },
  {
    id: 'studio-outer-olive-overshirt',
    title: 'Olive Utility Overshirt',
    path: `${base}wardrobe/item-15.webp`,
    category: 'Outerwear',
    colorHex: '#636853',
    tags: ['overshirt', 'jacket', 'shirt', 'olive', 'green', 'utility', 'outerwear'],
  },

  // BOTTOMS
  {
    id: 'studio-bottom-stone-wide',
    title: 'Stone Wide-Leg Trousers',
    path: `${base}assets/wardrobe/bottom-wide-leg-trousers-stone.jpg`,
    category: 'Bottoms',
    colorHex: '#D6CFC2',
    tags: ['trousers', 'pants', 'wide-leg', 'linen', 'stone', 'beige', 'sand', 'ivory', 'bottoms'],
  },
  {
    id: 'studio-bottom-beige-chinos',
    title: 'Beige Tailored Chinos',
    path: `${base}assets/wardrobe/bottom-beige-chinos.jpg`,
    category: 'Bottoms',
    colorHex: '#CBBFA9',
    tags: ['trousers', 'chinos', 'pants', 'beige', 'sand', 'khaki', 'linen', 'bottoms'],
  },
  {
    id: 'studio-bottom-sand-pleated',
    title: 'Pleated Sand Trousers',
    path: `${base}wardrobe/item-10.webp`,
    category: 'Bottoms',
    colorHex: '#D2C4AE',
    tags: ['trousers', 'pleated', 'pants', 'sand', 'beige', 'linen', 'bottoms'],
  },
  {
    id: 'studio-bottom-ecru-jeans',
    title: 'Ecru Wide Jeans',
    path: `${base}assets/wardrobe/bottom-ecru-wide-jeans.jpg`,
    category: 'Bottoms',
    colorHex: '#EFECE4',
    tags: ['jeans', 'denim', 'pants', 'ecru', 'ivory', 'white', 'cream', 'bottoms'],
  },
  {
    id: 'studio-bottom-black-formal',
    title: 'Black Formal Trousers',
    path: `${base}assets/wardrobe/bottom-black-formal-pants.jpg`,
    category: 'Bottoms',
    colorHex: '#171717',
    tags: ['trousers', 'pants', 'formal', 'tailored', 'pleated', 'black', 'charcoal', 'bottoms'],
  },
  {
    id: 'studio-bottom-black-tailored',
    title: 'Tailored Black Trousers',
    path: `${base}wardrobe/item-23.webp`,
    category: 'Bottoms',
    colorHex: '#1C1C1C',
    tags: ['trousers', 'pants', 'tailored', 'black', 'dark', 'bottoms'],
  },
  {
    id: 'studio-bottom-wide-leg',
    title: 'Wide-Leg Grey Trousers',
    path: `${base}wardrobe/item-03.webp`,
    category: 'Bottoms',
    colorHex: '#6E6D6B',
    tags: ['trousers', 'pants', 'wide-leg', 'grey', 'charcoal', 'bottoms'],
  },
  {
    id: 'studio-bottom-raw-denim',
    title: 'Raw Indigo Denim Jeans',
    path: `${base}assets/wardrobe/bottom-raw-denim-jeans.jpg`,
    category: 'Bottoms',
    colorHex: '#283344',
    tags: ['jeans', 'denim', 'pants', 'indigo', 'navy', 'blue', 'bottoms'],
  },
  {
    id: 'studio-bottom-indigo-jeans',
    title: 'Indigo Straight Jeans',
    path: `${base}wardrobe/item-09.webp`,
    category: 'Bottoms',
    colorHex: '#354866',
    tags: ['jeans', 'denim', 'straight', 'blue', 'navy', 'indigo', 'bottoms'],
  },

  // SHOES
  {
    id: 'studio-shoe-white-minimal',
    title: 'Minimal White Sneakers',
    path: `${base}assets/wardrobe/shoe-minimal-white-sneakers.jpg`,
    category: 'Shoes',
    colorHex: '#FAF9F6',
    tags: ['sneakers', 'shoes', 'trainers', 'court', 'leather', 'white', 'ivory', 'footwear'],
  },
  {
    id: 'studio-shoe-canvas-court',
    title: 'Canvas Court Sneakers',
    path: `${base}wardrobe/item-04.webp`,
    category: 'Shoes',
    colorHex: '#F2EFE9',
    tags: ['sneakers', 'shoes', 'canvas', 'court', 'white', 'cream', 'ivory', 'footwear'],
  },
  {
    id: 'studio-shoe-white-leather',
    title: 'White Leather Sneakers',
    path: `${base}wardrobe/item-16.webp`,
    category: 'Shoes',
    colorHex: '#FAF9F6',
    tags: ['sneakers', 'shoes', 'leather', 'white', 'footwear'],
  },
  {
    id: 'studio-shoe-black-loafers',
    title: 'Black Penny Loafers',
    path: `${base}assets/wardrobe/shoe-black-penny-loafers.jpg`,
    category: 'Shoes',
    colorHex: '#171717',
    tags: ['loafers', 'shoes', 'formal', 'leather', 'penny', 'black', 'footwear'],
  },
  {
    id: 'studio-shoe-penny-loafers',
    title: 'Leather Penny Loafers',
    path: `${base}wardrobe/item-05.webp`,
    category: 'Shoes',
    colorHex: '#3B2820',
    tags: ['loafers', 'shoes', 'brown', 'espresso', 'leather', 'suede', 'footwear'],
  },
  {
    id: 'studio-shoe-taupe-derbies',
    title: 'Taupe Suede Derbies',
    path: `${base}assets/wardrobe/shoe-taupe-suede-derbies.jpg`,
    category: 'Shoes',
    colorHex: '#9C8D7C',
    tags: ['derbies', 'loafers', 'shoes', 'suede', 'taupe', 'beige', 'brown', 'footwear'],
  },
  {
    id: 'studio-shoe-ankle-boots',
    title: 'Leather Ankle Boots',
    path: `${base}wardrobe/item-24.webp`,
    category: 'Shoes',
    colorHex: '#1C1C1C',
    tags: ['boots', 'chelsea', 'shoes', 'leather', 'black', 'footwear'],
  },
  {
    id: 'studio-shoe-ballet-flats',
    title: 'Leather Ballet Flats',
    path: `${base}wardrobe/item-17.webp`,
    category: 'Shoes',
    colorHex: '#232323',
    tags: ['flats', 'mules', 'sandals', 'shoes', 'black', 'footwear'],
  },

  // ACCESSORIES
  {
    id: 'studio-acc-silver-watch',
    title: 'Minimal Silver Watch',
    path: `${base}assets/wardrobe/acc-minimal-silver-watch.jpg`,
    category: 'Accessories',
    colorHex: '#C8C9CC',
    tags: ['watch', 'wristwatch', 'silver', 'steel', 'grey', 'accessories'],
  },
  {
    id: 'studio-acc-link-watch',
    title: 'Silver Link Watch',
    path: `${base}wardrobe/item-19.webp`,
    category: 'Accessories',
    colorHex: '#BFC2C7',
    tags: ['watch', 'silver', 'link', 'accessories'],
  },
  {
    id: 'studio-acc-tortoise-shades',
    title: 'Tortoise Sunglasses',
    path: `${base}assets/wardrobe/acc-tortoise-sunglasses.jpg`,
    category: 'Accessories',
    colorHex: '#4E392E',
    tags: ['sunglasses', 'shades', 'glasses', 'brown', 'tortoise', 'accessories'],
  },
  {
    id: 'studio-acc-oval-shades',
    title: 'Black Oval Sunglasses',
    path: `${base}wardrobe/item-20.webp`,
    category: 'Accessories',
    colorHex: '#171717',
    tags: ['sunglasses', 'shades', 'glasses', 'black', 'accessories'],
  },
  {
    id: 'studio-acc-leather-tote',
    title: 'Leather Tote Bag',
    path: `${base}assets/wardrobe/acc-leather-tote-bag.jpg`,
    category: 'Accessories',
    colorHex: '#4E392E',
    tags: ['bag', 'tote', 'handbag', 'backpack', 'brown', 'espresso', 'leather', 'accessories'],
  },
  {
    id: 'studio-acc-shoulder-bag',
    title: 'Espresso Shoulder Bag',
    path: `${base}wardrobe/item-18.webp`,
    category: 'Accessories',
    colorHex: '#4A352A',
    tags: ['bag', 'shoulder', 'purse', 'handbag', 'brown', 'espresso', 'accessories'],
  },
  {
    id: 'studio-acc-woven-belt',
    title: 'Woven Leather Belt',
    path: `${base}assets/wardrobe/acc-woven-leather-belt.jpg`,
    category: 'Accessories',
    colorHex: '#4E392E',
    tags: ['belt', 'leather', 'brown', 'espresso', 'accessories'],
  },
  {
    id: 'studio-acc-chocolate-belt',
    title: 'Chocolate Leather Belt',
    path: `${base}wardrobe/item-21.webp`,
    category: 'Accessories',
    colorHex: '#4A352A',
    tags: ['belt', 'leather', 'brown', 'accessories'],
  },
  {
    id: 'studio-acc-ivory-scarf',
    title: 'Ivory Wool Scarf',
    path: `${base}wardrobe/item-22.webp`,
    category: 'Accessories',
    colorHex: '#EFECE4',
    tags: ['scarf', 'stole', 'wool', 'ivory', 'cream', 'beige', 'accessories'],
  },
];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16) || 180,
    parseInt(clean.slice(2, 4), 16) || 180,
    parseInt(clean.slice(4, 6), 16) || 180,
  ];
}

function colorSimilarityScore(hexA?: string, hexB?: string): number {
  if (!hexA || !hexB) return 0;
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const dist = Math.sqrt(
    (r1 - r2) * (r1 - r2) * 0.3 +
      (g1 - g2) * (g1 - g2) * 0.59 +
      (b1 - b2) * (b1 - b2) * 0.11
  );
  // 0..255 distance mapped to 0..30 bonus points
  return Math.max(0, 30 * (1 - dist / 210));
}

/**
 * Ranks VESTRA's clean bundled studio catalogue photos by category, garment keyword overlap,
 * and perceptual colour closeness. Runs instantaneously (0ms).
 */
export function findStudioMatches(
  query: string,
  category?: DetectedCategory,
  colorHex?: string,
  limit = 8
): ProductPhotoCandidate[] {
  const tokens = query
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);

  const scored = STUDIO_CATALOG.map((entry) => {
    let score = 0;

    if (category && entry.category === category) {
      score += 45;
    }

    const titleLower = entry.title.toLowerCase();
    for (const tok of tokens) {
      if (titleLower.includes(tok)) score += 24;
      if (entry.tags.some((tag) => tag === tok || tag.includes(tok) || tok.includes(tag))) {
        score += 18;
      }
    }

    score += colorSimilarityScore(colorHex, entry.colorHex);

    return { entry, score };
  });

  scored.sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map(({ entry }) => ({
    id: entry.id,
    title: entry.title,
    imageUrl: entry.path,
    source: 'VESTRA Studio',
    category: entry.category,
    colorHex: entry.colorHex,
    isExternal: false,
  }));
}

/**
 * Queries VESTRA's Vercel Serverless Function `/api/find-product` for live online product matches.
 */
export async function searchOnlineProducts(
  query: string,
  category?: DetectedCategory
): Promise<{
  provider: string;
  results: ProductPhotoCandidate[];
  error?: string;
}> {
  const trimmed = query.trim();
  if (!trimmed) return { provider: 'none', results: [] };

  try {
    const params = new URLSearchParams({ q: trimmed });
    if (category) params.set('category', category);

    const res = await fetch(`/api/find-product?${params.toString()}`);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const json = (await res.json()) as {
      provider?: string;
      results?: Array<{
        id: string;
        title: string;
        imageUrl: string;
        source: string;
        productUrl?: string;
      }>;
      error?: string;
    };

    const results: ProductPhotoCandidate[] = (json.results ?? []).map((item) => ({
      id: item.id,
      title: item.title,
      imageUrl: item.imageUrl,
      source: item.source,
      category: category ?? 'Tops',
      isExternal: true,
      productUrl: item.productUrl,
    }));

    return {
      provider: json.provider ?? 'online',
      results,
      error: json.error,
    };
  } catch {
    return {
      provider: 'offline',
      results: [],
      error: 'Live online search requires the deployed server.',
    };
  }
}

/**
 * Fetches any online store product link or direct image URL cleanly via `/api/fetch-product-image`
 * (avoids browser CORS issues and returns a persistable data URL).
 */
export async function importProductFromUrl(rawUrl: string): Promise<{
  imageDataUrl: string;
  title?: string;
}> {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new Error('Paste a product page link or direct image URL.');
  }

  const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const res = await fetch(
    `/api/fetch-product-image?url=${encodeURIComponent(normalized)}`
  );
  const data = (await res.json()) as {
    imageDataUrl?: string;
    title?: string | null;
    error?: string;
  };

  if (!res.ok || !data.imageDataUrl) {
    throw new Error(data.error || 'Could not import a product image from that link.');
  }

  return {
    imageDataUrl: data.imageDataUrl,
    title: data.title ?? undefined,
  };
}

/**
 * Converts a local bundled studio asset URL into a data URL or passes it cleanly.
 */
export async function resolveCandidateImage(
  candidate: ProductPhotoCandidate
): Promise<string> {
  if (!candidate.isExternal) {
    return candidate.imageUrl;
  }
  const imported = await importProductFromUrl(candidate.imageUrl);
  return imported.imageDataUrl;
}

export function buildGoogleShoppingSearchUrl(query: string): string {
  const q = encodeURIComponent(`${query.trim()} studio product`);
  return `https://www.google.com/search?tbm=shop&q=${q}`;
}

export function buildPinterestSearchUrl(query: string): string {
  const q = encodeURIComponent(`${query.trim()} flat lay outfit product`);
  return `https://www.pinterest.com/search/pins/?q=${q}`;
}

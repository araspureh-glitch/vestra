/**
 * Vercel Serverless Function: GET /api/find-product?q=<query>&category=<category>
 *
 * Searches clean, editorial studio fashion catalogues in parallel (plus Google Shopping
 * via Serper/SerpApi when configured) to return crisp isolated garment, footwear, and
 * accessory product photography — never random stock or lifestyle clutter.
 */

export interface OnlineProductMatch {
  id: string;
  title: string;
  imageUrl: string;
  source: string;
  productUrl?: string;
}

interface FashionStore {
  name: string;
  origin: string;
  categories: string[];
  keywords?: RegExp;
}

const FASHION_STORES: FashionStore[] = [
  // Luxury Minimalist Apparel & Knitwear (Quiet Luxury / Pinterest aesthetic)
  {
    name: 'Aimé Leon Dore',
    origin: 'https://www.aimeleondore.com',
    categories: ['Tops', 'Outerwear', 'Bottoms', 'Shoes', 'Accessories'],
  },
  {
    name: 'Sunspel',
    origin: 'https://www.sunspel.com',
    categories: ['Tops', 'Outerwear', 'Bottoms'],
  },
  {
    name: 'Kotn',
    origin: 'https://kotn.com',
    categories: ['Tops', 'Bottoms', 'Outerwear'],
  },
  {
    name: 'Taylor Stitch',
    origin: 'https://www.taylorstitch.com',
    categories: ['Tops', 'Outerwear', 'Bottoms', 'Shoes'],
  },
  {
    name: 'Percival',
    origin: 'https://www.percivalclo.com',
    categories: ['Bottoms', 'Tops', 'Outerwear'],
  },
  {
    name: 'Wax London',
    origin: 'https://waxlondon.com',
    categories: ['Outerwear', 'Tops', 'Bottoms'],
  },
  {
    name: 'Kith',
    origin: 'https://kith.com',
    categories: ['Tops', 'Outerwear', 'Bottoms', 'Shoes', 'Accessories'],
  },
  {
    name: 'Represent',
    origin: 'https://representclo.com',
    categories: ['Tops', 'Outerwear', 'Bottoms', 'Shoes'],
    keywords: /hoodie|sweatshirt|tee|t-shirt|streetwear|cargo|oversized|sneaker/i,
  },
  // Footwear
  {
    name: 'Allbirds',
    origin: 'https://www.allbirds.com',
    categories: ['Shoes'],
    keywords: /sneaker|runner|shoe|trainer|white|black|grey/i,
  },
  {
    name: 'Thursday Boots',
    origin: 'https://thursdayboots.com',
    categories: ['Shoes', 'Outerwear', 'Accessories'],
    keywords: /boot|chelsea|loafer|derby|sneaker|shoe|leather|belt|jacket|bag/i,
  },
  // Accessories (Watches, Eyewear, Bags)
  {
    name: 'Timex',
    origin: 'https://timex.com',
    categories: ['Accessories'],
    keywords: /watch|chronograph|silver|gold|strap|dial/i,
  },
  {
    name: 'Le Specs',
    origin: 'https://lespecs.com',
    categories: ['Accessories'],
    keywords: /sunglass|shades|glass|eyewear|frame|oval|rect/i,
  },
  {
    name: 'Crap Eyewear',
    origin: 'https://www.crapeyewear.com',
    categories: ['Accessories'],
    keywords: /sunglass|shades|glass|eyewear|frame/i,
  },
  {
    name: 'Dagne Dover',
    origin: 'https://www.dagnedover.com',
    categories: ['Accessories'],
    keywords: /bag|tote|backpack|purse|wallet|pouch|sling/i,
  },
];

const COLOR_SYNONYMS: Record<string, string[]> = {
  ivory: ['ivory', 'cream', 'ecru', 'off-white', 'marshmallow', 'natural', 'bone', 'oatmeal', 'white'],
  white: ['white', 'ivory', 'cream', 'chalk', 'natural', 'snow', 'ecru'],
  beige: ['beige', 'sand', 'oatmeal', 'stone', 'khaki', 'tan', 'camel', 'taupe', 'cream'],
  sand: ['sand', 'beige', 'khaki', 'stone', 'tan', 'camel', 'oatmeal'],
  black: ['black', 'onyx', 'obsidian', 'noir', 'charcoal', 'jet'],
  grey: ['grey', 'gray', 'charcoal', 'heather', 'slate', 'ash', 'silver'],
  brown: ['brown', 'espresso', 'chocolate', 'mahogany', 'walnut', 'tobacco', 'chestnut', 'cognac', 'suede'],
  navy: ['navy', 'indigo', 'marine', 'midnight', 'blue'],
  blue: ['blue', 'sky', 'chambray', 'indigo', 'navy', 'denim', 'oxford'],
  olive: ['olive', 'sage', 'khaki', 'forest', 'moss', 'green'],
  burgundy: ['burgundy', 'maroon', 'wine', 'oxblood', 'claret', 'red'],
};

function optimizeShopifyImageUrl(raw: string): string {
  try {
    const u = new URL(raw.startsWith('//') ? `https:${raw}` : raw);
    if (u.hostname.includes('cdn.shopify.com')) {
      u.searchParams.set('width', '640');
    }
    return u.toString();
  } catch {
    return raw;
  }
}

function selectStoresForQuery(query: string, category: string): FashionStore[] {
  const lower = query.toLowerCase();

  // Explicit keyword-matched specialist stores first (e.g. "watch" -> Timex, "sunglasses" -> Le Specs + Crap Eyewear)
  const keywordMatched = FASHION_STORES.filter((s) => s.keywords && s.keywords.test(lower));

  // Category-matched stores
  const catMatched = category
    ? FASHION_STORES.filter((s) => s.categories.includes(category))
    : FASHION_STORES.slice(0, 6);

  const merged: FashionStore[] = [];
  const seen = new Set<string>();
  for (const s of [...keywordMatched, ...catMatched, ...FASHION_STORES]) {
    if (seen.has(s.name)) continue;
    seen.add(s.name);
    merged.push(s);
    if (merged.length >= 6) break;
  }
  return merged;
}

function expandSearchQueries(query: string): string[] {
  const clean = query.replace(/[^a-zA-Z0-9\s-]/g, ' ').replace(/\s+/g, ' ').trim();
  const words = clean.split(' ').filter(Boolean);
  const queries = [clean];

  // Also include core garment noun (last 1-2 words) if user searched "ivory cable knit sweater"
  // so stores with synonyms like "cream cable sweater" or "marshmallow sweater" still return matches
  if (words.length >= 3) {
    queries.push(words.slice(-2).join(' '));
  } else if (words.length === 2) {
    queries.push(words[1]);
  }
  return Array.from(new Set(queries));
}

async function queryShopifyStore(
  store: FashionStore,
  query: string,
  limit = 5
): Promise<OnlineProductMatch[]> {
  const url = `${store.origin}/search/suggest.json?q=${encodeURIComponent(
    query
  )}&resources[type]=product&resources[limit]=${limit}`;

  const res = await fetch(url, {
    headers: {
      'User-Agent': 'VestraWardrobeStudio/1.0',
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(4500),
  });

  if (!res.ok) return [];

  const data = (await res.json()) as {
    resources?: {
      results?: {
        products?: Array<{
          id?: number | string;
          title?: string;
          image?: string;
          featured_image?: { url?: string };
          url?: string;
        }>;
      };
    };
  };

  const products = data.resources?.results?.products ?? [];
  return products
    .map((p, idx) => {
      const rawImg = p.featured_image?.url || p.image || '';
      if (!rawImg || !p.title) return null;
      return {
        id: `${store.name.toLowerCase().replace(/\s+/g, '-')}-${p.id ?? idx}`,
        title: p.title.trim(),
        imageUrl: optimizeShopifyImageUrl(rawImg),
        source: store.name,
        productUrl: p.url ? `${store.origin}${p.url}` : store.origin,
      } as OnlineProductMatch;
    })
    .filter((item): item is OnlineProductMatch => Boolean(item));
}

function scoreProductMatch(item: OnlineProductMatch, originalQuery: string): number {
  const titleLower = item.title.toLowerCase();
  const tokens = originalQuery
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);

  let score = 0;
  for (const tok of tokens) {
    if (titleLower.includes(tok)) {
      score += 24;
    } else if (COLOR_SYNONYMS[tok]) {
      if (COLOR_SYNONYMS[tok].some((syn) => titleLower.includes(syn))) {
        score += 18;
      }
    }
  }

  // Slight preference for clean product studio images (PNG / PDP shots)
  if (/\.png(\?|$)/i.test(item.imageUrl) || /pdp|front|detail/i.test(item.imageUrl)) {
    score += 4;
  }

  return score;
}

async function searchWithSerper(query: string, apiKey: string): Promise<OnlineProductMatch[]> {
  const res = await fetch('https://google.serper.dev/shopping', {
    method: 'POST',
    headers: {
      'X-API-KEY': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ q: `${query} clothing product`, num: 12 }),
    signal: AbortSignal.timeout(5000),
  });

  if (!res.ok) throw new Error(`Serper API returned ${res.status}`);

  const data = (await res.json()) as {
    shopping?: Array<{
      title?: string;
      imageUrl?: string;
      source?: string;
      link?: string;
    }>;
  };

  return (data.shopping ?? [])
    .filter((item) => Boolean(item.imageUrl && item.title))
    .slice(0, 12)
    .map((item, idx) => ({
      id: `serper-${idx}-${Date.now()}`,
      title: item.title!.trim(),
      imageUrl: item.imageUrl!,
      source: item.source || 'Online Store',
      productUrl: item.link,
    }));
}

async function searchWithSerpApi(query: string, apiKey: string): Promise<OnlineProductMatch[]> {
  const url = new URL('https://serpapi.com/search.json');
  url.searchParams.set('engine', 'google_shopping');
  url.searchParams.set('q', `${query} clothing product`);
  url.searchParams.set('num', '12');
  url.searchParams.set('api_key', apiKey);

  const res = await fetch(url.toString(), { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`SerpApi returned ${res.status}`);

  const data = (await res.json()) as {
    shopping_results?: Array<{
      title?: string;
      thumbnail?: string;
      source?: string;
      link?: string;
    }>;
  };

  return (data.shopping_results ?? [])
    .filter((item) => Boolean(item.thumbnail && item.title))
    .slice(0, 12)
    .map((item, idx) => ({
      id: `serpapi-${idx}-${Date.now()}`,
      title: item.title!.trim(),
      imageUrl: item.thumbnail!,
      source: item.source || 'Online Store',
      productUrl: item.link,
    }));
}

async function searchFashionCatalogs(
  query: string,
  category: string
): Promise<OnlineProductMatch[]> {
  const stores = selectStoresForQuery(query, category);
  const queryVariants = expandSearchQueries(query);

  // First pass: exact query across selected specialist & luxury studio stores
  const firstPass = await Promise.allSettled(
    stores.map((store) => queryShopifyStore(store, queryVariants[0], 5))
  );

  let collected: OnlineProductMatch[] = [];
  for (const settled of firstPass) {
    if (settled.status === 'fulfilled') {
      collected.push(...settled.value);
    }
  }

  // Second pass with core garment noun if exact multi-word colour query had < 6 hits
  if (collected.length < 6 && queryVariants.length > 1) {
    const secondPass = await Promise.allSettled(
      stores.slice(0, 5).map((store) => queryShopifyStore(store, queryVariants[1], 5))
    );
    for (const settled of secondPass) {
      if (settled.status === 'fulfilled') {
        collected.push(...settled.value);
      }
    }
  }

  // Deduplicate by image URL & rank by relevance + colour synonym match
  const seenUrls = new Set<string>();
  const unique = collected.filter((item) => {
    const key = item.imageUrl.split('?')[0];
    if (seenUrls.has(key)) return false;
    seenUrls.add(key);
    return true;
  });

  const ranked = unique
    .map((item) => ({ item, score: scoreProductMatch(item, query) }))
    .sort((a, b) => b.score - a.score)
    .map((x) => x.item);

  return ranked.slice(0, 12);
}

export async function GET(request: Request): Promise<Response> {
  try {
    const reqUrl = new URL(request.url);
    const rawQuery = (reqUrl.searchParams.get('q') || '').trim();
    const category = (reqUrl.searchParams.get('category') || '').trim();

    if (!rawQuery || rawQuery.length < 2) {
      return Response.json(
        { error: 'Please provide a search query (q).', results: [] },
        { status: 400 }
      );
    }

    const cleanQuery = rawQuery.slice(0, 100);
    const serperKey = process.env.SERPER_API_KEY;
    const serpApiKey = process.env.SERPAPI_KEY;

    let provider: 'google-shopping' | 'fashion-catalogs' = 'fashion-catalogs';
    let results: OnlineProductMatch[] = [];

    if (serperKey) {
      provider = 'google-shopping';
      results = await searchWithSerper(cleanQuery, serperKey);
    } else if (serpApiKey) {
      provider = 'google-shopping';
      results = await searchWithSerpApi(cleanQuery, serpApiKey);
    } else {
      provider = 'fashion-catalogs';
      results = await searchFashionCatalogs(cleanQuery, category);
    }

    return Response.json(
      { provider, query: cleanQuery, results },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600',
        },
      }
    );
  } catch (err) {
    console.error('[api/find-product] search failed:', err);
    return Response.json(
      {
        provider: 'fallback',
        results: [],
        error: 'Live fashion search is temporarily unavailable.',
      },
      { status: 200 }
    );
  }
}

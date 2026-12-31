/**
 * Vercel Serverless Function: GET /api/find-product?q=<query>&category=<category>
 *
 * Searches online for clean clothing product photographs matching a detected garment.
 * - Uses Google Shopping via Serper (`SERPER_API_KEY`) or SerpApi (`SERPAPI_KEY`) when configured.
 * - Falls back cleanly to Openverse open-licensed image search when no external key is set.
 */

export interface OnlineProductMatch {
  id: string;
  title: string;
  imageUrl: string;
  source: string;
  productUrl?: string;
}

const CATEGORY_HINTS: Record<string, string> = {
  Tops: 'shirt sweater top apparel',
  Bottoms: 'trousers pants jeans apparel',
  Outerwear: 'jacket coat outerwear',
  Shoes: 'shoes sneakers footwear',
  Accessories: 'fashion accessory',
};

async function searchWithSerper(query: string, apiKey: string): Promise<OnlineProductMatch[]> {
  const res = await fetch('https://google.serper.dev/shopping', {
    method: 'POST',
    headers: {
      'X-API-KEY': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ q: query, num: 12 }),
  });

  if (!res.ok) {
    throw new Error(`Serper API returned ${res.status}`);
  }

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
    .slice(0, 10)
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
  url.searchParams.set('q', query);
  url.searchParams.set('num', '12');
  url.searchParams.set('api_key', apiKey);

  const res = await fetch(url.toString());
  if (!res.ok) {
    throw new Error(`SerpApi returned ${res.status}`);
  }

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
    .slice(0, 10)
    .map((item, idx) => ({
      id: `serpapi-${idx}-${Date.now()}`,
      title: item.title!.trim(),
      imageUrl: item.thumbnail!,
      source: item.source || 'Online Store',
      productUrl: item.link,
    }));
}

async function searchWithOpenverse(query: string): Promise<OnlineProductMatch[]> {
  const url = new URL('https://api.openverse.org/v1/images/');
  url.searchParams.set('q', query);
  url.searchParams.set('page_size', '12');
  url.searchParams.set('mature', 'false');

  const res = await fetch(url.toString(), {
    headers: {
      'User-Agent': 'VestraWardrobeStudio/1.0 (https://vestra-pink.vercel.app)',
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    throw new Error(`Openverse API returned ${res.status}`);
  }

  const data = (await res.json()) as {
    results?: Array<{
      id?: string;
      title?: string;
      thumbnail?: string;
      url?: string;
      source?: string;
      foreign_landing_url?: string;
      width?: number;
      height?: number;
    }>;
  };

  return (data.results ?? [])
    .filter((item) => Boolean(item.thumbnail || item.url))
    .slice(0, 8)
    .map((item, idx) => ({
      id: item.id || `openverse-${idx}-${Date.now()}`,
      title: (item.title || query).slice(0, 72).trim(),
      imageUrl: item.thumbnail || item.url!,
      source: item.source ? `Web · ${item.source}` : 'Web Match',
      productUrl: item.foreign_landing_url || item.url,
    }));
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
    const shoppingQuery =
      category && CATEGORY_HINTS[category]
        ? `${cleanQuery} ${CATEGORY_HINTS[category].split(' ')[0]}`
        : cleanQuery;

    const serperKey = process.env.SERPER_API_KEY;
    const serpApiKey = process.env.SERPAPI_KEY;

    let provider: 'google-shopping' | 'openverse' = 'openverse';
    let results: OnlineProductMatch[] = [];

    if (serperKey) {
      provider = 'google-shopping';
      results = await searchWithSerper(`${shoppingQuery} product`, serperKey);
    } else if (serpApiKey) {
      provider = 'google-shopping';
      results = await searchWithSerpApi(`${shoppingQuery} product`, serpApiKey);
    } else {
      provider = 'openverse';
      results = await searchWithOpenverse(cleanQuery);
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
        error: 'Live online product search is temporarily unavailable.',
      },
      { status: 200 }
    );
  }
}

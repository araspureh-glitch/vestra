/**
 * Vercel Serverless Function: GET /api/fetch-product-image?url=<productOrImageUrl>
 *
 * Safely fetches a clean studio product image from either:
 * - A direct image URL (returns a CORS-safe data URL for local persistence in IndexedDB), or
 * - A fashion store product page URL (extracts og:image / twitter:image / JSON-LD Product image).
 */

const MAX_IMAGE_BYTES = 3_500_000;

function isSafePublicUrl(raw: string): URL | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function extractMetaContent(html: string, attrName: string, attrVal: string): string | null {
  const re1 = new RegExp(
    `<meta[^>]*${attrName}=["']${attrVal}["'][^>]*content=["']([^"']+)["']`,
    'i'
  );
  const m1 = html.match(re1);
  if (m1?.[1]) return m1[1];

  const re2 = new RegExp(
    `<meta[^>]*content=["']([^"']+)["'][^>]*${attrName}=["']${attrVal}["']`,
    'i'
  );
  const m2 = html.match(re2);
  return m2?.[1] ?? null;
}

function extractProductImageFromHtml(html: string, pageUrl: string): {
  imageUrl: string | null;
  title: string | null;
} {
  const rawTitle =
    extractMetaContent(html, 'property', 'og:title') ||
    extractMetaContent(html, 'name', 'twitter:title') ||
    html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] ||
    null;

  const candidate =
    extractMetaContent(html, 'property', 'og:image:secure_url') ||
    extractMetaContent(html, 'property', 'og:image') ||
    extractMetaContent(html, 'name', 'twitter:image') ||
    html.match(/<link[^>]*rel=["']image_src["'][^>]*href=["']([^"']+)["']/i)?.[1] ||
    null;

  let resolvedImage: string | null = null;
  if (candidate) {
    try {
      resolvedImage = new URL(candidate.replace(/&amp;/g, '&'), pageUrl).toString();
    } catch {
      resolvedImage = null;
    }
  }

  // Fallback: inspect JSON-LD Product image if meta tags were absent
  if (!resolvedImage) {
    const ldMatches = html.matchAll(
      /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
    );
    for (const match of ldMatches) {
      try {
        const parsed = JSON.parse(match[1]) as Record<string, unknown>;
        const imgField = parsed.image;
        const firstUrl =
          typeof imgField === 'string'
            ? imgField
            : Array.isArray(imgField) && typeof imgField[0] === 'string'
            ? imgField[0]
            : null;
        if (firstUrl) {
          resolvedImage = new URL(firstUrl, pageUrl).toString();
          break;
        }
      } catch {
        // Ignore malformed JSON-LD blocks
      }
    }
  }

  return {
    imageUrl: resolvedImage,
    title: rawTitle ? rawTitle.replace(/\s+/g, ' ').trim().slice(0, 80) : null,
  };
}

async function fetchImageAsDataUrl(imageUrl: string): Promise<string> {
  const safe = isSafePublicUrl(imageUrl);
  if (!safe) {
    throw new Error('Image URL is not a safe public HTTP(S) address.');
  }

  const res = await fetch(safe.toString(), {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (compatible; VestraWardrobeStudio/1.0; +https://vestra-pink.vercel.app)',
      Accept: 'image/avif,image/webp,image/png,image/jpeg,*/*;q=0.8',
    },
    redirect: 'follow',
  });

  if (!res.ok) {
    throw new Error(`Image server returned HTTP ${res.status}`);
  }

  const contentType = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (!contentType.startsWith('image/')) {
    throw new Error('The fetched resource is not an image.');
  }

  const buf = await res.arrayBuffer();
  if (buf.byteLength === 0 || buf.byteLength > MAX_IMAGE_BYTES) {
    throw new Error('Image exceeds the 3.5 MB size limit.');
  }

  const base64 = Buffer.from(buf).toString('base64');
  return `data:${contentType};base64,${base64}`;
}

export async function GET(request: Request): Promise<Response> {
  try {
    const reqUrl = new URL(request.url);
    const target = (reqUrl.searchParams.get('url') || '').trim();
    const safeUrl = isSafePublicUrl(target);

    if (!safeUrl) {
      return Response.json(
        { error: 'Please enter a valid public http(s) product or image URL.' },
        { status: 400 }
      );
    }

    const headOrGet = await fetch(safeUrl.toString(), {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; VestraWardrobeStudio/1.0; +https://vestra-pink.vercel.app)',
        Accept: 'text/html,application/xhtml+xml,image/*;q=0.9,*/*;q=0.8',
      },
      redirect: 'follow',
    });

    if (!headOrGet.ok) {
      return Response.json(
        { error: `Could not open that link (HTTP ${headOrGet.status}).` },
        { status: 422 }
      );
    }

    const contentType = (headOrGet.headers.get('content-type') || '')
      .split(';')[0]
      .trim()
      .toLowerCase();

    if (contentType.startsWith('image/')) {
      const buf = await headOrGet.arrayBuffer();
      if (buf.byteLength === 0 || buf.byteLength > MAX_IMAGE_BYTES) {
        return Response.json(
          { error: 'Image is too large (max 3.5 MB).' },
          { status: 422 }
        );
      }
      const imageDataUrl = `data:${contentType};base64,${Buffer.from(buf).toString('base64')}`;
      return Response.json({
        imageDataUrl,
        title: null,
        sourceUrl: headOrGet.url || safeUrl.toString(),
      });
    }

    const html = await headOrGet.text();
    const { imageUrl, title } = extractProductImageFromHtml(
      html,
      headOrGet.url || safeUrl.toString()
    );

    if (!imageUrl) {
      return Response.json(
        {
          error:
            'No product image was found on that page. Try copying the direct image address instead.',
        },
        { status: 422 }
      );
    }

    const imageDataUrl = await fetchImageAsDataUrl(imageUrl);

    return Response.json({
      imageDataUrl,
      title,
      sourceUrl: headOrGet.url || safeUrl.toString(),
    });
  } catch (err) {
    console.error('[api/fetch-product-image] error:', err);
    return Response.json(
      {
        error:
          'Unable to fetch that product photo right now. Try a direct image URL or pick a studio match below.',
      },
      { status: 422 }
    );
  }
}

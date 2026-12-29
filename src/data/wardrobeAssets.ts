/**
 * Centralized replaceable asset manifest for VESTRA.
 *
 * To replace any sample wardrobe garment with your own photograph:
 * 1. Drop your image into `public/assets/wardrobe/` using the exact filename below, OR
 * 2. Open any item in My Closet → Edit → "Replace Photograph" to upload directly in-app
 *    (persisted locally via IndexedDB).
 */

export const WARDROBE_ASSET_BASE = '/assets/wardrobe';
export const EDITORIAL_ASSET_BASE = '/assets/editorial';

export const SAMPLE_WARDROBE_ASSETS = {
  // Tops
  topOversizedTeeIvory: `${WARDROBE_ASSET_BASE}/top-oversized-tee-ivory.jpg`,
  topOversizedTeeCharcoal: `${WARDROBE_ASSET_BASE}/top-oversized-tee-charcoal.jpg`,
  topWhitePoplinShirt: `${WARDROBE_ASSET_BASE}/top-white-poplin-shirt.jpg`,
  topBlackOxfordShirt: `${WARDROBE_ASSET_BASE}/top-black-oxford-shirt.jpg`,
  topBeigeCashmereSweater: `${WARDROBE_ASSET_BASE}/top-beige-cashmere-sweater.jpg`,
  topTaupeMerinoKnit: `${WARDROBE_ASSET_BASE}/top-taupe-merino-knit.jpg`,
  topStripeKnitPolo: `${WARDROBE_ASSET_BASE}/top-stripe-knit-polo.jpg`,

  // Outerwear
  outerBrownSuedeJacket: `${WARDROBE_ASSET_BASE}/outer-brown-suede-jacket.jpg`,
  outerIndigoDenimJacket: `${WARDROBE_ASSET_BASE}/outer-indigo-denim-jacket.jpg`,
  outerCamelWoolOvercoat: `${WARDROBE_ASSET_BASE}/outer-camel-wool-overcoat.jpg`,
  outerCharcoalBlazer: `${WARDROBE_ASSET_BASE}/outer-charcoal-blazer.jpg`,

  // Bottoms
  bottomWideLegTrousersStone: `${WARDROBE_ASSET_BASE}/bottom-wide-leg-trousers-stone.jpg`,
  bottomBlackFormalPants: `${WARDROBE_ASSET_BASE}/bottom-black-formal-pants.jpg`,
  bottomBeigeChinos: `${WARDROBE_ASSET_BASE}/bottom-beige-chinos.jpg`,
  bottomRawDenimJeans: `${WARDROBE_ASSET_BASE}/bottom-raw-denim-jeans.jpg`,
  bottomEcruWideJeans: `${WARDROBE_ASSET_BASE}/bottom-ecru-wide-jeans.jpg`,

  // Shoes
  shoeMinimalWhiteSneakers: `${WARDROBE_ASSET_BASE}/shoe-minimal-white-sneakers.jpg`,
  shoeBlackPennyLoafers: `${WARDROBE_ASSET_BASE}/shoe-black-penny-loafers.jpg`,
  shoeTaupeSuedeDerbies: `${WARDROBE_ASSET_BASE}/shoe-taupe-suede-derbies.jpg`,

  // Accessories
  accMinimalSilverWatch: `${WARDROBE_ASSET_BASE}/acc-minimal-silver-watch.jpg`,
  accTortoiseSunglasses: `${WARDROBE_ASSET_BASE}/acc-tortoise-sunglasses.jpg`,
  accLeatherToteBag: `${WARDROBE_ASSET_BASE}/acc-leather-tote-bag.jpg`,
  accWovenLeatherBelt: `${WARDROBE_ASSET_BASE}/acc-woven-leather-belt.jpg`,
} as const;

export const EDITORIAL_ASSETS = {
  heroOotd: `${EDITORIAL_ASSET_BASE}/hero-ootd.jpg`,
  lookbookMonochrome: `${EDITORIAL_ASSET_BASE}/lookbook-monochrome.jpg`,
  lookbookWeekend: `${EDITORIAL_ASSET_BASE}/lookbook-weekend.jpg`,
  profileAvatar: `${EDITORIAL_ASSET_BASE}/profile-avatar.jpg`,
} as const;

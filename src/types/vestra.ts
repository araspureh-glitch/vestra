export type Category = 'Tops' | 'Bottoms' | 'Outerwear' | 'Shoes' | 'Accessories';

export type Season = 'All-Season' | 'Spring / Summer' | 'Autumn / Winter';

export type NavTab = 'home' | 'closet' | 'studio' | 'profile';

export type StudioSlotKey = 'top' | 'outerwear' | 'bottom' | 'shoes' | 'accessory';

export interface WardrobeItem {
  id: string;
  name: string;
  category: Category;
  brand: string;
  color: string;
  colorHex: string;
  fabric: string;
  season: Season;
  size: string;
  notes: string;
  /** Default path in /assets/wardrobe/... OR IndexedDB key prefixed with idb:// OR data URL */
  imageUrl: string;
  /** Allows clean replacement of sample photography with user-uploaded photos */
  imageSource: 'sample' | 'uploaded';
  /** Stable asset filename key for easy file-level replacement in public/assets/wardrobe/ */
  assetKey?: string;
  favorite: boolean;
  collections: string[];
  createdAt: string;
  wearCount: number;
}

export interface StudioSlots {
  top: string | null;
  outerwear: string | null;
  bottom: string | null;
  shoes: string | null;
  accessory: string | null;
}

export type OutfitOccasion = 'Daily' | 'Work' | 'Weekend' | 'Evening' | 'Travel';

export interface SavedOutfit {
  id: string;
  name: string;
  occasion: OutfitOccasion;
  season: Season;
  slots: StudioSlots;
  /** Optional editorial lookbook photo for featured / OOTD looks */
  editorialImage?: string;
  favorite: boolean;
  notes: string;
  collection: string;
  createdAt: string;
}

export interface ColorSwatch {
  name: string;
  hex: string;
}

export interface UserProfile {
  name: string;
  handle: string;
  location: string;
  bio: string;
  avatarUrl: string;
  styleArchetypes: string[];
  favoriteColors: ColorSwatch[];
  preferredCategories: Category[];
  preferences: {
    showEditorialNotes: boolean;
    compactClosetGrid: boolean;
    defaultSeason: Season;
  };
}

/**
 * Architectural extension contracts for future AI styling & virtual try-on integrations.
 * Intentionally inactive in prototype v1 — no simulated or fake AI outputs are generated.
 */
export interface VirtualTryOnAdapter {
  readonly status: 'not_configured' | 'ready';
  readonly providerName?: string;
  composeLook?: (slots: StudioSlots, modelReferenceUrl?: string) => Promise<string | null>;
}

export interface StylingEngineAdapter {
  readonly status: 'not_configured' | 'ready';
  suggestPairings?: (anchorItemId: string, wardrobe: WardrobeItem[]) => Promise<StudioSlots[]>;
}

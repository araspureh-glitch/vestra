import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_USER_PROFILE,
  SAMPLE_OUTFITS,
  SAMPLE_WARDROBE,
} from '../data/sampleData';
import {
  Category,
  NavTab,
  OutfitOccasion,
  SavedOutfit,
  Season,
  StudioSlotKey,
  StudioSlots,
  UserProfile,
  WardrobeItem,
} from '../types/vestra';
import { clearUploadedImages } from '../utils/imageStorage';

const STORAGE_KEYS = {
  wardrobe: 'vestra_wardrobe_v1',
  outfits: 'vestra_outfits_v1',
  profile: 'vestra_profile_v1',
  todayOutfitId: 'vestra_today_outfit_v1',
  studioDraft: 'vestra_studio_draft_v1',
} as const;

interface ToastMessage {
  id: number;
  text: string;
}

interface VestraContextValue {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  wardrobe: WardrobeItem[];
  outfits: SavedOutfit[];
  profile: UserProfile;
  todayOutfitId: string;
  todayOutfit: SavedOutfit | undefined;
  studioSlots: StudioSlots;
  activeStudioSlot: StudioSlotKey;
  setActiveStudioSlot: (slot: StudioSlotKey) => void;
  setStudioSlotItem: (slot: StudioSlotKey, itemId: string | null) => void;
  clearStudio: () => void;
  randomiseStudio: () => void;
  openInStudioWithItem: (item: WardrobeItem) => void;
  loadOutfitIntoStudio: (outfit: SavedOutfit) => void;

  // Wardrobe CRUD
  addWardrobeItem: (
    item: Omit<WardrobeItem, 'id' | 'createdAt' | 'wearCount'>
  ) => WardrobeItem;
  updateWardrobeItem: (id: string, patch: Partial<WardrobeItem>) => void;
  deleteWardrobeItem: (id: string) => void;
  toggleItemFavorite: (id: string) => void;

  // Outfits CRUD
  saveOutfit: (data: {
    name: string;
    occasion: OutfitOccasion;
    season: Season;
    notes: string;
    collection: string;
    favorite: boolean;
    slots: StudioSlots;
  }) => SavedOutfit;
  deleteOutfit: (id: string) => void;
  toggleOutfitFavorite: (id: string) => void;
  setTodayOutfit: (id: string) => void;

  // Profile & utilities
  updateProfile: (patch: Partial<UserProfile>) => void;
  resetDemoData: () => Promise<void>;
  getItemById: (id: string | null | undefined) => WardrobeItem | undefined;
  toast: ToastMessage | null;
  showToast: (text: string) => void;

  // Global modals triggered across screens
  isUploadModalOpen: boolean;
  setUploadModalOpen: (open: boolean) => void;
  selectedItemId: string | null;
  setSelectedItemId: (id: string | null) => void;
  selectedOutfitId: string | null;
  setSelectedOutfitId: (id: string | null) => void;
}

const VestraContext = createContext<VestraContextValue | null>(null);

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function categoryToSlot(category: Category): StudioSlotKey {
  switch (category) {
    case 'Tops':
      return 'top';
    case 'Outerwear':
      return 'outerwear';
    case 'Bottoms':
      return 'bottom';
    case 'Shoes':
      return 'shoes';
    case 'Accessories':
      return 'accessory';
  }
}

export function slotToCategory(slot: StudioSlotKey): Category {
  switch (slot) {
    case 'top':
      return 'Tops';
    case 'outerwear':
      return 'Outerwear';
    case 'bottom':
      return 'Bottoms';
    case 'shoes':
      return 'Shoes';
    case 'accessory':
      return 'Accessories';
  }
}

const DEFAULT_STUDIO_SLOTS: StudioSlots = {
  top: 'item-top-5',
  outerwear: 'item-outer-3',
  bottom: 'item-bottom-1',
  shoes: 'item-shoe-2',
  accessory: 'item-acc-1',
};

export const VestraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [wardrobe, setWardrobe] = useState<WardrobeItem[]>(() =>
    loadFromStorage(STORAGE_KEYS.wardrobe, SAMPLE_WARDROBE)
  );
  const [outfits, setOutfits] = useState<SavedOutfit[]>(() =>
    loadFromStorage(STORAGE_KEYS.outfits, SAMPLE_OUTFITS)
  );
  const [profile, setProfile] = useState<UserProfile>(() =>
    loadFromStorage(STORAGE_KEYS.profile, DEFAULT_USER_PROFILE)
  );
  const [todayOutfitId, setTodayOutfitIdState] = useState<string>(() =>
    loadFromStorage(STORAGE_KEYS.todayOutfitId, SAMPLE_OUTFITS[0].id)
  );
  const [studioSlots, setStudioSlots] = useState<StudioSlots>(() =>
    loadFromStorage(STORAGE_KEYS.studioDraft, DEFAULT_STUDIO_SLOTS)
  );
  const [activeStudioSlot, setActiveStudioSlot] = useState<StudioSlotKey>('top');

  const [isUploadModalOpen, setUploadModalOpen] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [selectedOutfitId, setSelectedOutfitId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.wardrobe, JSON.stringify(wardrobe));
    } catch {
      // Ignore storage quota errors
    }
  }, [wardrobe]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.outfits, JSON.stringify(outfits));
    } catch {
      // Ignore
    }
  }, [outfits]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
    } catch {
      // Ignore
    }
  }, [profile]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.todayOutfitId, JSON.stringify(todayOutfitId));
    } catch {
      // Ignore
    }
  }, [todayOutfitId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.studioDraft, JSON.stringify(studioSlots));
    } catch {
      // Ignore
    }
  }, [studioSlots]);

  const showToast = useCallback((text: string) => {
    const id = Date.now();
    setToast({ id, text });
    window.setTimeout(() => {
      setToast((prev) => (prev && prev.id === id ? null : prev));
    }, 2600);
  }, []);

  const itemMap = useMemo(() => {
    const map = new Map<string, WardrobeItem>();
    wardrobe.forEach((item) => map.set(item.id, item));
    return map;
  }, [wardrobe]);

  const getItemById = useCallback(
    (id: string | null | undefined) => (id ? itemMap.get(id) : undefined),
    [itemMap]
  );

  const todayOutfit = useMemo(
    () => outfits.find((o) => o.id === todayOutfitId) || outfits[0],
    [outfits, todayOutfitId]
  );

  const addWardrobeItem = useCallback(
    (data: Omit<WardrobeItem, 'id' | 'createdAt' | 'wearCount'>) => {
      const newItem: WardrobeItem = {
        ...data,
        id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
        wearCount: 0,
      };
      setWardrobe((prev) => [newItem, ...prev]);
      showToast(`Added "${newItem.name}" to My Closet`);
      return newItem;
    },
    [showToast]
  );

  const updateWardrobeItem = useCallback(
    (id: string, patch: Partial<WardrobeItem>) => {
      setWardrobe((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
      );
      showToast('Piece details updated');
    },
    [showToast]
  );

  const deleteWardrobeItem = useCallback(
    (id: string) => {
      setWardrobe((prev) => prev.filter((item) => item.id !== id));
      // Clean references in studio draft
      setStudioSlots((prev) => ({
        top: prev.top === id ? null : prev.top,
        outerwear: prev.outerwear === id ? null : prev.outerwear,
        bottom: prev.bottom === id ? null : prev.bottom,
        shoes: prev.shoes === id ? null : prev.shoes,
        accessory: prev.accessory === id ? null : prev.accessory,
      }));
      // Clean references in saved outfits
      setOutfits((prev) =>
        prev.map((outfit) => ({
          ...outfit,
          slots: {
            top: outfit.slots.top === id ? null : outfit.slots.top,
            outerwear: outfit.slots.outerwear === id ? null : outfit.slots.outerwear,
            bottom: outfit.slots.bottom === id ? null : outfit.slots.bottom,
            shoes: outfit.slots.shoes === id ? null : outfit.slots.shoes,
            accessory: outfit.slots.accessory === id ? null : outfit.slots.accessory,
          },
        }))
      );
      setSelectedItemId((curr) => (curr === id ? null : curr));
      showToast('Removed piece from wardrobe');
    },
    [showToast]
  );

  const toggleItemFavorite = useCallback((id: string) => {
    setWardrobe((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, favorite: !item.favorite } : item
      )
    );
  }, []);

  const setStudioSlotItem = useCallback((slot: StudioSlotKey, itemId: string | null) => {
    setStudioSlots((prev) => ({ ...prev, [slot]: itemId }));
  }, []);

  const clearStudio = useCallback(() => {
    setStudioSlots({
      top: null,
      outerwear: null,
      bottom: null,
      shoes: null,
      accessory: null,
    });
    showToast('Studio canvas cleared');
  }, [showToast]);

  const randomiseStudio = useCallback(() => {
    const pick = (cat: Category, currentId: string | null) => {
      const pool = wardrobe.filter((i) => i.category === cat);
      if (pool.length === 0) return null;
      if (pool.length === 1) return pool[0].id;
      const filtered = pool.filter((i) => i.id !== currentId);
      const source = filtered.length > 0 ? filtered : pool;
      return source[Math.floor(Math.random() * source.length)].id;
    };

    setStudioSlots((prev) => {
      const includeOuterwear = Math.random() > 0.35;
      return {
        top: pick('Tops', prev.top),
        outerwear: includeOuterwear ? pick('Outerwear', prev.outerwear) : null,
        bottom: pick('Bottoms', prev.bottom),
        shoes: pick('Shoes', prev.shoes),
        accessory: pick('Accessories', prev.accessory),
      };
    });
    showToast('Curated a new combination');
  }, [wardrobe, showToast]);

  const openInStudioWithItem = useCallback(
    (item: WardrobeItem) => {
      const slot = categoryToSlot(item.category);
      setStudioSlots((prev) => ({ ...prev, [slot]: item.id }));
      setActiveStudioSlot(slot);
      setSelectedItemId(null);
      setActiveTab('studio');
      showToast(`Loaded "${item.name}" in Style Studio`);
    },
    [showToast]
  );

  const loadOutfitIntoStudio = useCallback(
    (outfit: SavedOutfit) => {
      setStudioSlots({ ...outfit.slots });
      setActiveStudioSlot('top');
      setSelectedOutfitId(null);
      setActiveTab('studio');
      showToast(`Opened "${outfit.name}" in Style Studio`);
    },
    [showToast]
  );

  const saveOutfit = useCallback(
    (data: {
      name: string;
      occasion: OutfitOccasion;
      season: Season;
      notes: string;
      collection: string;
      favorite: boolean;
      slots: StudioSlots;
    }) => {
      const created: SavedOutfit = {
        id: `outfit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: data.name.trim() || 'Untitled Look',
        occasion: data.occasion,
        season: data.season,
        slots: { ...data.slots },
        favorite: data.favorite,
        notes: data.notes.trim(),
        collection: data.collection,
        createdAt: new Date().toISOString(),
      };
      setOutfits((prev) => [created, ...prev]);
      showToast(`Saved "${created.name}" to Lookbook`);
      return created;
    },
    [showToast]
  );

  const deleteOutfit = useCallback(
    (id: string) => {
      setOutfits((prev) => prev.filter((o) => o.id !== id));
      setSelectedOutfitId((curr) => (curr === id ? null : curr));
      showToast('Removed saved outfit');
    },
    [showToast]
  );

  const toggleOutfitFavorite = useCallback((id: string) => {
    setOutfits((prev) =>
      prev.map((o) => (o.id === id ? { ...o, favorite: !o.favorite } : o))
    );
  }, []);

  const setTodayOutfit = useCallback(
    (id: string) => {
      setTodayOutfitIdState(id);
      showToast("Updated Today's Outfit");
    },
    [showToast]
  );

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      setProfile((prev) => ({ ...prev, ...patch }));
      showToast('Profile identity updated');
    },
    [showToast]
  );

  const resetDemoData = useCallback(async () => {
    await clearUploadedImages();
    Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
    setWardrobe(SAMPLE_WARDROBE);
    setOutfits(SAMPLE_OUTFITS);
    setProfile(DEFAULT_USER_PROFILE);
    setTodayOutfitIdState(SAMPLE_OUTFITS[0].id);
    setStudioSlots(DEFAULT_STUDIO_SLOTS);
    showToast('Restored curated sample wardrobe');
  }, [showToast]);

  return (
    <VestraContext.Provider
      value={{
        activeTab,
        setActiveTab,
        wardrobe,
        outfits,
        profile,
        todayOutfitId,
        todayOutfit,
        studioSlots,
        activeStudioSlot,
        setActiveStudioSlot,
        setStudioSlotItem,
        clearStudio,
        randomiseStudio,
        openInStudioWithItem,
        loadOutfitIntoStudio,
        addWardrobeItem,
        updateWardrobeItem,
        deleteWardrobeItem,
        toggleItemFavorite,
        saveOutfit,
        deleteOutfit,
        toggleOutfitFavorite,
        setTodayOutfit,
        updateProfile,
        resetDemoData,
        getItemById,
        toast,
        showToast,
        isUploadModalOpen,
        setUploadModalOpen,
        selectedItemId,
        setSelectedItemId,
        selectedOutfitId,
        setSelectedOutfitId,
      }}
    >
      {children}
    </VestraContext.Provider>
  );
};

export function useVestra(): VestraContextValue {
  const ctx = useContext(VestraContext);
  if (!ctx) {
    throw new Error('useVestra must be used within a VestraProvider');
  }
  return ctx;
}

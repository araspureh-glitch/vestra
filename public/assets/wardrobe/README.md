# VESTRA Replaceable Wardrobe Assets

All sample wardrobe photography is decoupled from the application logic via `src/data/wardrobeAssets.ts`.

## Replacing Sample Images with Your Own Wardrobe

You have two options:

1. **In-App Upload (Recommended for quick styling):**
   - Open **My Closet** → tap any garment → **Replace Sample Photo**, or tap **Upload Clothes** to add brand-new items.
   - Uploaded photographs are automatically resized and persisted locally in your browser's IndexedDB.

2. **Direct File Replacement (Recommended for permanent portfolio / personal builds):**
   - Drop your own studio/flat-lay images into `public/assets/wardrobe/` using the exact filenames listed in `src/data/wardrobeAssets.ts`.
   - Use vertical `3:4` or `4:5` framing on a clean warm off-white (`#F2F0EC`) or neutral background for maximum visual harmony in My Closet and Style Studio.

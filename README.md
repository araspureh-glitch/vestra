# VESTRA — Personal Wardrobe & Styling Studio

**Your wardrobe. Your identity.**

VESTRA is a mobile-first personal wardrobe management and outfit styling studio featuring frosted-glass aesthetics, interactive outfit composition, and real on-device AI garment extraction.

## Features

- **Home (`Exclusive Collections`)**: Editorial fanned look cards, Outfit of the Day detail sheet, dedicated **My Shoes** rotation showcase, recently added pieces, and favourite outfits.
- **My Closet (`01 / The Wardrobe`)**: Search by name, category, brand, or colour; filter by category (`Tops`, `Bottoms`, `Outerwear`, `Shoes`, `Accessories`), `My Photos`, and `Favourites`; inspect, edit, or compare extracted vs. original uploads.
- **Smart Clothing Upload & AI Garment Extraction**:
  - **Take Photo** (guided live camera capture with framing overlay, preview, retake, and permission/device fallbacks).
  - **Upload from Gallery** (real on-device AI extraction combining Google MediaPipe Multiclass Clothes Segmentation + `@imgly/background-removal` ONNX matting to isolate clothing from backgrounds and human subjects).
  - **Add Manually** (save garment details without a photo).
  - **Minimal Garment Editor**: Drag to reposition, resize, crop edges, manually refine with Erase/Restore brush + Undo, and switch backgrounds (`White`, `Beige`, or transparent `PNG`).
  - Optional cloud garment-segmentation API support via `.env` (see `.env.example`).
- **Style Studio (`02 / The Fitting Room`)**: Interactive flat-lay outfit canvas with 5 slots (`Top`, `Bottom`, `Shoes`, `Accessories`, `Layer`), 1-tap garment replacement, random outfit generator, and Save to Lookbook.
- **Profile (`03 / The Identity`)**: Personal style identity, favourite colours, preferred categories, wardrobe stats, and saved outfit collections.

## Getting Started

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

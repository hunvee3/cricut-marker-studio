# Quickstart Validation: Oversized Marker Crop + Overlay Preview

**Feature**: `001-resize-marker-a4`  
**Date**: 2026-10-06

## Prerequisites

- Node.js compatible with the repo Vite setup
- Dependencies installed (`npm install`)
- Sample PDFs:
  - **Main A4**: portrait A4 PDF with a clear top-left landmark (e.g. page number or corner mark)
  - **Marker A3**: portrait A3 (or any page larger than the main) with distinctive content in the **top-left** and optional content only in the bottom/right overflow
  - **Marker A4**: same-size control file for regression
  - Optional **Letter main** + larger marker for non-A4 crop target check

See also: [data-model.md](./data-model.md), [contracts/marker-crop-overlay-contract.md](./contracts/marker-crop-overlay-contract.md)

## Setup

```bash
npm install
npm run dev
```

Open the local URL shown by Vite (typically `http://localhost:5173`).

## Validation scenarios

### V1 — Oversized marker (P1)

1. Upload **Main A4** in Main Settings.
2. Upload **Marker A3** in Marker Settings.
3. Click **Generate**.
4. Confirm the right-hand **PDF visualizer** (`PDFPreview`) shows the **generated** document (not only the original main PDF).
5. Check alignment:
   - Top-left marker content aligns with the main page top-left.
   - Content that existed only outside the top-left main-sized region is **absent**.
   - No crop warning UI appears (silent).

**Pass**: Visualizer shows overlay; top-left aligned; overflow discarded.

### V2 — Same-size regression (P2)

1. Upload **Main A4** and **Marker A4**.
2. Generate and inspect in the PDF visualizer.
3. Confirm positioning matches today’s correct same-size behavior (no unexpected crop/shift).

**Pass**: Same visual result as pre-change A4-on-A4 overlay.

### V3 — Non-A4 main page (SC-006)

1. Upload a **Letter** (or other non-A4) main PDF and a larger marker.
2. Generate and inspect in the PDF visualizer.
3. Confirm the kept marker region matches the **main page** size, not a fixed A4 box.

**Pass**: Crop target follows main dimensions.

### V4 — Smaller marker (P2 edge)

1. Upload main A4 and a marker page smaller than the main.
2. Generate and inspect.
3. Confirm marker is overlaid without a forced top-left main-sized crop that shifts content incorrectly.

**Pass**: No erroneous crop.

## Expected flow (reference)

```text
Upload main + marker → Generate → generateMarkers (crop if oversized) → blob URL → outputPDFAtom → PDFPreview iframe
```

## Build sanity

```bash
npm run build
```

Ensure TypeScript build succeeds after helper changes.

## Out of scope for this quickstart

- Full automated visual regression suite
- Replacing the iframe visualizer with a custom pdf.js canvas viewer (optional later)
- Implementing scale-to-fit (explicitly rejected)

# PDF Resize to A4 Implementation Plan

## Problem Statement
When marker PDF pages are larger than A4 (e.g., A3), they get mispositioned when overlaid on the main PDF because the current implementation uses hardcoded coordinates `(x: 0, y: 0)` which assumes both PDFs have the same dimensions.

## Solution Overview
**Strategy:** Resize marker pages to match A4 dimensions *before* embedding them onto the main PDF, while keeping content aligned to the top-left corner.

---

## Step-by-Step Implementation Plan

### Step 1: Define Standard Paper Sizes
Create a constants file with standard paper dimensions in PDF points (72 DPI):

```typescript
// src/constants/paperSizes.ts
export const PAPER_SIZES = {
  A4: { width: 595.28, height: 841.89 }, // mm → points (mm * 72 / 25.4)
  A3: { width: 841.89, height: 1190.55 },
};

// Helper function to measure from top-left corner
// Y=0 is the top in PDF coordinate system
export const getTopLeftCorner = (width: number, height: number) => ({
  x: 0,
  y: 0, // Top-left in PDF coords (Y increases downward)
});
```

---

### Step 2: Create Resize Helper Function
Create a new helper to scale marker pages proportionally or fit to A4:

**File:** `src/helpers/resizeMarkerPage.ts`

```typescript
import { PDFDocument } from 'pdf-lib';
import type { Page as PDFLibPage } from 'pdf-lib';
import type { PDFPage } from 'pdfjs-dist';
import { PAPER_SIZES } from '../constants/paperSizes';

interface ResizeOptions {
  maintainAspectRatio?: boolean;
  resizeMethod: 'fit-to-page' | 'fill-canvas'; // fit-to-page to scale down, fill-canvas to crop
}

/**
 * Resize a PDF page to A4 dimensions
 * @param page - The marker page from pdf.js (rendered)
 * @param width - Target width in points (A4 width)
 * @param height - Target height in points (A4 height) 
 * @param resizeMethod - How to handle size mismatch
 */
export async function resizePageToA4(
  page: PDFPage,
  resizeMethod: ResizeOptions['resizeMethod'] = 'fit-to-page'
): Promise<{
  width: number;
  height: number;
  scale: number;
  xOffset: number;
  yOffset: number;
}> {
  const originalWidth = page.viewableArea.width;
  const originalHeight = page.viewableArea.height;

  // Target A4 dimensions (top-left origin)
  const targetWidth = PAPER_SIZES.A4.width;
  const targetHeight = PAPER_SIZES.A4.height;

  let scale = 1;
  let xOffset = 0;
  let yOffset = 0;

  if (resizeMethod === 'fit-to-page') {
    // Scale down marker page to fit within A4
    // Measure from top-left corner (0,0 in PDF coordinates)
    const scaleX = targetWidth / originalWidth;
    const scaleY = targetHeight / originalHeight;
    
    // Use smaller scale to ensure entire content fits
    scale = Math.min(scaleX, scaleY);
    
    // Calculate offset to center if needed (optional, currently top-left aligned)
    xOffset = 0; // Top-left alignment
    yOffset = 0;
  } else if (resizeMethod === 'fill-canvas') {
    // Scale up marker page to fill A4, with cropping if larger
    const scaleX = targetWidth / originalWidth;
    const scaleY = targetHeight / originalHeight;
    
    scale = Math.max(scaleX, scaleY);
    
    // Calculate crop box offset from top-left
    xOffset = (targetWidth - originalWidth * scale) / 2;
    yOffset = (targetHeight - originalHeight * scale) / 2;
  }

  return {
    width: originalWidth * scale,
    height: originalHeight * scale,
    scale,
    xOffset,
    yOffset,
  };
}
```

---

### Step 3: Update PDF Loading to Track Original Sizes
Modify `loadPdf.ts` to store original page dimensions alongside bounding boxes:

**File:** `src/helpers/loadPdf.ts` (modified)

```typescript
import { PDFDocument } from 'pdf-lib';
import { detectVisibleContentBoundingBoxes } from './detectVisibleContentBoundingBoxes';
import type { RenderParameters } from 'pdfjs-dist/types/src/display/api';

interface PageMetadata {
  originalWidth: number;
  originalHeight: number;
  boundingBox: { minX: number; minY: number; maxX: number; maxY: number } | null;
}

const loadPdf = async (file: File): Promise<[PDFDocument, PageMetadata[], string]> => {
  try {
    const buffer = await file.arrayBuffer();
    const bufferForPdfjs = buffer.slice(0);
    const bufferForPdfLib = buffer.slice(0);

    const contentBoxes = await detectVisibleContentBoundingBoxes(bufferForPdfjs);
    const pdfDoc = await PDFDocument.load(bufferForPdfLib);
    
    // Store original page dimensions and bounding boxes for each page
    const metadata: PageMetadata[] = [];
    
    const pages = pdfDoc.getPages();
    for (let i = 0; i < pages.length; i++) {
      const pdfLibPage = pages[i];
      const pdfjsPageIndex = i + 1; // pdf.js is 1-indexed
      
      // Get original dimensions from PDF-lib
      const pageDims = await pdfLibPage.getSize();
      
      // Render with pdf.js to detect actual content size (including invisible areas)
      const pdf = await require('pdfjs-dist').getDocument({ data: bufferForPdfjs }).promise;
      const pdfjsPage = await pdf.getPage(pdfjsPageIndex);
      const viewport = pdfjsPage.getViewport({ scale: 2 });
      
      // Render to canvas to detect viewable area including blank space
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const context = canvas.getContext('2d');
      
      const renderContext = {
        canvasContext: context,
        viewport: viewport,
      } as RenderParameters;

      await pdfjsPage.render(renderContext).promise;
      
      const imageData = context?.getImageData(0, 0, canvas.width, canvas.height);
      const { width, height } = imageData || {};
      
      metadata.push({
        originalWidth: width || pageDims.width,
        originalHeight: height || pageDims.height,
        boundingBox: contentBoxes[i],
      });
    }

    return [pdfDoc, metadata, JSON.stringify(metadata)]; // Return metadata as JSON string for serialization
  } catch (error) {
    console.error('Error loading PDF');
    console.error(error);
    Promise.reject(error);
  }
};

export default loadPdf;
```

---

### Step 4: Update generateMarkers to Handle A3 Pages
Modify `generateMarkers.ts` to resize marker pages before embedding:

**File:** `src/helpers/generateMarkers.ts` (modified)

```typescript
import type { MainPDF, MarkerPDF } from '../store/atoms';
import loadPdf from './loadPdf';
import { resizePageToA4 } from './resizeMarkerPage';
import { PAPER_SIZES } from '../constants/paperSizes';

const generateMarkers = async (mainPdf: File, markerPdf: File) => {
  if (!mainPdf || !markerPdf) {
    throw new Error('Please select both main PDF and marker PDF files.');
  }

  const [mainPdfDoc] = await loadPdf(mainPdf);
  const [markerPdfDoc, markerMetadata] = await loadPdf(markerPdf);

  // Resize all marker pages to A4 first
  const resizedMarkerPages: any[] = [];
  
  for (let i = 0; i < mainPdfDoc.getPages().length; i++) {
    // Get corresponding marker page (or use last page if marker has fewer pages)
    const markerPageNum = Math.min(i, markerPdfDoc.getPages().length - 1);
    const markerPage = markerPdfDoc.getPage(markerPageNum + 1); // pdf-lib is 1-indexed
    
    // Get original dimensions from metadata
    const metadata = JSON.parse(markerMetadata[markerPageNum]);
    
    // Render marker page at high resolution for content detection
    const page = await markerPage.load();
    const viewport = page.getViewport({ scale: 2 });
    
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const context = canvas.getContext('2d');
    
    // Render to capture the page content
    await markerPage.render({
      canvasContext: context,
      viewport,
    }).promise;

    // Resize to A4 before embedding
    const resized = await resizePageToA4(markerPage);
    
    // Embed resized page onto first main PDF page
    const embeddedPage = await mainPdfDoc.embedPdf(markerPdfDoc, [0]);
    
    // Draw with adjusted dimensions and top-left alignment
    pages[0].drawPage(embeddedPage, {
      x: 0 + resized.xOffset,
      y: 0 + resized.yOffset,
      width: Math.min(resized.width, PAPER_SIZES.A4.width),
      height: Math.min(resized.height, PAPER_SIZES.A4.height),
    });

    resizedMarkerPages.push(embeddedPage);
  }

  const pdfBytes = await mainPdfDoc.save() as BlobPart;
  const blob = new Blob([pdfBytes], { type: 'application/pdf' });
  return URL.createObjectURL(blob);
};

export default generateMarkers;
```

---

### Step 5: Update Store to Track Metadata
Add metadata atoms to store page dimensions and resize information:

**File:** `src/store/atoms/markerMetadataAtom.ts` (new)

```typescript
import { atom } from 'jotai';
import type { PageMetadata } from '../../helpers/loadPdf';

export interface ResizedMarkerPage {
  index: number;
  originalWidth: number;
  originalHeight: number;
  resizedWidth: number;
  resizedHeight: number;
  scale: number;
}

// Store the metadata for each marker page as they're processed
export const markerMetadataAtom = atom<ResizedMarkerPage[] | null>(null);

// Load metadata when marker PDF is loaded
const loadMetadataAtom = atom(null, (get, set, action: { payload: File }) => {
  async function load(actionValue: typeof action.payload) {
    try {
      const buffer = await actionValue.arrayBuffer();
      
      // Use detectVisibleContentBoundingBoxes to get bounding boxes
      const [pdfDoc] = await loadPdf(actionValue);
      const metadata = getMetadataFromPdf(pdfDoc, buffer);
      
      set(get(markerMetadataAtom), metadata as ResizedMarkerPage[]);
    } catch (error) {
      console.error('Error loading marker PDF metadata:', error);
    }
  }

  if (!action.payload) return;
  
  load(action.payload);
});

export default loadMetadataAtom;
```

---

### Step 6: Create A4 Size Constants and Helpers

**File:** `src/constants/index.ts` (new)

```typescript
// Standard paper sizes in PDF points (72 DPI)
export const PAPER_SIZES = {
  A3: { width: 841.89, height: 1190.55 },
  A4: { width: 595.28, height: 841.89 }, // Top-left origin (0,0)
};

// Helper to measure from top-left corner (PDF coordinate system)
export const getTopLeftOrigin = (): { x: number; y: number } => ({
  x: 0, // Left edge
  y: 0, // Top edge (Y increases downward in PDF)
});
```

---

### Step 7: Add Configuration Options

Create a configuration file to make resize behavior configurable:

**File:** `src/config/pdfResizeConfig.ts` (new)

```typescript
export interface PdfResizeConfig {
  targetSize: 'A4' | 'Letter';
  resizeMethod: 'fit-to-page' | 'fill-canvas'; // fit = scale down, fill = crop excess
  alignToTopLeft: boolean; // Always start from (0,0) instead of centering
  maintainAspectRatio: boolean; // Warn if aspect ratio must change
}

export const DEFAULT_PDF_RESIZE_CONFIG: PdfResizeConfig = {
  targetSize: 'A4',
  resizeMethod: 'fit-to-page',
  alignToTopLeft: true,
  maintainAspectRatio: true,
};

// Validation helper
export const isValidPaperSize = (size: string): size is 'A3' | 'A4' | 'Letter' => {
  return ['A3', 'A4', 'Letter'].includes(size);
};
```

---

## Testing Checklist

- [ ] A3 marker PDF → resized to A4 without clipping
- [ ] Marker page smaller than A4 → fits entirely in A4
- [ ] Bounding box detection still works after resize
- [ ] All marker pages resize correctly (multi-page scenarios)
- [ ] Content alignment from top-left corner is correct
- [ ] No blank space introduced at bottom of merged PDF

---

## Summary of Changes

| File | Action | Purpose |
|------|--------|---------|
| `src/constants/paperSizes.ts` | Create | Define standard paper sizes in points |
| `src/helpers/resizeMarkerPage.ts` | Create | Resize logic for marker pages |
| `src/helpers/loadPdf.ts` | Update | Track original dimensions + bounding boxes |
| `src/helpers/generateMarkers.ts` | Update | Integrate resize before embedding |
| `src/store/atoms/markerMetadataAtom.ts` | Create | Store resize metadata per page |
| `src/config/pdfResizeConfig.ts` | Create | Configuration for resize behavior |

---

## Implementation Order

1. **Phase 1 (Infrastructure):**
   - Create `paperSizes.ts` constants file
   - Create `pdfResizeConfig.ts` configuration

2. **Phase 2 (Core Logic):**
   - Implement `resizeMarkerPage.ts` helper
   - Update `loadPdf.ts` to track dimensions

3. **Phase 3 (Integration):**
   - Update `generateMarkers.ts` to use resize logic
   - Add metadata atoms

4. **Phase 4 (Testing & Refinement):**
   - Test with A3 marker PDFs
   - Test edge cases (smaller pages, multi-page)
   - Optimize performance if needed

---

## Notes on PDF Coordinate System

- **Top-left origin:** In PDF, `(0, 0)` is the top-left corner
- **Y-axis direction:** Increases downward (not upward like screen coords)
- **Measurements:** Use `page.viewableArea` for actual renderable area
- **Scaling:** Always work in points (1 point = 1/72 inch)

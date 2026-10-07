# Contract: Marker Crop-then-Overlay Helpers

**Feature**: `001-resize-marker-a4`  
**Consumers**: `src/helpers/generateMarkers.ts`, future unit tests  
**Date**: 2026-10-06

## 1. `computeTopLeftCropBox(main, marker) → PageBoundingBox | null`

Computes the pdf-lib bounding box for a visual top-left crop matching the main page size.

### Input

| Name | Shape |
|------|--------|
| `main` | `{ width: number; height: number }` |
| `marker` | `{ width: number; height: number }` |

### Output

- `null` if marker fits (`marker.width <= main.width` **and** `marker.height <= main.height`)
- Otherwise a pdf-lib-compatible box:

```ts
{
  left: number;
  right: number;
  bottom: number;
  top: number;
}
```

### Rules

| Condition | Box |
|-----------|-----|
| Oversized | `left = 0`, `right = main.width`, `top = marker.height`, `bottom = marker.height - main.height` |
| Width oversized, height fits | Same formula; `bottom` may be `0` when heights equal |
| Height oversized, width fits | `right` uses `main.width` only if cropping to main size; if marker width `< main.width`, clamp `right` to `marker.width` and still top-align vertically |

**Clamp rule**: Never request a box outside the marker MediaBox (`0…marker.width`, `0…marker.height`).

### Guarantees

- Top-left visual content of the marker is inside the box; bottom/right overflow is outside.
- No scaling factors; box dimensions in PDF points equal the kept region.

---

## 2. `prepareMarkerPageForOverlay(mainPdfDoc, markerPage, mainPage) → PreparedDraw`

Prepares one marker page for drawing onto one main page.

### Behavior

1. Read `mainSize` / `markerSize` from pages.
2. Call `computeTopLeftCropBox`.
3. If box is `null`: `embedPage(markerPage)` full page.
4. If box is set: `embedPage(markerPage, box)`.
5. Return draw params: `{ embeddedPage, x: 0, y: 0, width: embedded.width, height: embedded.height }`.

### Guarantees

- Silent: no UI side effects, no thrown “crop occurred” errors.
- Does not mutate main page size.

---

## 3. `generateMarkers(mainPdf, markerPdf) → string` (blob URL)

### Existing contract (preserved)

- Throws if either PDF missing: `'Please select both main PDF and marker PDF files.'`
- Returns `URL.createObjectURL` of a PDF blob.

### Extended contract

- Before each draw, marker content is prepared per §2 using the **destination main page** size.
- Result PDF must be suitable for display in the PDF visualizer (`PDFPreview` iframe).
- No additional return payload for “wasCropped”; callers must not require crop metadata for UI.

### Page pairing (incremental)

| Phase | Pairing |
|-------|---------|
| Minimum (bugfix) | Prepare marker page `0` against **each** main page’s size (if main pages differ, crop target follows that page); draw prepared embed on that page |
| FR-007 complete | Pair marker page `i` with main page `i` when both exist; define leftover-page policy separately if counts differ |

---

## 4. PDF visualizer display contract

**Component**: `PDFPreview`  
**Props**: `{ pdfUrl?: string }`

| State | UI |
|-------|-----|
| `pdfUrl` undefined / empty | Placeholder (“No PDF uploaded”) |
| Main uploaded, no output yet | App may pass main PDF URL |
| After successful generate | App MUST pass output blob URL so overlay result is visible |

**App wiring requirement**: After `generateMarkers` resolves, `outputPDFAtom` MUST be set to the returned URL; `App` MUST prefer `output` over main URL when rendering `PDFPreview`.

No crop-specific banners or dialogs in the visualizer (FR-010).

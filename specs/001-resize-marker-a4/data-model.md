# Data Model: Resize Oversized Marker Pages Before Overlay

**Feature**: `001-resize-marker-a4`  
**Date**: 2026-10-06

## Entities

### MainPDF (existing)

| Field | Type | Notes |
|-------|------|-------|
| file | `File` | Uploaded main document |
| url | `string` | Object URL for preview before generate |

**Source**: `src/store/atoms/mainPDFAtom.ts`

### MarkerPDF (existing)

| Field | Type | Notes |
|-------|------|-------|
| file | `File` | Uploaded marker document |
| url | `string` | Object URL for optional marker preview |

**Source**: `src/store/atoms/markerPDFAtom.ts`

### OutputPDF (existing)

| Field | Type | Notes |
|-------|------|-------|
| url | `string` (blob URL) | Generated overlay result shown in PDF visualizer |

**Source**: `src/store/atoms/outputPDFAtom.ts`

### PageSize

Logical size of a PDF page in PDF points.

| Field | Type | Notes |
|-------|------|-------|
| width | `number` | From `PDFPage.getWidth()` |
| height | `number` | From `PDFPage.getHeight()` |

### OverlayPagePair

One main page + one marker page prepared for overlay.

| Field | Type | Notes |
|-------|------|-------|
| mainPageIndex | `number` | Index in main PDF |
| markerPageIndex | `number` | Index in marker PDF (v1 may still use `0` for all pairs until FR-007 fully applied) |
| mainSize | `PageSize` | Crop target |
| markerSize | `PageSize` | Source size |
| isOversized | `boolean` | `marker.width > main.width \|\| marker.height > main.height` |
| cropBox | `TopLeftCropBox \| null` | Present only when oversized |

### TopLeftCropBox

Crop window in **PDF user space** (bottom-left origin) that selects the visual top-left region of the marker page.

| Field | Type | Notes |
|-------|------|-------|
| left | `number` | Always `0` for top-left anchor |
| right | `number` | `mainSize.width` (clamped to marker width if needed) |
| top | `number` | `markerSize.height` |
| bottom | `number` | `markerSize.height - mainSize.height` when taller; else `0` |

**Invariant**: Region is anchored so the kept content is the top-left of the marker page; never measured as “A4 up from bottom-left” without adjusting `bottom`/`top`.

### PreparedMarkerPage

| Field | Type | Notes |
|-------|------|-------|
| embeddedPage | `PDFEmbeddedPage` | Result of `embedPage` (with or without bounding box) |
| drawX | `number` | `0` |
| drawY | `number` | `0` |
| drawWidth | `number` | Embedded width (equals crop/main width when cropped) |
| drawHeight | `number` | Embedded height (equals crop/main height when cropped) |

### OverlayResultDocument

| Field | Type | Notes |
|-------|------|-------|
| pdfBytes / blob URL | binary / `string` | Saved main PDF after all draws; displayed in `PDFPreview` |

## Relationships

```text
MainPDF ──has many──> Main Page (PageSize)
MarkerPDF ──has many──> Marker Page (PageSize)
OverlayPagePair ──links──> Main Page + Marker Page
OverlayPagePair ──may produce──> TopLeftCropBox
TopLeftCropBox + Marker Page ──produce──> PreparedMarkerPage
PreparedMarkerPage ──drawn onto──> Main Page
All main pages ──compose──> OverlayResultDocument ──shown in──> PDF Visualizer (PDFPreview)
```

## Validation Rules

1. Both `MainPDF.file` and `MarkerPDF.file` must be present before generate (existing).
2. `isOversized` is true iff width or height of marker exceeds main for that pair.
3. When `isOversized`, `cropBox` MUST be non-null and top-left anchored as above.
4. When not oversized, `cropBox` is null; embed full marker page.
5. Crop does not change main page `PageSize`.
6. No user-facing validation message for discarded overflow (silent).

## State Transitions

```text
[Idle]
  → upload main / marker
[Ready]
  → Generate
[Generating]
  → per page: detect oversized → optional crop embed → draw
  → save blob URL to OutputPDF
[Previewing]  (PDF visualizer shows OverlayResultDocument)
  → upload/replace files → back to Ready
```

No explicit error state for crop; load/generate errors follow existing reject/console behavior.

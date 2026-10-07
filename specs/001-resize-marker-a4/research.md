# Research: Resize Oversized Marker Pages Before Overlay

**Feature**: `001-resize-marker-a4`  
**Date**: 2026-10-06

## R1 — How to crop a marker page to the main page size from the top-left

**Decision**: Use `pdf-lib` `PDFDocument.embedPage(sourcePage, boundingBox)` with a `PageBoundingBox` that selects the top-left region of the marker page equal to the destination main page’s width/height, then `drawPage` the embedded result onto the main page at `(x: 0, y: 0)`.

**Rationale**:
- Spec requires **crop/window**, not scale-to-fit (clarification session).
- `embedPdf` cannot take a bounding box; `embedPage` can.
- PDF user space is bottom-left origin. A visual top-left crop of size `(targetW, targetH)` on a marker page of size `(markerW, markerH)` is:
  - `left = 0`
  - `right = targetW`
  - `top = markerH`
  - `bottom = markerH - targetH`
- After embed, the embedded page’s height/width equal the crop. Drawing at `(0, 0)` places the crop’s bottom edge on the main page’s bottom edge, so the kept top-left marker content aligns with the main page’s top-left visually.
- This matches FR-003 without inventing a non-PDF “top-left origin” coordinate system.

**Alternatives considered**:
| Alternative | Why rejected |
|-------------|--------------|
| Scale-to-fit (`fit-to-page`) as in deleted `docs/IMPLEMENTATION_PLAN_RESIZE_A4.md` | Explicitly rejected in clarify (Option A crop) |
| `setCropBox` / `setMediaBox` on the marker page alone | Changes page boxes but embedding defaults and draw behavior are easier to control with `embedPage` bounding box; crop-box alone does not fix bottom-left draw misalignment as clearly |
| Render with pdf.js → canvas → image → embed PNG | Heavier, lossy, unnecessary for vector marker content |

## R2 — What is already implemented vs remaining

**Decision**: Treat the current app as a partial baseline; implement crop-before-overlay inside `generateMarkers` (and a small helper), keep existing upload → generate → preview flow.

**Already in place**:
- Upload main/marker PDFs (`MainSettings`, `MarkerSettings`, atoms)
- `loadPdf` + `detectVisibleContentBoundingBoxes` (pdf.js)
- `generateMarkers`: loads both PDFs, embeds marker page `[0]`, draws onto every main page at `(0,0)` with full embedded size
- Result blob URL stored in `outputPDFAtom`
- `PDFPreview` iframe visualizer in `App.tsx` shows `output || mainPdf.url`

**Remaining / incorrect today**:
- No oversized detection against destination main page size
- No top-left crop before embed/draw
- Drawing full oversized marker at `(0,0)` misaligns content (bottom-left origin)
- Multi-page marker pairing is not per main/marker pair (always marker index `0` on all main pages) — improve toward FR-007 when extending overlay loop
- Prior docs claimed `resizeMarker.ts` / `paperSizes.ts` exist; they are **not** in the tree (docs-only / aspirational)

**Rationale**: User stated some code is already implemented; plan must extend, not replace, the working overlay path and visualizer.

## R3 — Crop target size

**Decision**: Target crop width/height = each destination main page’s `getWidth()` / `getHeight()` (not fixed ISO A4 constants).

**Rationale**: Clarification Option B. A3-on-A4 remains the primary demo case because main pages are typically A4.

**Alternatives considered**: Fixed `PAPER_SIZES.A4` constants — rejected in clarify.

## R4 — When to crop

**Decision**: Crop only when marker page width **or** height exceeds the destination main page’s corresponding dimension. If the marker already fits, keep current embed-full-page + draw behavior (no bounding-box crop).

**Rationale**: Matches FR-001/FR-006 and avoids regressing same-size overlays.

## R5 — Displaying the overlay result in a PDF visualizer

**Decision**: Continue using the existing `PDFPreview` component (iframe over a blob URL) as the PDF visualizer. After generate, `Settings` must keep writing the result URL to `outputPDFAtom` so `App` renders the overlayed PDF in the preview pane. No new warning UI when cropping (FR-010).

**Rationale**:
- User requirement: “the overlayed result should be displayed with a pdf visualizer.”
- Wiring already exists: `generateMarkers` → `setOutputPDF` → `<PDFPreview pdfUrl={output\|\|pdf?.url} />`.
- Enhancing preview (e.g. pdf.js canvas renderer) is optional polish; not required for correctness if the iframe shows the generated blob.

**Alternatives considered**:
| Alternative | Why deferred |
|-------------|--------------|
| Replace iframe with full pdf.js page canvas viewer | Nice UX, out of critical path for crop correctness |
| Auto-download only, no in-app preview | Conflicts with user request to display in visualizer |

## R6 — Silent crop / UX

**Decision**: No toast, alert, or modal about discarded overflow. Existing “Generation complete!” alert may remain as today’s generate feedback; it is not a crop warning.

**Rationale**: FR-010.

## R7 — Testing approach

**Decision**: Manual visual validation via the PDF visualizer (primary), plus small pure unit tests for bounding-box math if a test runner is added later. No new test framework is mandated by this plan; current `package.json` has no unit-test script.

**Rationale**: Project today validates visually; SC-005 allows a short visual checklist. Coordinate math can be extracted to a pure function for easy future tests.

## R8 — Relationship to deleted `001-fix-a3-overlay` artifacts

**Decision**: Do not reuse the deleted plan’s scale-to-fit approach or fixed-A4-only crop. Keep useful ideas only: detect oversized pages, crop then overlay, validate in preview.

**Rationale**: Clarifications supersede those docs; specs were removed from the working tree.

# Research: Enable Cut Regions on Marker Overlay

**Feature**: `003-marker-cutting`  
**Date**: 2026-10-06

## R1 — How to produce clear holes in the final PDF

**Decision**: When Enable cut is on and cut rectangles exist, wrap each marker `drawPage` in a pdf-lib **even-odd clip**: outer path = full main page (or marker draw bounds), inner paths = each cut rectangle in main-page PDF coordinates, then `clipEvenOdd` + `drawPage` + restore graphics state.

**Rationale**:
- Clarification: clear hole (main shows through), not opaque white fill.
- Clipping excludes marker paint from hole interiors without modifying the main page content.
- Multiple rectangles = multiple inner paths; even-odd yields the union of holes.
- Uses existing `pdf-lib` operators (`rectangle`, `clipEvenOdd`, `pushGraphicsState` / `popGraphicsState`).

**Alternatives considered**:

| Alternative | Why rejected |
|-------------|--------------|
| Draw white rectangles over marker | Opaque patch; rejected in clarify |
| Edit marker page content streams to delete vectors | Fragile, library-heavy |
| Rasterize marker, erase pixels, embed PNG | Lossy, slower |

## R2 — Coordinate space for WYSIWYG cuts

**Decision**: Store cut rectangles in **main-page PDF points** with bottom-left origin (native PDF). Capture them from the overlay preview stage (which is sized to the main first page) by converting CSS drag geometry through `displayScale`, flipping Y: `pdfY = mainHeight - topPts - heightPts`.

**Rationale**:
- Clarification: WYSIWYG including alignment delta — user draws on the visible composite; holes must match those on-page locations.
- Marker is drawn onto the main page with top-left placement + `offsetAtom` delta; clipping in **main page space** around `drawPage` removes whatever marker ink lands under those screen rectangles, regardless of delta.
- Same region set applies to every main/marker page pair at Generate (spec assumption).

**Alternatives considered**: Store in marker-local coords and inverse-transform by delta — more error-prone; store top-left CSS-only — awkward at Generate.

## R3 — Preview interaction and guides

**Decision**: Extend `OverlayPreview` with pointer handlers when Enable cut is on: mousedown starts draft rect, mousemove updates, mouseup commits if size ≥ minimum (e.g. 3 pt). Render committed (+ draft) rects as CSS boxes: **red outline + translucent red fill** (`rgba(220, 40, 40, 0.25)` or similar). Do **not** punch live holes in the marker raster.

**Rationale**: Clarification for preview guides. Keeps nudge/alignment available via arrow keys; pointer drag is reserved for cuts when Enable cut is on.

**Interaction note**: When Enable cut is on, arrow keys still update delta; drag creates cuts (not pan). When Enable cut is off, drag does nothing for cuts.

## R4 — State atoms

**Decision**:
- `enableCutAtom`: `boolean`, default `false`
- `cutRegionsAtom`: `CutRectangle[]` where each is `{ id, x, y, width, height }` in main-page PDF points (bottom-left origin)
- Clear all → `[]`; file replace (main or marker) → clear regions; toggling Enable cut off keeps the array but skips drawing/application

**Rationale**: Matches FR-002, FR-008, FR-009 and clarify session (toggle off preserves regions).

## R5 — Generate pipeline integration

**Decision**: Extend `generateMarkers(..., options)` to accept `{ enableCut, cutRegions }` (or discrete args). For each page, if `enableCut && cutRegions.length > 0`, apply even-odd clip then existing prepare + top-left + delta `drawPage`; else current behavior unchanged.

**Rationale**: Minimal change to Settings → generateMarkers; progress callback unchanged.

## R6 — Minimum drag size

**Decision**: Discard rectangles with width or height &lt; **3 PDF points** after conversion.

**Rationale**: FR-010 / accidental clicks; simple constant.

## R7 — Dependencies

**Decision**: No new npm packages. Use MUI `Switch` for Enable cut, existing jotai atoms, pdf-lib clip operators, CSS overlays on `OverlayPreview`.

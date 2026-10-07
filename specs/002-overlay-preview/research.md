# Research: Interactive Overlay Preview for Marker Alignment

**Feature**: `002-overlay-preview`  
**Date**: 2026-10-06

## R1 — How to render a fast first-page overlay preview

**Decision**: Use **pdf.js** (already in the app) to render **page 1** of the main PDF and **page 1** of the marker PDF to canvases (or ImageBitmaps). Composite them in an interactive React component: main as the base layer, marker as a positioned overlay layer. Do **not** run full `generateMarkers` for the alignment preview.

**Rationale**:
- Spec requires preview without Generate (FR-009) and under ~2s / ~100ms nudge (SC-001/SC-002).
- Full pdf-lib merge is too heavy for interactive nudging.
- pdf.js is already loaded for `detectVisibleContentBoundingBoxes`; worker is configured in `App.tsx`.
- Render each first page **once** when files change; apply delta via CSS `transform` / absolute positioning on the marker layer so arrow keys do not re-render PDF content.

**Alternatives considered**:

| Alternative | Why rejected |
|-------------|--------------|
| iframe of a generated merge on every nudge | Too slow; violates FR-003 / SC-002 |
| pdf-lib-only preview | No efficient page rasterization for interactive UI |
| Keep static `PDFPreview` iframe for alignment | Spec replaces it for pre-generate alignment (FR-002) |

## R2 — Alignment delta storage and arrow-key mapping

**Decision**: Reuse and wire the existing unused `offsetAtom` (`{ x: number; y: number }`) as the **Alignment Delta** in **PDF points**. Each arrow press changes one axis by **±1 point**. Map keys to **visual** directions that match pdf-lib draw offsets:

| Key | Visual | Delta change (pdf-lib draw space) |
|-----|--------|-----------------------------------|
| → | Right | `x += 1` |
| ← | Left | `x -= 1` |
| ↑ | Up | `y += 1` |
| ↓ | Down | `y -= 1` |

**Rationale**:
- Clarification: 1 point per press.
- pdf-lib `drawPage` uses bottom-left origin; increasing `y` moves content up the page, matching ↑.
- Existing atom avoids a parallel state store; reset to `{0,0}` when either file changes (FR-010).

**Alternatives considered**: Screen-pixel delta converted at Generate — rejected (error-prone with scale); new atom name only — optional rename later, not required.

## R3 — Preview shows full marker; Generate may still crop

**Decision**: Interactive preview always composites the **full** first marker page (no `computeTopLeftCropBox` / `prepareMarkerPageForOverlay` in the preview path). Generate continues to use crop-before-overlay from feature `001-resize-marker-a4`, **then** applies the delta to `drawPage` `x`/`y`.

**Rationale**: Clarification Option B. Document WYSIWYG limits: overflow visible in preview may be cropped away at Generate.

## R4 — Applying delta in `generateMarkers`

**Decision**: Extend `generateMarkers` to accept the current offset (from atom/caller) and set:

```text
drawPage(..., { x: prepared.x + delta.x, y: prepared.y + delta.y, width, height })
```

Same delta for every page pair (spec assumption).

**Rationale**: Minimal change to existing prepare/draw pipeline; preserves crop behavior; satisfies FR-007 / FR-012.

## R5 — Final PDF in a new browser tab

**Decision**: After successful Generate, call `window.open(blobUrl, '_blank')` (or equivalent) so the browser’s PDF viewer opens the result in a **new tab**. Keep the in-app interactive overlay preview mounted; do not swap the right pane to a final-PDF iframe.

**Rationale**: Clarification: keep preview, open viewer in another tab. Existing `outputPDFAtom` may still store the URL for optional reuse; primary presentation is the new tab.

**Alternatives considered**: Replace in-app pane — rejected in clarify; second in-app panel — rejected in favor of browser tab.

**Note**: Popup blockers may block `window.open` if not tied to the Generate click gesture; open the tab from the same user-gesture stack as the Generate button handler (await generate, then open).

## R6 — Replacing `PDFPreview` for alignment

**Decision**: Introduce `OverlayPreview` (name flexible) as the right-hand pane content when alignment is the job. Retire use of static `PDFPreview` iframe for `output || main` as the alignment surface. `PDFPreview` may remain unused or only as a tiny helper; final review is the new tab.

**Rationale**: FR-002 / US4.

## R7 — Focus and keyboard handling

**Decision**: Make the overlay preview container `tabIndex={0}` (or a focusable region). Listen for `keydown` on that element only (or when `document.activeElement` is inside it). Clicking the preview focuses it. Ignore arrow keys when focus is elsewhere (FR-011). Call `preventDefault()` on handled arrows to avoid scrolling.

**Rationale**: Spec focus rules; accessibility-friendly keyboard target.

## R8 — Coordinate scale between preview and document

**Decision**: Store delta in PDF points. Scale preview canvases with a single `scale = displayWidth / mainPageWidth` (fit-to-container). Position marker overlay with `translate(delta.x * scale, -delta.y * scale)` in CSS pixels if the canvas Y axis is top-down—**or** draw both canvases in a shared PDF-like coordinate wrapper so the sign stays consistent. Validate once that ↑ in UI equals `y += 1` in Generate.

**Rationale**: SC-003 requires preview delta ↔ final PDF correspondence; one scale factor avoids dual units.

# Research: Booklet Imposition Workspace

**Feature**: `005-booklet-imposition`  
**Date**: 2026-10-07

## R1 — Sheet size and units

**Decision**:
- Output page size = **A4 landscape** in PDF points:  
  `W = mmToPdfPoints(297)`, `H = mmToPdfPoints(210)` → ≈ `841.89 × 595.28` pt  
  Reuse existing `mmToPdfPoints` / `MM_TO_PT` from Markers.
- User **content height** and **gap** are mm; convert once at layout time.
- Fixed **outer bleed** = **5 mm** on outer edges only (clarification).

**Rationale**: Spec FR-006/008/011; stack already has mm helpers.

**Alternatives considered**: Hard-code 841.89/595.28 without mm helper (rejected — inconsistent with printer compensation).

## R2 — Saddle-stitch page order (short-edge flip)

**Decision**: Pad source page count to a multiple of **4** with blank pages. For `N` padded pages and sheet index `i` (`0 … N/4 − 1`):

| Side | Left slot | Right slot |
|------|-----------|------------|
| Front | `N − 2i` | `2i + 1` |
| Back | `2i + 2` | `N − 2i − 1` |

(1-based page numbers; blanks when padded.)

Because duplex is **short-edge flip** on landscape sheets, the **back** row above already matches the left/right order needed when the sheet is flipped on the short edge (210 mm edge). Document in UI copy: “Print duplex, flip on **short edge**.”

**Rationale**: Clarification Q2; FR-007; SC-002. Classic long-edge booklet would swap back left/right; we lock short-edge.

**Alternatives considered**: Long-edge formula; user-selectable flip (out of scope).

## R3 — Layout geometry (height, gap, clamp)

**Decision** (PDF user space, origin bottom-left):

1. Scale each content page uniformly so **drawn content height** = `contentHeightMm` (clamped).
2. Place two pages horizontally with **gap** `g` mm between facing (inner) edges:  
   `0` = touching, `+` = separate, `−` = overlap by `|g|`.
3. Vertically center the pair on the sheet (or top-align consistently — prefer **vertical center** of the content+bleed block for a balanced booklet sheet).
4. **Outer bleed 5 mm**: for the **left** page, extend fill on left/top/bottom only; for the **right** page, right/top/bottom only. **No bleed on gap-facing sides**.
5. **Fit check**: if `2 * scaledWidth + gap + outerBleeds` exceeds sheet width, or `scaledHeight + vertical outer bleeds` exceeds sheet height (accounting for cross stroke room), **clamp** height and/or gap to the maximum that fits; set `layoutClamped = true` for UI warning. Generate still runs (FR-016).

**Rationale**: Clarifications on bleed, clamp, gap-facing sides.

**Alternatives considered**: Block Generate on overflow (rejected); bleed into gap (rejected).

## R4 — Cutting crosses and outer bleed fill

**Decision**:
- **Crosses**: black L-shaped or + marks at the four corners of the **trim rectangle** spanning both pages + gap (outer content corners), drawn outside or on the trim so they remain visible after fold/cut guidance.
- **Bleed fill**: approximate “extend border pixels” by drawing a thin strip of the page’s edge color **or** by clipping/drawing the page slightly larger and masking: preferred pdf-lib approach = `drawPage` at content size, then for each outer edge draw a bleed band using sampled edge strip via a second `drawPage` with source crop of the edge (if pdf-lib crop supports it) **or** solid fill matching a simple edge sample. Practical v1: **edge-strip redraw** — embed page once; for each outer edge, draw a narrow rectangle filled by stretching the outermost 1–2 pt of page content outward to 5 mm (via additional clipped `drawPage` with scaled source). If edge stretch is too heavy for v1, fall back to **repeating the page inset by −5 mm on outer sides only** with clipping so only the outer band shows (no inward gap bleed).

**Rationale**: FR-010/011/SC-005/006; stay in pdf-lib without new deps.

**Alternatives considered**: Full raster bleed (lossy, slower); no bleed (fails SC-006).

## R5 — Live one-sheet preview

**Decision**:
- Preview shows **one A4 landscape sheet** (default: **sheet 0** / first physical sheet — outer cover + first inner pages).
- Render with **pdf.js** canvases (same stack as `OverlayPreview` / `renderPdfPage`), scaled to fit the preview card; overlay CSS/SVG for gap, crosses, and outer bleed indication.
- Height/gap changes update layout without Generate; preview uses the **same clamp + geometry helpers** as Generate so spacing matches (SC-004).
- Empty state when no PDF loaded (FR-005).

**Rationale**: Clarification Q4; Markers-like live feedback.

**Alternatives considered**: Full booklet gallery (rejected); duplex flip animation (out of scope).

## R6 — State isolation from Markers

**Decision**:
- Separate jotai atoms: `bookletSourcePdfAtom`, `bookletContentHeightMmAtom`, `bookletGapMmAtom` (and optional `bookletOutputPdfAtom`).
- Do **not** reuse `mainPDFAtom` / `markerPDFAtom` / printer compensation / cut regions.
- `generateBooklet` helper is independent of `generateMarkers`.

**Rationale**: FR-014 / US5; clear mental model.

## R7 — UI aesthetic parity with Markers

**Decision** (user request: maintain same aesthetic as Markers section):
- Replace placeholder `BookletWorkspace` with the **same grid composition** as `MarkersWorkspace`:  
  `gridTemplateColumns: { xs: '1fr', md: '340px 1fr' }`, gap `3`.
- **Left column**: settings stack using shared `sectionCardSx` + accent tones + icon headers (same `Section` visual pattern as `Settings.tsx`).
- **Right column**: preview card with `sectionCardSx(accents.preview)`, title styling matching “Overlay preview”.
- Reuse `UploadInput` / `UploadButton`, MUI `TextField` number steps, Generate button + `LinearProgress` patterns from Markers.
- Accents: upload/source → `accents.main`; height/gap → `accents.marker`; Generate → `accents.generate`; preview → `accents.preview`.
- No new visual language, cards-on-cards, or divergent spacing/typography.

**Rationale**: Product continuity across tabs; existing theme/accents already cover booklet tones.

**Alternatives considered**: Distinct booklet-only styling (rejected by user).

## R8 — Dependencies

**Decision**: No new npm packages. pdf-lib for Generate; pdf.js for preview; MUI + jotai + existing accents/theme.

# Research: Final PDF Offset, Rotate, and Skew (Even/Odd Pages)

**Feature**: `004-offset-rotate-skew`  
**Date**: 2026-10-06

## R1 — When to apply printer compensation

**Decision**: Run the existing Generate pipeline first (crop, alignment delta, cut clip + `drawPage`), then apply odd/even printer transforms to each **fully composed** page as a post-pass before `save()`.

**Rationale**:
- Spec: compensation applies to composed final page content (FR-009), not the overlay preview.
- Main page artwork already exists in the loaded document; only transforming the marker would leave the main layer uncompensated.
- Post-pass keeps cut/crop/delta logic unchanged.

**Alternatives considered**:

| Alternative | Why rejected |
|-------------|--------------|
| Transform only marker `drawPage` | Leaves main content unshifted; wrong for printer registration |
| Transform inside OverlayPreview | Explicitly out of scope (FR-007) |
| Ask user to re-upload transformed PDFs | Defeats the feature |

## R2 — How to transform composed page content with fixed size + clip

**Decision**: After composition, for each page with a non-identity transform:
1. `embedPage` the current page into the same document (Form XObject snapshot of composed content).
2. Clear/replace that page’s content stream (or draw onto a fresh page of identical size swapped in).
3. `pushGraphicsState` → clip to full page rectangle → apply CTM for offset→rotation→skew → `drawPage` embedded snapshot at identity placement under that CTM → `popGraphicsState`.
4. Page width/height unchanged; clip cuts off overflow (FR-011).

Practical pdf-lib approach: build an **output** `PDFDocument`, for each source page embed + `addPage([w,h])` + clip + transformed `drawPage`, then return the output bytes. Avoids fighting in-place content-stream clearing.

**Rationale**: Clean separation; media box stable; clipping is explicit.

**Alternatives considered**: Mutate CTM at start of each page before overlay (cannot transform pre-existing main content already painted); rasterize pages (lossy).

## R3 — Units and coordinate mapping

**Decision**:
- `MM_TO_PT = 72 / 25.4`
- `offsetX_pt = offsetX_mm * MM_TO_PT` (+X right)
- `offsetY_pt = -offsetY_mm * MM_TO_PT` (spec: negative offsetY moves content **up**; PDF +y is up)
- Rotation: `θ_rad = rotation_deg * π/180`; positive = **counter-clockwise** about top center `(w/2, h)`
- Skew: `skew_pt = skew_mm * MM_TO_PT`; shear keeps top fixed, bottom shifts by `skew_pt` in x (positive → bottom right)

**Skew matrix** (PDF user space, top at `y = h`):

```text
s = skew_pt / h
x' = x - s*y + s*h
y' = y
→ [ 1, 0, -s, 1, s*h, 0 ]
```

**Rotation about top center**: translate `(-w/2, -h)` → rotate `θ` CCW → translate `(w/2, h)`.

**Composite order** (FR-012): apply offset, then rotation, then skew to content ≡ CTM multiply `M = M_skew · M_rot · M_offset` (column-vector convention; rightmost applied first).

## R4 — Odd / even selection

**Decision**: 1-based page index `n = i + 1`; odd settings when `n % 2 === 1`, even when `n % 2 === 0`.

**Rationale**: Matches spec edge case and FR-006.

## R5 — State and UI

**Decision**:
- One jotai atom (or pair) holding `{ odd: PageTransform, even: PageTransform }` where `PageTransform = { offsetXMm, offsetYMm, rotationDeg, skewMm }`, all default `0`.
- Do **not** reuse `offsetAtom` (that is marker alignment delta in PDF points).
- Settings UI: new “Printer compensation” section with Odd / Even field groups; MUI `TextField` `type="number"` with `step` allowing fractions (e.g. `0.1`).
- Pass transforms into `generateMarkers`; OverlayPreview ignores them.

**Rationale**: Avoid name collision; FR-007 / FR-013; session-only defaults (assumption).

## R6 — Identity short-circuit

**Decision**: If all four values for a page group are `0`, skip transform for those pages (draw embedded 1:1 without CTM) for speed and bit-identical behavior vs today when both groups are zero.

**Rationale**: SC zero-default acceptance; avoids unnecessary embed round-trips when possible. When any page needs a transform, still prefer a single output-doc post-pass for consistency.

## R7 — Dependencies

**Decision**: No new npm packages. Use pdf-lib `embedPage`, `drawPage`, `pushOperators` (`pushGraphicsState`, `rectangle`, `clip`, `endPath`, `concatTransformationMatrix`, `popGraphicsState`), MUI inputs, jotai.

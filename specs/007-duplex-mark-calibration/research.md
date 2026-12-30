# Research: Duplex Mark Registration Calibration

**Feature**: `007-duplex-mark-calibration`  
**Date**: 2026-10-08

## R1 — Physical coordinates vs pixel deltas

**Decision**: Detect marks, map into **sheet millimeters** with origin at **paper top-left**, then fit transforms. Never subtract raw Front/Back pixel grids.

**Rationale**: Spec FR-005/FR-017; scanner bed margins and differing crop made 006 relative pixel logic “way off.” Industry duplex registration (Xerox SIQA / Canon guide-sheet flows) likewise measures marks in a physical frame.

**Alternatives considered**: Image-border as page (rejected); pure front-vs-back pixel mean delta without sheet frame (rejected — failed in 006).

## R2 — Mark layout and shape

**Decision**:
- **3×3 grid** of nine marks (clarify).
- Symmetric high-contrast **filled circle + thin ring** (or crosshair through center) — layout identity by grid index `r,c` / `M00`…`M22`, not OCR.
- Intended positions: uniform inset from edges (e.g. 15 mm) and equal spacing in between, computed from page width/height mm.

**Rationale**: Enough points for offset/rotation + RMS; circles are easy to centroid on clean scans without OpenCV.

**Alternatives considered**: 4 corners only (rejected); 4×4 (heavier); QR/ArUco (deps / area).

## R3 — Sheet frame from flatbed scans

**Decision**:
1. Downsample large images (max edge ~1600–2000 px).
2. Find the paper as the largest bright rectangle (threshold + bounding box of the dominant light component), axis-aligned assumption for flatbed.
3. Origin = top-left of that rectangle in image space; +X along top edge; +Y down.
4. Scale: prefer `pageWidthMm / paperWidthPx` and `pageHeightMm / paperHeightPx` (allow slight anisotropy for display but use average or X for isotropic mm if nearly equal); refine using mean spacing of detected marks vs intended spacing when ≥7 marks found.
5. Do **not** trust file DPI alone.

**Rationale**: FR-017; scanners often include bed margin.

**Alternatives considered**: Assume full-bleed image = page (fails with margins); OpenCV contour approx (unnecessary for axis-aligned scans).

## R4 — Flip normalization and correspondence

**Decision**: After detecting marks in each scan’s sheet frame, reorder/remap back mark IDs for `long-edge` vs `short-edge` so index `i` is the same physical sheet location as front `i` (through-sheet pairing). User-selected flip is authoritative.

**Rationale**: FR-016/FR-018.

## R5 — Side transforms and back correction

**Decision**:
1. For each side, with ≥7 paired intended↔measured points, fit **rigid** transform in sheet mm: translation `(tx, ty)` and rotation `θ` about **top-left** (0,0). (Procrustes with TL-constrained rotation, or linearize: estimate `θ` from vectors, then `t`.)
2. Let `F` = front intended→measured, `B` = back intended→measured.
3. Desired: after correcting back artwork in intended space, measured back matches measured front → conceptually `C = B⁻¹ ∘ F`.
4. Express `C` as even-page `offsetXMm, offsetYMm, rotationDeg` about TL (same sign conventions as UI: +X right, +Y down, +θ CCW).
5. Set odd offset/rotation to **0** (front baseline — do not apply `F⁻¹` to front).
6. Compute RMS residual of the offset+rotation model on back-vs-front mark agreement after applying `C` in measurement space; fail if RMS > **1.0 mm**.
7. Clamp even offset to ±**10** mm, rotation to ±**3°**; warn if clamped.

**Rationale**: Spec FR-006/019/020/022; clarify answers; matches “overlap front” without moving front content.

**Alternatives considered**: Absolute both-sides vs ideal (superseded); even-only `B⁻¹` ignoring front print error (weaker overlap); full affine/scale (out of scope — fail via RMS).

## R6 — Generate CTM pivot change

**Decision**: Change `buildPageTransformMatrix` so rotation pivots at **top-left** `(0, h)` in PDF space (page TL), for **both** odd and even, order still offset → rotation → skew. Update Settings tooltips/copy from “top-center” to “top-left”.

**Rationale**: FR-021; avoid dual pivot semantics. Calibration sets odd=0 so odd pivot change is low risk; manual odd rotation becomes TL-consistent.

**Alternatives considered**: Even-only TL pivot (confusing); convert TL measurement to top-center CTM (error-prone).

## R7 — Relationship to 006 code

**Decision**: Reuse dialog/panel entry points and page-size helper where possible; **delete or replace** 006 relative pixel analysis (`estimateRelativeBackVsFront` pixel mean, 4-corner-only PDF). Feature docs live under `007-*`; `006` marked superseded in spec assumptions.

**Rationale**: One product behavior; avoid two competing calibrators.

## R8 — Detection stack (no new packages)

**Decision**: Canvas `ImageData` → grayscale → threshold → connected components → circularity/area filter → centroid; assign to nearest intended grid slot in sheet mm after rough frame; require ≥7 assignments; subpixel optional via intensity-weighted centroid.

**Rationale**: Package gate; flatbed contrast is high.

## R9 — Validation fixtures

**Decision**: Generate synthetic sheet-mm scans (render intended marks, apply known back `tx,ty,θ`, rasterize with optional bed margin) for quickstart SC-003 (±0.5 mm / ±0.3° recovery).

**Rationale**: No printer required for developer acceptance of the math path.

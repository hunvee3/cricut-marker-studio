# Research: Printer Calibration

**Feature**: `006-printer-calibration`  
**Date**: 2026-10-08

## R1 — Where calibration lives in the product

**Decision**: Entry control inside existing `PrinterCompensationPanel` (collapsed “Printer compensation” section). Opens a modal/stepper (`PrinterCalibrationDialog`). Does not create a new top-level workspace tab.

**Rationale**: Spec FR-001; compensation is already the duplex-alignment control surface; keeps Generate wiring on `printerTransformAtom` unchanged.

**Alternatives considered**:

| Alternative | Why rejected |
|-------------|--------------|
| Separate Markers tab | Extra navigation; duplicates compensation context |
| Auto-run on every Generate | Spec requires explicit print/upload/apply |

## R2 — Mark design and detection stack (no new packages)

**Decision**:
- **Marks**: High-contrast black fiducials at known positions (four near-corner targets + optional center/cross), with side-distinct labeling (e.g. “FRONT” / “BACK” text) for human verification. Geometry defined in mm from page edges, derived from page width/height.
- **Detection**: Browser `createImageBitmap` / canvas `ImageData`, grayscale + adaptive threshold, blob/centroid or cross-peak localization, then **4-point perspective** to page plane, then compare detected mark centroids to ideal positions to estimate rigid **2D pose** (translation + rotation). Pure TypeScript helpers — no OpenCV.js / jsQR dependency for v1.
- **Fail closed**: If fewer than the required marks are found, or residual error after fit exceeds a threshold, return a typed failure (no proposed values).

**Rationale**: Spec requires local analysis and phone/scanner photos; perspective correction is mandatory for phone capture; package gate matches `004`.

**Alternatives considered**:

| Alternative | Why rejected |
|-------------|--------------|
| OpenCV.js / wasm | Large download; constitution/package preference |
| Relative-only back-vs-front without ideal | Clarification chose absolute per-side vs ideal |
| QR/ArUco only | Heavier decode deps; custom fiducials enough for pose |

## R3 — Mapping measured pose → compensation values

**Decision**:
1. For each side, after warping to page coordinates, fit a rigid transform of detected marks vs ideal marks → `(dxMm, dyMm, rotationDeg)` meaning **how far printed content landed relative to ideal** (same sign conventions as compensation UI: +X right, +Y down, +rotation CCW about top-center for reporting; measurement may use page-center fit then convert).
2. **Proposed compensation** = **inverse** of measured print deviation so Generate’s CTM counters the printer:  
   `offsetXMm = -dxMm`, `offsetYMm = -dyMm`, `rotationDeg = -rotationDegMeasured` (then convert to top-center pivot equivalence if the fit used a different pivot — document in helper; prefer fitting rotation about top-center to match `pageTransformMatrix`).
3. Front → `odd`, Back → `even`. `skewMm` left unchanged on apply.
4. Both sides always receive absolute proposals (clarification C).

**Rationale**: Aligns with `004` CTM semantics; absolute both-sides clarification; FR-006/FR-008.

**Alternatives considered**: Correct even only (rejected in clarify); split halfway (rejected).

## R4 — Clamp ranges

**Decision**: Practical caps for proposed (and displayed) values:

| Control | Clamp |
|---------|-------|
| `offsetXMm`, `offsetYMm` | ±15 mm |
| `rotationDeg` | ±5 ° |

If raw inverse exceeds a cap, clamp that component, set `wasClamped: true`, still allow Apply (FR-015). Manual fields after apply remain unclamped by calibration UI (existing TextFields have no max) — clamp applies to **calibration proposals only**.

**Rationale**: Covers typical home-printer duplex error; extreme values usually mean bad capture; warning + capped apply matches clarification B.

## R5 — Project page size source

**Decision**: Calibration PDF page size = width/height of the **current Markers main PDF page** (same dimensions Generate composes onto). If no main PDF is loaded / size unknown, disable starting calibration with a clear message (spec assumption).

**Rationale**: Clarification A — match project final page size; Markers already derives size from the loaded document.

**Alternatives considered**: Fixed A4 (rejected); independent size picker (rejected).

## R6 — Long-edge vs short-edge flip and back-page layout

**Decision**:
- User selects `FlipStyle = 'long-edge' | 'short-edge'` before print.
- Calibration PDF is **2 pages**: page 1 = Front (odd), page 2 = Back (even).
- Back page content is oriented so that after the user flips the sheet on the chosen edge (manual or auto duplex), marks read upright when scanning each side separately.
  - **Long-edge** (typical portrait duplex): back rotated 180° relative to short-edge tumble layout as needed for the physical flip — implement against a single documented flip diagram in the contract.
- Analysis does **not** re-interpret flip from images; it uses the stored selection only for any back-side coordinate mirroring required when mapping scanned back to page space (if the back PDF was pre-rotated for print, undo that known rotation before pose fit).

**Rationale**: Clarification C; wrong flip geometry invalidates mm measurements.

## R7 — Upload slots and formats

**Decision**: Two required file inputs labeled Front and Back. Accept `image/jpeg`, `image/png`, `image/webp` (and browser-decodable aliases). Slot labels are authoritative (clarification B). No auto-swap.

**Rationale**: FR-003/FR-004; predictable tests.

## R8 — Apply / cancel semantics

**Decision**:
- Analysis produces a **proposal** object only.
- **Apply** writes `odd.offsetXMm/YMm/rotationDeg` and `even.*` from proposal; preserves existing `odd.skewMm` and `even.skewMm`.
- **Cancel / dismiss** discards proposal and uploads; atom unchanged.
- Re-run allowed anytime; new Apply replaces prior calibration-driven offset/rotation.

**Rationale**: FR-007–FR-010, FR-014.

## R9 — Delivery of printable page

**Decision**: Generate calibration PDF with pdf-lib → `Blob` → open in new tab and/or download (same pattern as Markers Generate `window.open` / save). User prints via browser print dialog with duplex matching selected flip.

**Rationale**: Existing app pattern; no OS print API required.

## R10 — Synthetic fixtures for validation without a printer

**Decision**: Quickstart includes (1) physical optional path and (2) **synthetic** path: render ideal calibration page to canvas, apply known affine shift/rotation, export PNG into slots, expect proposals ≈ inverse within tolerance.

**Rationale**: SC-002/SC-003 verifiable in CI-less manual runs; no printer required for developer acceptance.

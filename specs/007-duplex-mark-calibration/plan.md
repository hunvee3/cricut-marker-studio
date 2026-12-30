# Implementation Plan: Duplex Mark Registration Calibration

**Branch**: `007-duplex-mark-calibration` | **Date**: 2026-10-08 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/007-duplex-mark-calibration/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Replace the exploratory `006` pixel-delta calibration with a **registration-mark / physical-coordinate** system: print a **3×3 mark** duplex sheet, upload **flatbed scans**, detect marks in a **sheet top-left millimeter frame**, fit offset+rotation (front baseline), propose **even-only** compensation (odd → 0), fail closed on poor residuals, clamp ±10 mm / ±3°, and apply via existing `printerTransformAtom` with Generate rotation about **top-left** (updating the prior top-center pivot).

## Technical Context

**Language/Version**: TypeScript ~5.9, React 19

**Primary Dependencies**: Vite 7, MUI 7, Jotai 2, pdf-lib 1.17; Canvas / `createImageBitmap` for scan analysis — **no new packages** (no OpenCV.js)

**Storage**: N/A (session jotai + in-memory File/ImageBitmap)

**Testing**: Manual validation via [quickstart.md](./quickstart.md); synthetic scan fixtures for SC-003

**Target Platform**: Modern desktop browsers

**Project Type**: Single-page web application (Vite + React)

**Performance Goals**: Analyze two typical A4 scans (≤ ~300 DPI effective after downsample) in under ~5s on a mid-range laptop

**Constraints**:
- Spec clarifications: 3×3 marks; TL origin; front baseline; even-only; TL rotation pivot; RMS ≤ 1.0 mm; ≥7/9 marks; clamp ±10 mm / ±3°; scans not phones
- Supersedes product behavior of `006-printer-calibration`
- Map correction into offset + rotation only (no auto scale/skew)
- Prefer reusing/adapting `PrinterCalibrationDialog` / compensation panel entry from 006 rather than a second UI surface

**Scale/Scope**: Mark layout + PDF builder + sheet-frame + detect/fit/propose helpers + TL pivot change in `pageTransformMatrix` + dialog/review UX (residuals)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Constitution file is still the Spec Kit placeholder. Practical gates:

| Gate | Status |
|------|--------|
| Extend existing SPA; no new packages | Pass |
| Honor clarifications (3×3, TL, front baseline, fail-closed, clamps) | Pass |
| Keep OverlayPreview free of printer compensation | Pass |
| Supersede 006 measurement model without abandoning compensation atom | Pass |

**Post-Phase 1 re-check**: Design is helpers + dialog + CTM pivot change. No unjustified complexity. Complexity Tracking empty.

## Project Structure

### Documentation (this feature)

```text
specs/007-duplex-mark-calibration/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── duplex-mark-calibration-contract.md
└── tasks.md             # /speckit-tasks (not created here)
```

### Source Code (repository root)

```text
src/
├── components/molecules/
│   ├── PrinterCompensationPanel.tsx    # Calibrate entry (reuse/adapt from 006)
│   └── PrinterCalibrationDialog.tsx    # Rewrite steps + residual review
├── helpers/
│   ├── registrationMarks.ts            # NEW: 3×3 ideal layout (mm from TL)
│   ├── buildCalibrationPdf.ts          # REPLACE/rewrite: 9-mark duplex PDF
│   ├── detectSheetFrame.ts             # NEW: paper TL + scale (mm/px)
│   ├── detectRegistrationMarks.ts      # NEW: find/ID marks in sheet mm
│   ├── fitSidePrintTransform.ts        # NEW: intended→measured offset+rot (TL)
│   ├── proposeBackCompensation.ts      # NEW: C≈B⁻¹∘F → even; odd=0; clamp; RMS
│   ├── applyCalibrationProposal.ts     # Adapt: write atom
│   ├── resolveCalibrationPageSize.ts   # Reuse from 006 if present
│   ├── pageTransformMatrix.ts          # CHANGE: rotation pivot → top-left
│   └── mmToPdfPoints.ts                # Existing
└── store/atoms/printerTransformAtom.ts # Existing; Apply target
```

**Structure Decision**: Single Vite React app. Prefer rewriting 006 calibration helpers/UI in place under the same component names where possible; remove obsolete pixel-delta relative logic.

## Implementation Outline (for `/speckit-tasks`)

1. Define 3×3 `registrationMarks` + `buildCalibrationPdf` (flip-aware back).
2. Change `buildPageTransformMatrix` rotation pivot to **top-left** (odd+even for consistency).
3. Implement sheet frame + mark detection + side fit + `proposeBackCompensation` (fail/clamp rules).
4. Wire dialog: flip → print → upload scans → analyze → residual review → Apply.
5. Synthetic fixtures + quickstart validation (SC-003 recovery tolerances).

## Complexity Tracking

> No constitution violations requiring justification.

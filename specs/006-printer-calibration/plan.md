# Implementation Plan: Printer Calibration

**Branch**: `006-printer-calibration` | **Date**: 2026-10-08 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/006-printer-calibration/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Add a **guided printer calibration** flow inside the existing **Printer compensation** section: user selects **long-edge / short-edge** flip, prints a **duplex calibration PDF** at the project’s final page size, uploads **Front** and **Back** images into labeled slots, runs **local mark analysis** to estimate each side’s absolute offset/rotation versus the ideal page, then **reviews and applies** clamped proposals into `printerTransformAtom` (odd/even offset + rotation; skew unchanged). Generate continues to consume compensation unchanged.

## Technical Context

**Language/Version**: TypeScript ~5.9, React 19

**Primary Dependencies**: Vite 7, MUI 7, Jotai 2, pdf-lib 1.17 (calibration PDF); browser Canvas / `createImageBitmap` for analysis — **no new packages** unless Phase 0 research proves pure-TS detection insufficient (track in Complexity)

**Storage**: N/A (session jotai state + in-memory `File` / `ImageBitmap`; uploads not persisted across reloads)

**Testing**: Manual validation via [quickstart.md](./quickstart.md); no unit-test runner in `package.json` (pure helpers are unit-testable later if a runner is added)

**Target Platform**: Modern desktop browsers

**Project Type**: Single-page web application (Vite + React)

**Performance Goals**: Analysis of two typical phone/scanner images completes in under ~5s on a mid-range laptop; print PDF generation is a small 2-page pdf-lib doc

**Constraints**:
- Extends `PrinterCompensationPanel` / `printerTransformAtom` from `004-offset-rotate-skew`
- Absolute per-side placement (front→odd, back→even); apply overwrites offset/rotation only
- Clamp + warn on out-of-range proposals; never silent uncapped apply
- Flip style chosen before print; analysis must use the same choice
- Page size = Markers project final page size (loaded main PDF page dimensions)
- Overlay preview still does not simulate printer compensation
- Fail closed on mark detection (no partial/guess apply)

**Scale/Scope**: Calibration dialog/stepper + calibration PDF helper + image analysis helpers + apply into existing atom; Generate path unchanged except reading already-updated atom

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Constitution file is still the Spec Kit placeholder. Practical gates (aligned with `004` / `005`):

| Gate | Status |
|------|--------|
| Extend existing SPA; prefer no new packages | Pass (Canvas + pdf-lib; see research R2) |
| Honor clarifications (absolute both sides, clamp+warn, flip choice, page size, labeled slots) | Pass |
| Keep preview / marker delta separate from printer compensation | Pass |
| Reuse `printerTransformAtom` sign conventions and Generate post-pass | Pass |
| Session-only; no multi-printer profiles | Pass |

**Post-Phase 1 re-check**: Design is dialog + pure helpers + atom apply. No unjustified complexity. Complexity Tracking empty unless OpenCV/wasm is later justified.

## Project Structure

### Documentation (this feature)

```text
specs/006-printer-calibration/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── printer-calibration-contract.md
└── tasks.md             # /speckit-tasks (not created here)
```

### Source Code (repository root)

```text
src/
├── components/
│   ├── molecules/
│   │   ├── PrinterCompensationPanel.tsx   # Entry: “Calibrate…” opens flow
│   │   └── PrinterCalibrationDialog.tsx   # NEW: flip → print → upload → analyze → apply
│   └── organisms/
│       └── Settings.tsx                   # Unchanged wire except panel
├── helpers/
│   ├── buildCalibrationPdf.ts             # NEW: 2-page mark PDF (page size + flip)
│   ├── calibrationMarks.ts                # NEW: ideal mark geometry in mm/pt
│   ├── analyzeCalibrationImage.ts         # NEW: detect marks → pose vs ideal
│   ├── proposePrinterCompensation.ts      # NEW: pose → PageTransform + clamp
│   ├── mmToPdfPoints.ts                   # Existing
│   └── pageTransformMatrix.ts             # Existing (sign/order reference)
└── store/atoms/
    └── printerTransformAtom.ts            # Existing; apply writes odd/even offset/rotation
```

**Structure Decision**: Single Vite React app. Feature = UI flow in compensation panel + pure helpers for PDF/marks/analysis + write to existing compensation atom. No Generate pipeline changes beyond using updated atom values.

## Implementation Outline (for `/speckit-tasks`)

1. Define mark layout + flip-aware back-page orientation (`calibrationMarks`, `buildCalibrationPdf`).
2. Add clamp limits + `proposePrinterCompensation` (pose → inverse offsets/rotation; skew untouched).
3. Implement `analyzeCalibrationImage` (perspective normalize + mark detection; fail closed).
4. Build `PrinterCalibrationDialog` steps: flip → print/download PDF → Front/Back upload → analyze → review/apply/cancel.
5. Wire entry from `PrinterCompensationPanel`; on Apply merge into `printerTransformAtom`.
6. Validate [quickstart.md](./quickstart.md) scenarios (synthetic fixtures where physical print unavailable).

## Complexity Tracking

> No constitution violations requiring justification.

# Implementation Plan: Final PDF Offset, Rotate, and Skew (Even/Odd Pages)

**Branch**: `004-offset-rotate-skew` | **Date**: 2026-10-06 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/004-offset-rotate-skew/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Add **printer compensation** controls (offsetX/Y in mm, rotation in degrees, skew in mm) separately for **odd** and **even** pages of the **final generated PDF**. Transforms apply **after** overlay composition (crop, marker delta, cuts), keep page size fixed, **clip** overflow, use order **offset → rotation (top-center, +CCW) → skew (top fixed)**. Overlay preview does **not** show these transforms.

## Technical Context

**Language/Version**: TypeScript ~5.9, React 19

**Primary Dependencies**: Vite 7, MUI 7, Jotai 2, pdf-lib 1.17, pdfjs-dist 5.4 (no new packages)

**Storage**: N/A (in-browser Files, jotai atoms; session-only defaults)

**Testing**: Manual validation via [quickstart.md](./quickstart.md); no unit-test runner in `package.json`

**Target Platform**: Modern desktop browsers

**Project Type**: Single-page web application (Vite + React)

**Performance Goals**: Generate overhead dominated by existing embed/draw; post-pass one `embedPage` + redraw per page is acceptable for typical PnP page counts

**Constraints**:
- Final PDF only — never OverlayPreview
- Fixed page size; clip overflow
- Odd/even independent; fractional mm/degrees
- Transform order: offset → rotation → skew
- Do not overload `offsetAtom` (marker alignment)

**Scale/Scope**: Atom + Settings UI section + mm/matrix helpers + Generate post-pass; existing crop/delta/cut unchanged

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Constitution file is still the Spec Kit placeholder. Practical gates:

| Gate | Status |
|------|--------|
| Extend existing SPA; no new packages | Pass |
| Honor clarifications (clip, +CCW, order, fractions) | Pass |
| Keep preview / marker delta separate from printer compensation | Pass |
| Prefer pdf-lib CTM + clip over rasterization | Pass |

**Post-Phase 1 re-check**: Design uses jotai transform atom, pure helpers, Generate post-pass output doc. No unjustified complexity. Complexity Tracking empty.

## Project Structure

### Documentation (this feature)

```text
specs/004-offset-rotate-skew/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── printer-compensation-contract.md
└── tasks.md             # /speckit-tasks (not created here)
```

### Source Code (repository root)

```text
src/
├── components/
│   └── organisms/
│       └── Settings.tsx              # Printer compensation Odd/Even fields
├── helpers/
│   ├── generateMarkers.ts            # Post-pass after compose; odd/even CTM
│   ├── mmToPdfPoints.ts              # NEW: mm → PDF points
│   ├── pageTransformMatrix.ts        # NEW: build CTM (offset→rot→skew)
│   └── applyPagePrinterTransform.ts  # NEW: embed+clip+draw helper (optional)
└── store/atoms/
    ├── printerTransformAtom.ts       # NEW: { odd, even } PageTransform
    └── offsetAtom.ts                 # Unchanged — marker alignment delta
```

**Structure Decision**: Single Vite React app. Feature = settings + atom + Generate post-pass. Preview untouched.

## Implementation Outline (for `/speckit-tasks`)

1. Add `PageTransform` type + `printerTransformAtom` (odd/even, defaults 0).
2. Add mm→pt and CTM helpers per [research.md](./research.md) R3.
3. Settings: Odd/Even numeric fields (fractional step); wire atom; do not touch OverlayPreview.
4. Extend `generateMarkers` to accept printer transforms; after composition, emit output pages with clip + CTM when non-zero.
5. Validate [quickstart.md](./quickstart.md) scenarios.

## Complexity Tracking

> No constitution violations requiring justification.

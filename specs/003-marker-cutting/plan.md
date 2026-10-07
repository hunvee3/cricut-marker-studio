# Implementation Plan: Enable Cut Regions on Marker Overlay

**Branch**: `003-marker-cutting` | **Date**: 2026-10-06 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/003-marker-cutting/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Add an **Enable cut** toggle so users can draw one or more rectangles on the overlay preview. At Generate, marker paint inside those rectangles is omitted via pdf-lib **even-odd clipping**, producing **clear holes** (main PDF shows through)—not white fills. Cuts are **WYSIWYG** with alignment delta: regions are stored in main-page PDF points; preview shows red outline + translucent red fill without live-punching the marker raster.

## Technical Context

**Language/Version**: TypeScript ~5.9, React 19

**Primary Dependencies**: Vite 7, MUI 7, Jotai 2, pdf-lib 1.17, pdfjs-dist 5.4 (no new packages)

**Storage**: N/A (in-browser Files, jotai atoms)

**Testing**: Manual validation via [quickstart.md](./quickstart.md); no unit-test runner in `package.json`

**Target Platform**: Modern desktop browsers

**Project Type**: Single-page web application (Vite + React)

**Performance Goals**: Drag feedback at interactive frame rates; Generate clip overhead negligible vs existing embed/draw

**Constraints**:
- Clear holes only (no opaque white patches)
- WYSIWYG with `offsetAtom` delta; clip in main-page space around `drawPage`
- Preview guides = red stroke + translucent fill; marker ink visible until Generate
- Min committed size ≥ 3 PDF points; Clear all + file replace clear regions
- Toggle off: no new draws, Generate ignores regions; region array retained

**Scale/Scope**: Two atoms + Settings toggle/Clear + OverlayPreview pointer/guides + `generateMarkers` clip path; reuse crop + delta pipeline

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Constitution file is still the Spec Kit placeholder. Practical gates:

| Gate | Status |
|------|--------|
| Extend existing SPA; no new framework/packages | Pass |
| Honor clarifications (clear hole, WYSIWYG, red translucent guides) | Pass |
| Keep crop + delta Generate path; cut is additive clip | Pass |
| Prefer simple even-odd clip over content-stream editing | Pass |

**Post-Phase 1 re-check**: Design stays in existing stack (`enableCutAtom`, `cutRegionsAtom`, OverlayPreview drag, pdf-lib clip). No unjustified complexity. Complexity Tracking empty.

## Project Structure

### Documentation (this feature)

```text
specs/003-marker-cutting/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── marker-cut-contract.md
└── tasks.md             # /speckit-tasks (not created here)
```

### Source Code (repository root)

```text
src/
├── App.tsx
├── components/
│   ├── molecules/
│   │   └── OverlayPreview.tsx    # Pointer drag + red guides when Enable cut
│   └── organisms/
│       ├── MainSettings.tsx      # Enable cut Switch + Clear all
│       └── Settings.tsx          # Pass enableCut + cutRegions into generate
├── helpers/
│   ├── generateMarkers.ts        # even-odd clip around drawPage when cuts apply
│   ├── markerPreviewPosition.ts  # Unchanged top-left CSS placement
│   └── prepareMarkerPageForOverlay.ts
└── store/atoms/
    ├── enableCutAtom.ts          # NEW boolean
    ├── cutRegionsAtom.ts         # NEW CutRectangle[]
    ├── offsetAtom.ts
    ├── mainPDFAtom.ts
    └── markerPDFAtom.ts
```

**Structure Decision**: Single Vite React app. Feature = atoms + preview interaction + Generate clip. No backend.

## Implementation Outline (for `/speckit-tasks`)

1. Add `enableCutAtom` / `cutRegionsAtom`; wire Enable cut Switch + Clear all in settings UI.
2. Extend `OverlayPreview`: when Enable cut on, drag-to-rect (CSS→PDF pts), render red translucent guides; keep arrow-key delta.
3. Clear `cutRegionsAtom` on main/marker file replace; discard commits with w/h &lt; 3 pt.
4. Extend `generateMarkers` with `{ enableCut, cutRegions }`; even-odd clip then existing top-left + delta `drawPage`.
5. Validate [quickstart.md](./quickstart.md) V1–V5.

## Complexity Tracking

> No constitution violations requiring justification.

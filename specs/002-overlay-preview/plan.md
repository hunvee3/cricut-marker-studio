# Implementation Plan: Interactive Overlay Preview for Marker Alignment

**Branch**: `002-overlay-preview` | **Date**: 2026-10-06 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/002-overlay-preview/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Replace the static in-app PDF iframe as the alignment tool with a **fast, interactive first-page overlay preview** (main page 1 + full marker page 1). Users nudge the marker with arrow keys (**1 PDF point** per press) to build an alignment delta stored in `offsetAtom`. **Generate** applies that delta on top of the existing crop-then-overlay pipeline and opens the final PDF in a **new browser tab**, while the interactive preview stays in the app.

## Technical Context

**Language/Version**: TypeScript ~5.9, React 19

**Primary Dependencies**: Vite 7, MUI 7, Jotai 2, pdf-lib 1.17, pdfjs-dist 5.4 (no new packages required)

**Storage**: N/A (in-browser Files, jotai atoms, blob URLs)

**Testing**: Manual validation via [quickstart.md](./quickstart.md); no unit-test runner in `package.json`

**Target Platform**: Modern desktop browsers

**Project Type**: Single-page web application (Vite + React)

**Performance Goals**: First-page overlay ready &lt; 2s after both uploads; arrow nudges &lt; 100ms perceived (transform-only marker layer)

**Constraints**:
- Preview = page 1 only; full marker (no Generate crop in preview)
- Delta in PDF points; ±1 per arrow key; focus-gated
- Final PDF opens in new tab; in-app preview persists
- Reuse existing generate/crop helpers; wire unused `offsetAtom`

**Scale/Scope**: New overlay preview component + App/Settings wiring + `generateMarkers` delta argument; retire static iframe for alignment

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Constitution file is still the Spec Kit placeholder. Practical gates:

| Gate | Status |
|------|--------|
| Extend existing SPA helpers/atoms; no new framework | Pass |
| Honor clarifications (new tab, full marker preview, 1pt step) | Pass |
| Keep Generate crop pipeline; delta applied at draw | Pass |
| Prefer transform-based nudges for speed | Pass |

**Post-Phase 1 re-check**: Design stays within existing stack and contracts; no unjustified complexity. Complexity Tracking empty.

## Project Structure

### Documentation (this feature)

```text
specs/002-overlay-preview/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── overlay-preview-contract.md
└── tasks.md             # /speckit-tasks (not created here)
```

### Source Code (repository root)

```text
src/
├── App.tsx                              # Mount OverlayPreview (not static PDFPreview for alignment)
├── components/
│   ├── molecules/
│   │   ├── PDFPreview.tsx               # Legacy iframe; stop using for alignment
│   │   └── OverlayPreview.tsx           # NEW: pdf.js page-1 composite + keyboard
│   └── organisms/Settings.tsx           # Pass delta into generate; window.open result
├── helpers/
│   ├── generateMarkers.ts               # Apply delta.x/y to drawPage
│   ├── prepareMarkerPageForOverlay.ts   # Unchanged crop-at-generate
│   ├── computeTopLeftCropBox.ts
│   └── renderPdfPage.ts                 # NEW (optional): pdf.js page→canvas helper
└── store/atoms/
    ├── offsetAtom.ts                    # Alignment delta {x,y} in points
    ├── mainPDFAtom.ts
    ├── markerPDFAtom.ts
    └── outputPDFAtom.ts                 # Optional store of last blob URL
```

**Structure Decision**: Single Vite React app. Feature work is UI preview + atom wiring + small Generate extension. No backend.

## Implementation Outline (for `/speckit-tasks`)

1. Add pdf.js page-1 render helper; build `OverlayPreview` with stacked layers and focusable keyboard handling.
2. Wire `App` to show `OverlayPreview` from main/marker atoms; reset `offsetAtom` on file change.
3. Extend `generateMarkers` to accept delta and offset `drawPage` x/y.
4. On Generate success: `window.open(blobUrl, '_blank')`; keep overlay preview mounted.
5. Validate [quickstart.md](./quickstart.md) V1–V5.

## Complexity Tracking

> No constitution violations requiring justification.

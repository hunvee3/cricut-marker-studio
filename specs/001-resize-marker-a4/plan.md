# Implementation Plan: Resize Oversized Marker Pages Before Overlay

**Branch**: `001-resize-marker-a4` | **Date**: 2026-10-06 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-resize-marker-a4/spec.md`, plus planner notes: some overlay code already exists; the overlayed result must be shown in the PDF visualizer.

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Fix mispositioned overlays when a marker PDF page is larger than its destination main page (e.g. A3 on A4) by **cropping** the marker to a region matching the **main page width/height**, anchored at the marker’s **visual top-left**, then overlaying via the existing `pdf-lib` draw path. Do **not** scale-to-fit. Keep the current upload → Generate → `outputPDFAtom` → `PDFPreview` (PDF visualizer) flow; crop silently.

**Approach**: Add a pure crop-box helper; in `generateMarkers`, switch from full-page `embedPdf` to `embedPage` with an optional bounding box; draw prepared pages onto main pages; verify results in the existing iframe PDF visualizer.

## Technical Context

**Language/Version**: TypeScript ~5.9 (strict via `tsc -b`), React 19

**Primary Dependencies**: Vite 7, MUI 7, Jotai 2, pdf-lib 1.17, pdfjs-dist 5.4

**Storage**: N/A (in-browser `File` + blob object URLs)

**Testing**: Manual visual validation via PDF visualizer (primary); no unit-test runner in `package.json` today — extract pure crop math for optional later tests

**Target Platform**: Modern desktop browsers (client-side SPA)

**Project Type**: Single-page web application (Vite + React)

**Performance Goals**: Generate typical multi-page PDFs without UI freeze beyond existing client-side PDF work; crop math is O(1) per page pair

**Constraints**:
- Crop/window only (no scale-to-fit)
- Crop target = destination main page size (not fixed ISO A4)
- Top-left visual anchor (account for PDF bottom-left user space)
- Silent when discarding overflow
- Reuse existing generate + PDF visualizer path

**Scale/Scope**: One helper + `generateMarkers` integration; preserve existing UI; optional FR-007 multi-page pairing improvement; visualizer already present (`PDFPreview`)

**Existing baseline (do not rebuild)**:
- `src/helpers/generateMarkers.ts` — embed + draw overlay
- `src/helpers/loadPdf.ts`, `detectVisibleContentBoundingBoxes.ts`
- Settings generate → `outputPDFAtom`
- `src/components/molecules/PDFPreview.tsx` + `App.tsx` wiring

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Project constitution (`.specify/memory/constitution.md`) is still the Spec Kit **placeholder template** (no ratified project-specific principles). Applied practical gates for this codebase:

| Gate | Status |
|------|--------|
| Prefer extending existing overlay path over new parallel pipeline | Pass |
| No unjustified new frameworks/dependencies for crop | Pass (`pdf-lib` already present) |
| Spec clarifications honored (crop, main-page size, silent) | Pass |
| Keep user flow unchanged; result visible in PDF visualizer | Pass |
| Avoid resurrecting rejected scale-to-fit docs as source of truth | Pass |

**Post-Phase 1 re-check**: Design artifacts stay within existing SPA helpers + contracts; no constitution violations. Complexity Tracking left empty.

## Project Structure

### Documentation (this feature)

```text
specs/001-resize-marker-a4/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   └── marker-crop-overlay-contract.md
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT created here)
```

### Source Code (repository root)

```text
src/
├── App.tsx                          # Prefers output URL in PDFPreview
├── components/
│   ├── molecules/PDFPreview.tsx     # PDF visualizer (iframe)
│   └── organisms/Settings.tsx       # Generate → outputPDFAtom
├── helpers/
│   ├── generateMarkers.ts           # Integrate crop-then-overlay
│   ├── loadPdf.ts                   # Existing load path
│   ├── detectVisibleContentBoundingBoxes.ts
│   └── computeTopLeftCropBox.ts     # NEW (pure math; name flexible)
├── store/atoms/
│   ├── mainPDFAtom.ts
│   ├── markerPDFAtom.ts
│   └── outputPDFAtom.ts
└── ...

docs/                                # Prior A3 scale docs deleted / obsolete; do not follow scale-to-fit
```

**Structure Decision**: Single Vite React app. Feature work stays in `src/helpers` (+ ensure `App`/`PDFPreview` continue to show the generated overlay). No backend, no new package.

## Implementation Outline (for `/speckit-tasks`)

1. Add `computeTopLeftCropBox` per [contracts/marker-crop-overlay-contract.md](./contracts/marker-crop-overlay-contract.md).
2. Refactor `generateMarkers` to prepare each marker/main pair with `embedPage` + optional bounding box, then `drawPage` at `(0,0)`.
3. Confirm `Settings` → `outputPDFAtom` → `PDFPreview` shows the overlay result after generate.
4. Manually run [quickstart.md](./quickstart.md) V1–V4.
5. Optionally improve marker page index pairing (FR-007) beyond always using marker `[0]`.

## Complexity Tracking

> No constitution violations requiring justification.

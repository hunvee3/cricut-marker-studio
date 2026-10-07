# Implementation Plan: Booklet Imposition Workspace

**Branch**: `005-booklet-imposition` | **Date**: 2026-10-07 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/005-booklet-imposition/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

**User direction**: Maintain the **same aesthetic** as the Markers section (layout, section cards, accents, upload/Generate chrome).

## Summary

Fill the existing **Booklet** tab with a Markers-parity workspace: upload a 1:1 source PDF, set **content height** and **inter-page gap** (mm), show a live **one-sheet A4 landscape** preview, and **Generate** a saddle-stitch duplex PDF (short-edge flip) with cutting crosses and **5 mm outer-only bleed**, clamping oversized layouts with a visible warning. Booklet state and Generate stay isolated from Markers.

## Technical Context

**Language/Version**: TypeScript ~5.9, React 19

**Primary Dependencies**: Vite 7, MUI 7, Jotai 2, pdf-lib 1.17, pdfjs-dist 5.4 (no new packages)

**Storage**: N/A (in-browser Files, jotai atoms; session-only defaults)

**Testing**: Manual validation via [quickstart.md](./quickstart.md); no unit-test runner in `package.json`

**Target Platform**: Modern desktop browsers

**Project Type**: Single-page web application (Vite + React)

**Performance Goals**: Height/gap preview updates within ~1s perceived delay for typical tens-of-pages docs (SC-003); Generate dominated by embed/draw per sheet

**Constraints**:
- A4 landscape output; short-edge duplex order
- Outer bleed 5 mm only; no gap-facing bleed
- Clamp + warning on overflow; Generate still allowed
- One-sheet live preview (default sheet 0)
- UI aesthetic parity with `MarkersWorkspace` / `Settings` / accents
- No Markers cuts or printer compensation on booklet output

**Scale/Scope**: Replace Booklet placeholder; new atoms + layout/imposition/generate helpers + settings + sheet preview; Markers unchanged

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Constitution file is still the Spec Kit placeholder. Practical gates:

| Gate | Status |
|------|--------|
| Extend existing SPA; no new packages | Pass |
| Honor clarifications (5 mm outer bleed, short-edge, clamp+warn, one-sheet preview) | Pass |
| Isolate Booklet state from Markers | Pass |
| Match Markers visual patterns (`sectionCardSx`, grid, accents) | Pass |
| Prefer shared pure layout helpers for preview + Generate | Pass |

**Post-Phase 1 re-check**: Design uses jotai booklet atoms, shared `computeBookletLayout` / imposition helpers, pdf-lib Generate, pdf.js sheet preview, Markers-parity UI. No unjustified complexity. Complexity Tracking empty.

## Project Structure

### Documentation (this feature)

```text
specs/005-booklet-imposition/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── booklet-imposition-contract.md
└── tasks.md             # /speckit-tasks (not created here)
```

### Source Code (repository root)

```text
src/
├── components/
│   ├── molecules/
│   │   ├── UploadInput.tsx              # Reuse for booklet source
│   │   └── BookletSheetPreview.tsx      # NEW: one A4 landscape sheet preview
│   └── organisms/
│       ├── BookletWorkspace.tsx         # REPLACE placeholder → Markers-like grid
│       └── BookletSettings.tsx          # NEW: upload, height, gap, warning, Generate
├── helpers/
│   ├── mmToPdfPoints.ts                 # Reuse
│   ├── renderPdfPage.ts                 # Reuse for preview canvases
│   ├── computeBookletLayout.ts          # NEW: scale, place, clamp, bleed bounds
│   ├── bookletImposition.ts             # NEW: pad + short-edge sheet slots
│   └── generateBooklet.ts               # NEW: A4 landscape sheets, crosses, outer bleed
├── store/atoms/
│   ├── bookletSourcePdfAtom.ts          # NEW
│   ├── bookletContentHeightMmAtom.ts    # NEW
│   └── bookletGapMmAtom.ts              # NEW
└── theme/accents.ts                     # Reuse sectionCardSx tones (no new theme)
```

**Structure Decision**: Single Vite React app. Booklet is a parallel workspace under the existing tab; visual and control patterns copy Markers; PDF pipeline is separate helpers/atoms.

## Implementation Outline (for `/speckit-tasks`)

1. Add booklet atoms (source PDF, content height mm, gap mm) with sensible defaults.
2. Implement `computeBookletLayout` + `bookletImposition` per [research.md](./research.md).
3. Build `BookletSettings` + rewrite `BookletWorkspace` to Markers grid/aesthetic; wire clamp warning + Generate.
4. Build `BookletSheetPreview` (sheet 0) using shared layout + pdf.js.
5. Implement `generateBooklet` (crosses, outer bleed, short-edge order, `window.open`).
6. Validate [quickstart.md](./quickstart.md) V1–V8.

## Complexity Tracking

> No constitution violations requiring justification.

# Implementation Plan: Card Cut SVG Helper

**Branch**: `012-cut-svg-helper` | **Date**: 2026-12-31 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/012-cut-svg-helper/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Add a cut-grid helper to the Cards **Cut marks** window. The helper reads the current first-sheet trim slots, builds one SVG of black filled rounded rectangles in a tight box around that grid, shows the SVG width and height, and downloads `card-cut-grid.svg`. Corner radius is a session control. Empty slots stay in the grid; bleed, margin, and later sheets stay out. See [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript ~5.9, React 19

**Primary Dependencies**: Vite 7, MUI 7, Jotai 2. No new packages. Reuse `computeCardsLayout` and the existing Cut marks panel.

**Storage**: Session-only radius in the Cut marks panel. SVG is a browser download. Project files do not store the radius.

**Testing**: Manual validation via [quickstart.md](./quickstart.md). `npm run lint` and `npm run build`. No unit-test runner in `package.json`.

**Target Platform**: Modern desktop browsers, including the published GitHub Pages site (`base: /pnp-studio/`).

**Project Type**: Single-page web application (Vite + React), fully client-side.

**Performance Goals**: Size note updates immediately when layout changes. Download of a typical first-sheet grid completes in under 1 second after the click (SC-001 allows under 1 minute for the whole action).

**Constraints**:
- Canvas is the tight box around first-sheet trim slots; margins omitted
- One rectangle per first-sheet slot, including empty slots
- Rectangle size is trim, not bleed
- First sheet only
- Radius default 0 mm; clamp to half the shortest side of the smallest slot
- SVG units in millimetres; fill black; empty background
- Help mark on the radius field only, not on the download button
- English and Spanish labels

**Scale/Scope**: Cut marks window + one geometry/SVG helper + i18n strings. Printed cut marks, PDF Generate, booklet, and Cricut Markers are out of scope.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Constitution file is still the Spec Kit placeholder. Practical gates:

| Gate | Status |
|------|--------|
| Extend existing SPA helpers and the Cut marks panel; no new framework | Pass |
| Honor clarifications (tight grid box, empty slots, trim size, first sheet only) | Pass |
| Reuse `computeCardsLayout` so the SVG matches the real card grid | Pass |
| Client-side only; no project-format change | Pass |

**Post-Phase 1 re-check**: Design stays on the current stack. A small pure helper plus panel controls are enough. Complexity Tracking empty.

## Project Structure

### Documentation (this feature)

```text
specs/012-cut-svg-helper/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── cut-svg-helper-contract.md
└── tasks.md             # /speckit-tasks — not created by /speckit-plan
```

### Source Code (repository root)

```text
src/
├── components/organisms/cards/CardCutMarksPanel.tsx  # radius, size note, download
├── helpers/computeCardsLayout.ts                     # existing first-sheet trim slots
├── helpers/cardCutGridSvg.ts                         # bounds, radius clamp, SVG markup
├── store/atoms/cardsLayoutAtom.ts                    # read layout settings
├── store/atoms/cardsAdvancedSlotsAtom.ts             # read advanced slots
└── i18n/messages.ts                                  # EN/ES helper strings
```

**Structure Decision**: Keep the single Vite React app. Add one pure helper for geometry and SVG text. Wire it into the existing Cut marks panel. Do not change PDF generation or project persistence.

## Implementation notes

1. Start feature work from `develop` on `feature/cut-svg-helper`. Current checkout is `feature/pnp-studio-url`; do not implement on `main` or `develop`.
2. `computeCardsLayout(layout, advancedSlots)` is the only slot source.
3. Translate slots by the bounding-box origin so the SVG starts at the outer trim edges.
4. Keep radius in panel state. Do not add it to `cardsLayoutAtom`.
5. Download with a Blob URL and a temporary anchor, same pattern as project save.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

No constitution violations.

# Implementation Plan: Image Cutter

**Branch**: `013-image-cutter` | **Date**: 2026-12-31 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/013-image-cutter/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Add an Image cutter section to the Cards configuration tabs. The user loads one PNG or JPEG, sets cell size, horizontal gap, vertical gap, and four margins in millimetres, and sees a zoomable, pannable preview with cut lines. A margin lock keeps all four margins equal until unlocked. Optional line add, drag, and delete refine the same grid. Cut crops one piece per cell. The user then chooses ZIP download, Cards deck fronts, or both. Project save stores the cutter image and grid. See [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript ~5.9, React 19

**Primary Dependencies**: Vite 7, MUI 7, Jotai 2. No new packages. Reuse `AppDialog`, Cards zoom/pan preview patterns, `importCardFronts`, `zipStore`, and the existing `.cmsproj` container.

**Storage**: Jotai cutter atoms for the session. Project version 2 gains an optional `cutter` manifest field and a `cutter.png` or `cutter.jpg` archive entry. Preview zoom and pan stay session-only.

**Testing**: Manual validation via [quickstart.md](./quickstart.md). `npm run lint` and `npm run build`. No unit-test runner in `package.json`.

**Target Platform**: Modern desktop browsers, including the published GitHub Pages site (`base: /pnp-studio/`).

**Project Type**: Single-page web application (Vite + React), fully client-side.

**Performance Goals**: Preview lines update immediately after a settings change. A typical sheet cut and destination choice finishes in under 2 minutes (SC-001). Piece size matches the millimetre cell within 0.2 mm (SC-002).

**Constraints**:
- PNG or JPEG source only
- Millimetre inputs; DPI from the file, otherwise 300
- Separate horizontal and vertical gaps
- Four margins with a lock that starts on
- Regular grid plus optional line edits on the same grid
- Complete cells only; margins, gaps, and leftover strips discarded
- After cut: ZIP, deck, both, or cancel
- Help marks on inputs and the lock, not on tabs or action buttons
- English and Spanish labels

**Scale/Scope**: One Cards section window, cutter geometry/crop/DPI helpers, project persistence, and i18n. Booklet, Markers, and card PDF Generate are out of scope.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Constitution file is still the Spec Kit placeholder. Practical gates:

| Gate | Status |
|------|--------|
| Extend the existing SPA; no new framework or package | Pass |
| Honor clarifications (combined grid, mm/DPI, destination choice, split gaps, locked per-side margins) | Pass |
| Client-side only | Pass |
| Keep project version 2 with an optional cutter field | Pass |

**Post-Phase 1 re-check**: Design stays on the current stack. Helpers plus one Cards panel are enough. Complexity Tracking empty.

## Project Structure

### Documentation (this feature)

```text
specs/013-image-cutter/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── image-cutter-contract.md
└── tasks.md             # /speckit-tasks — not created by /speckit-plan
```

### Source Code (repository root)

```text
src/
├── components/organisms/CardsSettings.tsx           # add Image cutter tab and window
├── components/organisms/cards/CardImageCutterPanel.tsx
├── components/molecules/ImageCutterPreview.tsx      # image, lines, zoom, pan
├── helpers/imageCutterDpi.ts                        # PNG/JPEG DPI or 300
├── helpers/imageCutterGrid.ts                       # regular grid, line edits, cells
├── helpers/imageCutterCrop.ts                       # canvas crop to PNG/JPEG pieces
├── helpers/projectZip.ts                            # existing zipStore
├── helpers/importCardImages.ts                      # existing importCardFronts
├── helpers/projectFile.ts                           # save/open optional cutter payload
├── store/atoms/imageCutterAtom.ts
└── i18n/messages.ts
```

**Structure Decision**: Keep the single Vite React app. Add cutter helpers and one Cards panel. Extend project save/open with an optional cutter block. Do not change card PDF generation.

## Implementation notes

1. Start feature work from `develop` on `feature/image-cutter`. Current checkout is `feature/desktop-project-menu` with unrelated work; do not implement the cutter on `main` or `develop`.
2. Default cell size is poker 63.5 × 88.9 mm so the first preview is a usable card grid.
3. Changing size, gap, margin, or lock rebuilds the regular grid and drops line edits.
4. Hold cut pieces until the destination choice is made.
5. Cutter file accept list is PNG/JPEG only; do not reuse the Cards WEBP accept list.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

No constitution violations.

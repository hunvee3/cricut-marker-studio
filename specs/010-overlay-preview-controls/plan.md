# Implementation Plan: Overlay Preview Rotate, Zoom, Opacity, and Static-Site Project Files

**Branch**: `010-overlay-preview-controls` | **Date**: 2026-12-30 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/010-overlay-preview-controls/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Add independent **90° document rotation** for the main and marker PDFs, plus session-only **preview zoom** and **marker opacity**. Main rotation of 90° or 270° sends preview and Generate to a **center-cropped A4** page (portrait or landscape), with a warning when content is cropped. Project Save/Open become **self-contained `.cmsproj` v2 ZIP files** that embed full PDFs so GitHub Pages can restore a project with no PDF re-selection. See [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript ~5.9, React 19

**Primary Dependencies**: Vite 7, MUI 7, Jotai 2, pdf-lib 1.17, pdfjs-dist 5.4. Prefer no new packages; add a small in-repo ZIP helper (or `fflate` only if that helper is impractical).

**Storage**: Browser `File` objects and blob URLs; project files on disk or via download. Local Vite plugin `/__cms/*` remains for path pick/save when present.

**Testing**: Manual validation via [quickstart.md](./quickstart.md). No unit-test runner in `package.json`.

**Target Platform**: Modern desktop browsers, including the published GitHub Pages site (`base: /cricut-marker-studio/`).

**Project Type**: Single-page web application (Vite + React), fully client-side PDF work.

**Performance Goals**: Overlay ready and rotation visible in under 2 seconds after both PDFs load (SC-001). Zoom/opacity/nudge stay interactive. Save/Open of a typical Markers project on Pages in under 3 minutes (SC-006).

**Constraints**:
- Document rotation is quarter-turn only; positive = counter-clockwise; center pivot
- Main 90°/270°: A4 size, center crop, no scale; preview matches Generate
- Zoom clamp 0.25–4; default fit; not persisted
- Marker opacity default 0.85; not persisted; Generate ignores it
- New saves are `.cmsproj` v2 with embedded PDFs; v1 JSON still opens
- Local write cap must rise above 5 MB
- Cuts live in destination-page coordinates; reset when main rotation changes

**Scale/Scope**: Overlay preview + Generate pipeline + project persistence + Pages file I/O. Booklet preview controls out of scope. Booklet PDF is included in the project file when loaded.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Constitution file is still the Spec Kit placeholder. Practical gates:

| Gate | Status |
|------|--------|
| Extend existing SPA helpers/atoms; no new framework | Pass |
| Honor clarifications (embedded PDFs, 90° steps, A4 center crop, preview warning) | Pass |
| Keep printer compensation and marker top-left crop as separate stages | Pass |
| Client-side only; no cloud sync | Pass |

**Post-Phase 1 re-check**: Design stays on the current stack. ZIP project files and A4 destination math are justified by Pages restore and the clarified crop rules. Complexity Tracking empty.

## Project Structure

### Documentation (this feature)

```text
specs/010-overlay-preview-controls/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── overlay-preview-controls-contract.md
│   └── project-file-v2-contract.md
└── tasks.md             # /speckit-tasks — not created by /speckit-plan
```

### Source Code (repository root)

```text
src/
├── components/molecules/OverlayPreview.tsx      # rotate/zoom/opacity + A4 stage
├── components/molecules/ProjectMenu.tsx         # Pages + local save/open
├── components/organisms/Settings.tsx            # pass rotations into Generate
├── components/organisms/MainSettings.tsx        # reset rotations on replace
├── components/organisms/MarkerSettings.tsx
├── helpers/generateMarkers.ts                   # rotate, A4 crop, then overlay
├── helpers/prepareMarkerPageForOverlay.ts       # crop against destination size
├── helpers/projectFile.ts                       # v1 parse + v2 pack/unpack
├── helpers/localFsApi.ts                        # binary read/write
├── helpers/quarterTurn.ts                       # NEW
├── helpers/a4Destination.ts                     # NEW
├── helpers/centerCropBox.ts                     # NEW
├── helpers/projectZip.ts                        # NEW
├── store/atoms/mainRotationAtom.ts              # NEW
├── store/atoms/markerRotationAtom.ts            # NEW
├── store/atoms/previewZoomAtom.ts               # NEW session
├── store/atoms/markerOpacityAtom.ts             # NEW session
└── store/atoms/rotationAtom.ts                  # retire or wrap legacy field

vite-plugin-local-files.ts                       # binary .cmsproj; higher write cap
```

**Structure Decision**: Single existing Vite React app. New geometry and ZIP helpers stay in `src/helpers`. Preview chrome stays in `OverlayPreview`. Project I/O stays in `ProjectMenu` + `projectFile`.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

None.

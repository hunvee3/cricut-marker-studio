# Tasks: Overlay Preview Rotate, Zoom, Opacity, and Static-Site Project Files

**Input**: Design documents from `/specs/010-overlay-preview-controls/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Not requested in the feature specification. Validate with [quickstart.md](./quickstart.md).

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- Single Vite React app: `src/` at repository root
- Paths below follow [plan.md](./plan.md)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm the existing app is the implementation base

- [X] T001 Confirm `npm install` and `npm run dev` start the current app from repository root `package.json`
- [X] T002 [P] Confirm no new UI framework is added; keep Vite 7, React 19, MUI 7, Jotai 2, pdf-lib, and pdf.js per `specs/010-overlay-preview-controls/plan.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared types, session/document atoms, and geometry helpers that every story needs

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T003 Create QuarterTurn helpers in `src/helpers/quarterTurn.ts` with allowed values `0`, `90`, `180`, `270` (counter-clockwise). Any other number is rejected or snapped to the nearest of these four. Default `0`
- [X] T004 [P] Create `src/store/atoms/mainRotationAtom.ts` storing QuarterTurn, default `0`, independent of marker rotation
- [X] T005 [P] Create `src/store/atoms/markerRotationAtom.ts` storing QuarterTurn, default `0`, independent of main rotation
- [X] T006 [P] Create `src/store/atoms/previewZoomAtom.ts` with `factor` default `1` (fit-to-window) and clamp `0.25`–`4`
- [X] T007 [P] Create `src/store/atoms/markerOpacityAtom.ts` with `opacity` in `0`–`1`, default `0.85`
- [X] T008 [P] Create A4 destination helper in `src/helpers/a4Destination.ts`: portrait `210×297` mm if rotated main height ≥ width, else landscape `297×210` mm; set `cropOverflow` when rotated size exceeds A4; convert mm with `src/helpers/mmToPdfPoints.ts`
- [X] T009 [P] Create center-crop helper in `src/helpers/centerCropBox.ts` that keeps the center of the rotated main page, crops overflow equally on opposite edges, does not scale, and leaves centered margin when content is smaller than A4 on an axis
- [X] T010 Stop using `src/store/atoms/rotationAtom.ts` for live overlay state; keep it only if needed to read legacy v1 `settings.rotation`
- [X] T011 Export the new atoms from `src/store/index.ts` if that barrel re-exports other atoms

**Checkpoint**: Foundation ready — user story implementation can now begin

---

## Phase 3: User Story 1 - Rotate the Main or Marker Document Independently (Priority: P1) 🎯 MVP

**Goal**: User can rotate main and marker PDFs independently in 90° steps. Preview and Generate use those rotations. Main 90°/270° uses center-cropped A4, with a warning when content is cropped.

**Independent Test**: Load both PDFs, set a visible main rotation and a different marker rotation, confirm the preview shows both, then Generate and confirm the final overlay uses those same rotations. See quickstart V1–V3.

### Implementation for User Story 1

- [X] T012 [US1] Add independent main and marker rotate CCW/CW 90° controls in `src/components/molecules/OverlayPreview.tsx` (or a toolbar next to it). Changing one must not change the other. Disable until both PDFs and the overlay preview are showing
- [X] T013 [US1] Render page-1 preview with each document’s QuarterTurn about page center in `src/components/molecules/OverlayPreview.tsx`. At 0°/0° the preview matches current orientation
- [X] T014 [US1] When main rotation is `90` or `270`, size the preview stage to the A4 destination from `src/helpers/a4Destination.ts` and center-crop with `src/helpers/centerCropBox.ts` in `src/components/molecules/OverlayPreview.tsx`
- [X] T015 [US1] Show a visible crop warning in `src/components/molecules/OverlayPreview.tsx` when main 90°/270° overflows A4. Warning must not block Generate. Hide the warning when nothing is cropped
- [X] T016 [US1] Clear cut rectangles in `src/store/atoms/cutRegionsAtom.ts` when main rotation changes. Marker rotation changes must keep cuts
- [X] T017 [US1] Map cut drawing and existing arrow-key nudges to destination-page coordinates in `src/components/molecules/OverlayPreview.tsx` and `src/helpers/cssRectToPdfCutRect.ts` / `src/helpers/pdfCutRectToCssBox.ts`
- [X] T018 [US1] Rotate every main page about center in `src/helpers/generateMarkers.ts`. If main rotation is `0` or `180`, keep original page size. If `90` or `270`, place content centered on A4 and crop overflow with no scaling
- [X] T019 [US1] Rotate the marker page about center, then apply the existing top-left oversized-marker crop against the destination main page size in `src/helpers/prepareMarkerPageForOverlay.ts`
- [X] T020 [US1] Pass `mainRotation` and `markerRotation` from `src/components/organisms/Settings.tsx` into `generateMarkers`. Keep printer compensation as the last stage after composition
- [X] T021 [US1] Keep preview marker page uncropped at Generate-crop time in `src/components/molecules/OverlayPreview.tsx` (full rotated marker still shown)

**Checkpoint**: User Story 1 is fully functional and testable independently (quickstart V1–V3)

---

## Phase 4: User Story 2 - Zoom the Overlay Preview (Priority: P1)

**Goal**: User can zoom the overlay preview in and out. Zoom is visual only and is not used by Generate or saved in the project.

**Independent Test**: Load both PDFs, zoom in, nudge alignment, zoom out, Generate, and confirm the final PDF matches alignment and rotations — not the zoom level. See quickstart V4.

### Implementation for User Story 2

- [X] T022 [US2] Add zoom-in and zoom-out controls in `src/components/molecules/OverlayPreview.tsx` that change `previewZoomAtom` by `0.25` and clamp to `0.25`–`4`
- [X] T023 [US2] Scale both preview layers together using fitScale × zoom in `src/components/molecules/OverlayPreview.tsx`. Keep the viewport `overflow: auto` so the user can pan when zoomed in
- [X] T024 [US2] Divide cut mapping by the effective display scale (fit × zoom) in `src/components/molecules/OverlayPreview.tsx` and `src/helpers/cssRectToPdfCutRect.ts`. Arrow nudges stay 1 PDF point regardless of zoom
- [X] T025 [US2] Ensure `src/helpers/generateMarkers.ts` and project save ignore `previewZoomAtom`

**Checkpoint**: User Stories 1 and 2 both work independently

---

## Phase 5: User Story 3 - Change Marker Overlay Opacity (Priority: P1)

**Goal**: User can change marker preview opacity to see the main page through the overlay. Generate still draws the marker fully opaque.

**Independent Test**: Lower marker opacity, confirm the main page shows through, Generate, and confirm the final PDF marker is fully opaque. See quickstart V5.

### Implementation for User Story 3

- [X] T026 [US3] Add a marker opacity control (`0`–`1`, default `0.85`) in `src/components/molecules/OverlayPreview.tsx` bound to `src/store/atoms/markerOpacityAtom.ts`
- [X] T027 [US3] Apply opacity only to the marker layer in `src/components/molecules/OverlayPreview.tsx`. Main layer stays fully opaque. Cut rectangle outlines stay clearly visible
- [X] T028 [US3] Confirm `src/helpers/generateMarkers.ts` draws the marker at full opacity and ignores `markerOpacityAtom`

**Checkpoint**: User Stories 1–3 are independently functional

---

## Phase 6: User Story 4 - Open and Save a Self-Contained Project on GitHub Pages (Priority: P1)

**Goal**: New, Open, Save, and Save as work on GitHub Pages. Save writes a `.cmsproj` v2 ZIP with full PDF bytes and settings. Open restores PDFs and settings with no PDF re-selection.

**Independent Test**: On the published site, load PDFs, change settings (including document rotations), Save, New, Open the saved project file only, and confirm PDFs and settings match with zero extra PDF picks. See quickstart V6–V8.

### Implementation for User Story 4

- [X] T029 [P] [US4] Implement ZIP pack/unpack in `src/helpers/projectZip.ts` (store or deflate). Prefer no new npm package; add `fflate` only if an in-repo helper is impractical
- [X] T030 [US4] Write v2 save/open in `src/helpers/projectFile.ts`: ZIP `.cmsproj` with `project.json` (`format` `cricut-marker-studio-project`, `version` `2`) plus `main.pdf` / `marker.pdf` / `booklet.pdf` when loaded. PDF entries must be original file bytes
- [X] T031 [US4] Persist `settings.mainRotation` and `settings.markerRotation` as QuarterTurn values in `src/helpers/projectFile.ts`. Do not persist `previewZoom` or `markerOpacity`
- [X] T032 [US4] Add binary project read/write helpers in `src/helpers/localFsApi.ts` (current helpers are text-only)
- [X] T033 [US4] Raise `MAX_WRITE_BYTES` from 5 MB to 256 MB and allow binary `.cmsproj` read/write in `vite-plugin-local-files.ts`
- [X] T034 [US4] Keep Open, Save, and Save as enabled when the local file API is absent in `src/components/molecules/ProjectMenu.tsx`. On GitHub Pages, Open uses a browser file picker; Save / Save as download the ZIP or use `showSaveFilePicker` when available
- [X] T035 [US4] On v2 Open, restore embedded PDFs and all stored settings in `src/helpers/projectFile.ts` with no PDF re-selection, including booklet PDF and booklet settings when present
- [X] T036 [US4] Detect legacy v1 JSON (leading `{`) vs v2 ZIP (leading `PK`) in `src/helpers/projectFile.ts`. v1 restores settings; load PDFs from local paths when the local API can read them; otherwise ask the user to re-select each missing PDF by saved name. Map v1 `settings.rotation` to marker rotation when it is a QuarterTurn, else `0`
- [X] T037 [US4] On failed Open or Save (corrupt file, too large, cancelled write), show a clear error in `src/components/molecules/ProjectMenu.tsx` and leave the current workspace unchanged
- [X] T038 [US4] Allow Save with no PDFs loaded: write settings only; Open restores settings and an empty document set in `src/helpers/projectFile.ts`

**Checkpoint**: Self-contained projects work locally and on GitHub Pages

---

## Phase 7: User Story 5 - Keep Visual Aids Separate from Document Settings (Priority: P2)

**Goal**: Zoom and marker opacity stay session-only. Document rotations reset with documents or New. Generate never uses zoom or opacity.

**Independent Test**: Set rotation, zoom, and opacity; replace a PDF or start New; confirm rotation resets with the documents while zoom/opacity return to defaults; Generate never uses zoom or opacity. See quickstart V9.

### Implementation for User Story 5

- [X] T039 [US5] On main or marker PDF replace, reset both document rotations to `0`, zoom to `1`, and marker opacity to `0.85` in `src/components/organisms/MainSettings.tsx` and `src/components/organisms/MarkerSettings.tsx` (keep existing delta/cut resets)
- [X] T040 [US5] Reset rotations, zoom, and opacity to the same defaults in `resetWorkspace` in `src/helpers/projectFile.ts`
- [X] T041 [US5] On project Open, restore document rotations but reset zoom to `1` and marker opacity to `0.85` in `applyProject` in `src/helpers/projectFile.ts`
- [X] T042 [US5] Confirm `src/components/organisms/BookletWorkspace.tsx` and `src/components/molecules/BookletSheetPreview.tsx` do not require Markers rotate/zoom/opacity controls

**Checkpoint**: All user stories are independently functional

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Docs and end-to-end validation

- [X] T043 [P] Update `README.md` for independent 90° rotation, preview zoom/opacity, self-contained `.cmsproj` v2, and GitHub Pages Open/Save
- [X] T044 Run `npm run lint` and `npm run build` from repository root
- [X] T045 Run quickstart scenarios V1–V9 in `specs/010-overlay-preview-controls/quickstart.md` (local `npm run dev` and a static/Pages build without the local file API)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately
- **Foundational (Phase 2)**: Depends on Setup — BLOCKS all user stories
- **User Stories (Phase 3+)**: All depend on Foundational completion
  - US1 should land before US2/US3 if one person edits `OverlayPreview.tsx`
  - US4 can proceed in parallel with US2/US3 after Foundational (different files, except rotation atoms already exist)
  - US5 depends on US1–US4 reset/open paths existing
- **Polish (Final Phase)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: After Foundational — no dependency on other stories
- **User Story 2 (P1)**: After Foundational — independently testable; shares `OverlayPreview.tsx` with US1
- **User Story 3 (P1)**: After Foundational — independently testable; shares `OverlayPreview.tsx` with US1/US2
- **User Story 4 (P1)**: After Foundational — needs rotation atoms from Phase 2; does not need zoom/opacity UI
- **User Story 5 (P2)**: After US1–US4 — wires reset/open rules across those stories

### Within Each User Story

- Helpers/atoms before UI wiring
- Preview behavior before Generate wiring for US1
- Pack/unpack before ProjectMenu transport for US4
- Story complete before moving to the next priority when working solo

### Parallel Opportunities

- T002 with T001 after install starts
- T004, T005, T006, T007, T008, T009 after T003
- After Foundational: US4 ZIP/API work can run in parallel with US1 preview work
- T043 can start once behavior is stable

---

## Parallel Example: User Story 1

```bash
# After Phase 2, these US1 files can start together:
Task: "Rotate marker then top-left crop in src/helpers/prepareMarkerPageForOverlay.ts"
Task: "Add rotate controls and A4 preview stage in src/components/molecules/OverlayPreview.tsx"
# Then wire Generate:
Task: "Pass rotations from src/components/organisms/Settings.tsx into generateMarkers"
```

## Parallel Example: User Story 4

```bash
Task: "Implement ZIP pack/unpack in src/helpers/projectZip.ts"
Task: "Raise write cap and binary .cmsproj in vite-plugin-local-files.ts"
# Then:
Task: "Write v2 save/open in src/helpers/projectFile.ts"
Task: "Enable Pages Open/Save in src/components/molecules/ProjectMenu.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: quickstart V1–V3
5. Demo rotation + A4 crop if ready

### Incremental Delivery

1. Setup + Foundational → foundation ready
2. US1 rotate + A4 Generate → validate V1–V3 (MVP)
3. US2 zoom → validate V4
4. US3 opacity → validate V5
5. US4 self-contained Pages save/open → validate V6–V8
6. US5 reset rules → validate V9
7. Polish: README, lint, build, full quickstart

### Parallel Team Strategy

1. Team completes Setup + Foundational together
2. Then:
   - Developer A: US1 → US2 → US3 (`OverlayPreview.tsx` + Generate)
   - Developer B: US4 (ZIP, project file, Pages I/O)
3. Either developer finishes US5 reset wiring
4. Polish together

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story
- Each user story should be independently completable and testable
- Commit after each task or logical group
- Stop at any checkpoint to validate the story independently
- OverlayPreview.tsx is shared by US1–US3; do not edit it in parallel

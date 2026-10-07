---

description: "Task list for enable cut regions on marker overlay"
---

# Tasks: Enable Cut Regions on Marker Overlay

**Input**: Design documents from `/specs/003-marker-cutting/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Not requested in the feature specification — no automated test tasks. Validation is manual via `specs/003-marker-cutting/quickstart.md`.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- Single Vite React project: `src/` at repository root
- Feature docs: `specs/003-marker-cutting/`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm baseline pieces this feature extends

- [x] T001 Verify baseline files exist: `src/App.tsx`, `src/components/molecules/OverlayPreview.tsx`, `src/components/organisms/Settings.tsx`, `src/components/organisms/MainSettings.tsx`, `src/components/organisms/MarkerSettings.tsx`, `src/helpers/generateMarkers.ts`, `src/helpers/markerPreviewPosition.ts`, `src/store/atoms/offsetAtom.ts`, `src/store/atoms/mainPDFAtom.ts`, `src/store/atoms/markerPDFAtom.ts`
- [x] T002 [P] Confirm no new npm packages are required for cutting (`package.json`); pdf-lib clip operators and MUI `Switch` are already available

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared atoms, types, and coordinate helpers used by all stories

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T003 [P] Create `src/store/atoms/enableCutAtom.ts` exporting `enableCutAtom` / `useEnableCutAtom` as `boolean` with default `false` (EnableCutSetting.enabled per `specs/003-marker-cutting/data-model.md`)
- [x] T004 [P] Create `src/store/atoms/cutRegionsAtom.ts` exporting `CutRectangle` type `{ id: string; x: number; y: number; width: number; height: number }` (main-page PDF points, bottom-left origin), `cutRegionsAtom` / `useCutRegionsAtom` as `CutRectangle[]` default `[]`
- [x] T005 Create `src/helpers/cssRectToPdfCutRect.ts` that converts a CSS drag rect (left/top/width/height in px + `displayScale` + `mainHeightPts`) to a `CutRectangle` using `x = leftPts`, `y = mainHeightPts - topPts - heightPts`, clamps to page bounds `[0, mainWidth] × [0, mainHeight]`, and returns `null` if after clamp `width < 3` or `height < 3` PDF points (FR-010 / data-model validation)
- [x] T006 [P] Create `src/helpers/pdfCutRectToCssBox.ts` that maps a stored `CutRectangle` back to CSS `{ left, top, width, height }` for preview guides (inverse of T005)

**Checkpoint**: Foundation ready — atoms + CSS↔PDF cut helpers in place

---

## Phase 3: User Story 1 - Turn On Enable Cut and Draw a Cut Rectangle (Priority: P1) 🎯 MVP

**Goal**: Enable cut toggle in settings; when on, click-drag-release on the overlay preview locks one red translucent cut rectangle into `cutRegionsAtom`

**Independent Test**: Enable cut → draw one rectangle → it stays visible with red outline + translucent fill and marker ink still shows underneath; with Enable cut off, drag creates no rectangle (quickstart V1)

### Implementation for User Story 1

- [x] T007 [US1] Add **Enable cut** MUI `Switch` (and label) bound to `enableCutAtom` in `src/components/organisms/Settings.tsx` (new Cut section above Generate) per FR-001 and `specs/003-marker-cutting/contracts/marker-cut-contract.md` §1
- [x] T008 [US1] In `src/components/molecules/OverlayPreview.tsx`, when `enableCut === true` and both layers ready, handle pointer mousedown/mousemove/mouseup (or pointer events) to draft a rectangle on the stage; on mouseup convert via `src/helpers/cssRectToPdfCutRect.ts` and append to `cutRegionsAtom` with a unique `id` if non-null (FR-003, FR-010)
- [x] T009 [US1] In `src/components/molecules/OverlayPreview.tsx`, when `enableCut === false`, do not start or commit cut drafts from pointer drag (FR-002 acceptance #1); keep arrow-key `offsetAtom` updates when focused
- [x] T010 [US1] In `src/components/molecules/OverlayPreview.tsx`, render committed regions (and active draft) as absolutely positioned boxes using `src/helpers/pdfCutRectToCssBox.ts` with **red stroke + translucent red fill** (e.g. `rgba(220, 40, 40, 0.25)`); do not punch holes in the marker raster (FR-004)
- [x] T011 [US1] Manually validate quickstart V1 in `specs/003-marker-cutting/quickstart.md` (toggle gates drawing; one locked red guide)

**Checkpoint**: Single cut rectangle can be drawn and shown — MVP slice

---

## Phase 4: User Story 2 - Draw Multiple Cut Rectangles (Priority: P1)

**Goal**: Each new drag appends another cut region; all regions remain and participate as a set (union of interiors)

**Independent Test**: Draw two or more rectangles → all remain visible on preview without replacing earlier ones (quickstart V5 overlap prep; SC-004)

### Implementation for User Story 2

- [x] T012 [US2] Ensure `src/components/molecules/OverlayPreview.tsx` appends each valid commit to `cutRegionsAtom` without clearing prior entries (FR-005); verify draft state resets after each mouseup so a new drag can start immediately
- [x] T013 [US2] Render **all** regions from `cutRegionsAtom` as stacked red guides in `src/components/molecules/OverlayPreview.tsx` (overlapping guides OK; no exclusive selection required)
- [x] T014 [US2] Manually validate adding ≥2 (and ideally ≥5) rectangles in one session remain on the preview per SC-004 / US2 acceptance #1

**Checkpoint**: Multi-region set accumulates correctly on the preview

---

## Phase 5: User Story 3 - Generate Applies Cuts Only When Enable Cut Is On (Priority: P1)

**Goal**: Generate wraps marker `drawPage` in even-odd clip for clear holes when Enable cut is on and regions exist; otherwise unchanged overlay behavior

**Independent Test**: Enable cut + regions → Generate → clear holes (main shows through); Enable cut off → same regions ignored; empty regions → no holes (quickstart V2, V3, V5)

### Implementation for User Story 3

- [x] T015 [US3] Extend `src/helpers/generateMarkers.ts` to accept cut options (e.g. `enableCut: boolean`, `cutRegions: CutRectangle[]`) alongside existing `delta` / `onProgress`, defaulting to cut-off / empty so callers without cuts keep prior behavior
- [x] T016 [US3] In `src/helpers/generateMarkers.ts`, when `enableCut && cutRegions.length > 0`, for each main page: `pushGraphicsState` → path full page rect + each cut rect in page coords → `clipEvenOdd` → `endPath` → existing `drawPage` at top-left + delta → `popGraphicsState` (FR-006, FR-007, FR-012, FR-013, FR-014; contract §5)
- [x] T017 [US3] In `src/helpers/generateMarkers.ts`, when Enable cut is off or `cutRegions` is empty, keep the current unclipped `drawPage` path (US3 acceptance #2–#3)
- [x] T018 [US3] Update `src/components/organisms/Settings.tsx` to read `enableCutAtom` and `cutRegionsAtom` and pass them into `generateMarkers` on Generate (with existing `offset` / progress / `window.open`)
- [x] T019 [US3] Manually validate quickstart V2, V3, and V5 in `specs/003-marker-cutting/quickstart.md` (clear holes, WYSIWYG with delta, overlap union)

**Checkpoint**: End-to-end draw → generate → clear holes in new-tab PDF

---

## Phase 6: User Story 4 - Clear or Disable Cut Drawing Without Losing Core Overlay (Priority: P2)

**Goal**: Clear all removes regions; toggling Enable cut off stops drawing/application but retains the region set for restore

**Independent Test**: Draw → Clear all → empty; toggle off → no new draws / no Generate cuts; toggle on → prior regions return (quickstart V4)

### Implementation for User Story 4

- [x] T020 [US4] Add **Clear all** control in `src/components/organisms/Settings.tsx` (Cut section) that sets `cutRegionsAtom` to `[]` when regions exist (FR-008); disable or hide when empty
- [x] T021 [US4] Confirm toggling `enableCutAtom` off in `src/components/organisms/Settings.tsx` does **not** clear `cutRegionsAtom`; guides may hide while off or show only when on—when toggled back on, previously stored rectangles reappear and apply at Generate (FR-002, US4 acceptance #3); prefer showing guides only when Enable cut is on
- [x] T022 [US4] In `src/components/organisms/MainSettings.tsx` and `src/components/organisms/MarkerSettings.tsx`, clear `cutRegionsAtom` to `[]` when main or marker file is replaced (alongside existing `resetAlignmentDelta`) per FR-009
- [x] T023 [US4] Manually validate quickstart V4 in `specs/003-marker-cutting/quickstart.md` (Clear all + file replace)

**Checkpoint**: Cut session management complete without breaking overlay/alignment

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Edge cases and full quickstart pass

- [x] T024 Ensure drawing is unavailable until overlay preview is ready (both layers loaded) in `src/components/molecules/OverlayPreview.tsx` (edge case: Enable cut on before PDFs ready)
- [x] T025 [P] Confirm pointer-drag for cuts does not break focus/arrow-key alignment in `src/components/molecules/OverlayPreview.tsx` (assumption: drag = cuts, arrows = delta)
- [x] T026 Run full quickstart V1–V5 validation in `specs/003-marker-cutting/quickstart.md` and fix any regressions in crop/delta Generate path
- [x] T027 [P] Update `docs/06_CORE_FEATURES.md` with a short note on Enable cut / clear holes if that doc still describes overlay flow

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Setup — **BLOCKS** all user stories
- **US1 (Phase 3)**: Depends on Foundational — MVP
- **US2 (Phase 4)**: Depends on US1 (append/multi-render builds on single-draw path)
- **US3 (Phase 5)**: Depends on US1 (needs regions + toggle); benefits from US2 for multi/union validation
- **US4 (Phase 6)**: Depends on US1 (Clear all / toggle restore); file-clear can land after atoms exist
- **Polish (Phase 7)**: Depends on US1–US4 desired scope

### User Story Dependencies

- **User Story 1 (P1)**: After Foundational — no dependency on other stories — **MVP**
- **User Story 2 (P1)**: After US1 draw/commit path (same files; sequential recommended)
- **User Story 3 (P1)**: After Foundational + at least one region path (US1); Generate clip is independent of Clear all
- **User Story 4 (P2)**: After US1; Clear all / file reset can parallelize with US3 once atoms exist

### Within Each User Story

- Atoms/helpers before UI wiring
- Preview drawing before Generate clip
- Story complete before moving to next priority when sharing `OverlayPreview.tsx`

### Parallel Opportunities

- T003 / T004 / T006 can run in parallel after T001–T002
- T005 blocks OverlayPreview commit logic (T008)
- US3 Generate work (T015–T017) can proceed in parallel with US2 once T004 types exist
- T022 (file clear) can parallel US3 once atoms exist
- T025 / T027 polish tasks are parallelizable

---

## Parallel Example: Foundational

```bash
Task: "Create enableCutAtom in src/store/atoms/enableCutAtom.ts"
Task: "Create cutRegionsAtom + CutRectangle in src/store/atoms/cutRegionsAtom.ts"
Task: "Create pdfCutRectToCssBox in src/helpers/pdfCutRectToCssBox.ts"
```

## Parallel Example: User Story 3 + 4 (after US1)

```bash
Task: "Extend generateMarkers even-odd clip in src/helpers/generateMarkers.ts"
Task: "Clear cutRegionsAtom on file replace in MainSettings.tsx / MarkerSettings.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational
3. Complete Phase 3: User Story 1 (toggle + one rectangle + red guides)
4. **STOP and VALIDATE**: quickstart V1
5. Demo if ready

### Incremental Delivery

1. Setup + Foundational → atoms/helpers ready
2. US1 → draw one cut → Demo (MVP)
3. US2 → multiple regions on preview
4. US3 → Generate clear holes (deliverable value)
5. US4 → Clear all / toggle restore / file reset
6. Polish → full quickstart V1–V5

### Parallel Team Strategy

1. Team completes Setup + Foundational together
2. After Foundational:
   - Dev A: US1 + US2 (`OverlayPreview` + Settings Switch)
   - Dev B: US3 (`generateMarkers` clip) against contract §5
3. Integrate; then US4 + polish

---

## Notes

- [P] tasks = different files, no dependencies on incomplete work
- No automated tests — manual quickstart only
- Cuts never edit main page content streams; only clip marker paint
- Individual rectangle edit/resize after lock is out of scope (clear + redraw)
- Commit after each task or logical group; stop at checkpoints to validate independently

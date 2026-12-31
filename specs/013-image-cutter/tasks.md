# Tasks: Image Cutter

**Input**: Design documents from `/specs/013-image-cutter/`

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

**Purpose**: Confirm the existing app and feature branch are the implementation base

- [X] T001 Start from `develop` on `feature/image-cutter`. Do not implement on `main` or `develop`. Confirm `npm install` and `npm run dev` start the current app from repository root `package.json`
- [X] T002 [P] Confirm no new UI framework or npm package is added; keep Vite 7, React 19, MUI 7, and Jotai 2 per `specs/013-image-cutter/plan.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared types, DPI/grid helpers, session atoms, and bilingual strings that every story needs

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T003 Create cutter types in `src/cards/imageCutterTypes.ts` for `CutterSourceImage` (`mimeType`: `'image/png' | 'image/jpeg'`; `dpi` from file metadata, otherwise 300), `CutterSettings` (`cellWidthMm` Default 63.5; must be > 0; `cellHeightMm` Default 88.9; must be > 0; `gapXMm` Default 0; >= 0; `gapYMm` Default 0; >= 0; `marginTopMm`/`marginRightMm`/`marginBottomMm`/`marginLeftMm` Default 0; >= 0; `marginsLocked` Default true), `CutLine` (`orientation`: `'horizontal' | 'vertical'`; `kind`: `'cell-edge' | 'gap-edge' | 'added'`; `0 <= positionPx <=` image width or height), `CutterCell` (`row`/`col` 1-based; width and height must be at least 1 pixel), `CutPiece` (`fileName`: `cut-r{row}-c{col}.png` or `.jpg`), and `CutterProjectState`
- [X] T004 Add default cutter settings and a reset helper in `src/cards/imageCutterDefaults.ts`, using poker `63.5 × 88.9` mm from `src/cards/defaults.ts`, gaps `0`, margins `0`, and lock on
- [X] T005 Create session atoms in `src/store/atoms/imageCutterAtom.ts` for source image, settings, lines, cells, and pending cut pieces. Keep preview zoom, pan, and selected line in the preview session, not in the project payload
- [X] T006 [P] Implement DPI reading in `src/helpers/imageCutterDpi.ts`: PNG `pHYs`, JPEG JFIF density, EXIF resolution when JFIF is absent, otherwise 300. Convert with `px = mm * dpi / 25.4`. Keep source bytes unchanged
- [X] T007 Implement regular-grid geometry in `src/helpers/imageCutterGrid.ts`: first cell origin `(marginLeftPx, marginTopPx)`; column step `cellWidthPx + gapXPx`; row step `cellHeightPx + gapYPx`; keep only complete cells that fit before the right and bottom margins; discard leftover strips; exclude margin and gap bands; round millimetre edges to the nearest pixel. Empty grid yields no cells
- [X] T008 Implement PNG/JPEG source loading in `src/helpers/imageCutterSource.ts`. Accept `.png`, `.jpg`, `.jpeg` only. Reject WEBP, PDF, and unreadable files. Do not reuse `CARD_IMAGE_ACCEPT` from `src/helpers/importCardImages.ts`. Validation: file must decode as PNG or JPEG
- [X] T009 [P] Add English and Spanish strings in `src/i18n/messages.ts` for the Image cutter tab, file picker, millimetre labels, margin lock, Cut, destination choices, empty states, and error messages

**Checkpoint**: Foundation ready — user story implementation can now begin

---

## Phase 3: User Story 1 - Cut a Regular Grid and Download the Pieces (Priority: P1) 🎯 MVP

**Goal**: From a new Image cutter section the user loads a PNG or JPEG, sets cell size, horizontal gap, vertical gap, and margins in millimetres, cuts one piece per complete cell, and then chooses ZIP, Cards deck, or both.

**Independent Test**: Load a known PNG or JPEG, set a cell size, horizontal gap, vertical gap, and margins that produce a known number of cells, cut the image, and confirm the user is asked whether to download a ZIP, add the pieces to the Cards deck, or both. Then complete each choice and confirm the ZIP contents, the deck, or both match the cut pieces. See quickstart V1, V2, and V4.

### Implementation for User Story 1

- [X] T010 [US1] Add an Image cutter tab to `src/components/organisms/CardsSettings.tsx` among Size, Print, Cut marks, and Alignment. Open a large floating `AppDialog` like Size, with controls on the left and the preview area on the right. Do not put a help mark on the tab
- [X] T011 [P] [US1] Implement canvas cropping in `src/helpers/imageCutterCrop.ts`. Decode the source, draw each cell rectangle, and export `image/png` or `image/jpeg` to match the source type. Name pieces `cut-r{row}-c{col}.png` or `.jpg` in reading order from the top-left
- [X] T012 [US1] Create `src/components/organisms/cards/CardImageCutterPanel.tsx` with a PNG/JPEG file input. On load, store `CutterSourceImage` in `src/store/atoms/imageCutterAtom.ts`, read DPI with `src/helpers/imageCutterDpi.ts`, and rebuild the regular grid with `src/helpers/imageCutterGrid.ts`. Replacing the image rebuilds the regular grid and clears previous line edits. Rejected files keep the previous image if one is loaded
- [X] T013 [US1] Add millimetre fields in `src/components/organisms/cards/CardImageCutterPanel.tsx` for cell width, cell height, horizontal gap, vertical gap, and the four margins. Empty, negative, or non-numeric input keeps the last valid value. Cell width and cell height must be greater than zero. Either gap and any margin may be zero
- [X] T014 [US1] Add the margin lock in `src/components/organisms/cards/CardImageCutterPanel.tsx`. Lock starts on. When locked, changing any margin copies that value to all four sides. Unlocking keeps the four current values and allows each side on its own. Turning the lock back on sets all four margins to the current top margin
- [X] T015 [US1] Put help marks with `FieldWithHelp` from `src/components/atoms/FieldWithHelp.tsx` on cell size, horizontal gap, vertical gap, margin, and margin-lock controls in `src/components/organisms/cards/CardImageCutterPanel.tsx`. Do not put help marks on Cut, ZIP, Add line, Delete line, or the section tab
- [X] T016 [US1] Cut the current cells from `src/components/organisms/cards/CardImageCutterPanel.tsx` with `src/helpers/imageCutterCrop.ts`. Hold the resulting `CutPiece` files in `src/store/atoms/imageCutterAtom.ts` until the destination choice is made. Disable Cut when no source image is loaded or the grid produces no complete cell, and show why
- [X] T017 [US1] After a successful cut, ask ZIP only, Cards deck only, both, or cancel in `src/components/organisms/cards/CardImageCutterPanel.tsx`. Cancel downloads nothing, leaves the deck unchanged, and keeps the pieces available so the user can choose again without cutting twice
- [X] T018 [US1] On ZIP only or both, pack pieces with `zipStore` from `src/helpers/projectZip.ts` and download `image-cutter.zip` from `src/components/organisms/cards/CardImageCutterPanel.tsx`. ZIP only must leave the Cards deck unchanged
- [X] T019 [US1] On deck only or both, append each piece as a front with `importCardFronts` from `src/helpers/importCardImages.ts` in reading order from `src/components/organisms/cards/CardImageCutterPanel.tsx`. Deck only must not download a ZIP
- [X] T020 [US1] Confirm a regular cut from `src/helpers/imageCutterGrid.ts` and `src/helpers/imageCutterCrop.ts` leaves margin bands and both gap bands out of the pieces, keeps leftover right/bottom strips out, and matches cell millimetre size within 0.2 mm

**Checkpoint**: User Story 1 is fully functional and testable independently (quickstart V1, V2, V4)

---

## Phase 4: User Story 2 - See the Cut Grid on a Zoomable Preview (Priority: P1)

**Goal**: After an image is loaded, the user sees that image with current cut lines. Size, gap, and margin changes update the lines immediately. The preview can be zoomed and panned while the image and lines stay aligned.

**Independent Test**: Load an image, change cell size, horizontal gap, vertical gap, and margins, and confirm the overlay lines follow those values. Zoom in, pan, and confirm the image and lines stay aligned. See quickstart V3.

### Implementation for User Story 2

- [X] T021 [P] [US2] Create `src/components/molecules/ImageCutterPreview.tsx` that draws the source image and current cell-edge lines in one transformed layer. Reuse the zoom-control, wheel-zoom, and drag-to-pan pattern from `src/components/molecules/CardsSheetPreview.tsx`
- [X] T022 [US2] Show `src/components/molecules/ImageCutterPreview.tsx` on the right side of `src/components/organisms/cards/CardImageCutterPanel.tsx`. When no image is loaded, show that an image is needed and keep Cut unavailable
- [X] T023 [US2] Rebuild the regular grid in `src/helpers/imageCutterGrid.ts` and refresh `src/components/molecules/ImageCutterPreview.tsx` immediately when cell width, cell height, horizontal gap, vertical gap, any margin, or the margin lock changes, without reloading the image
- [X] T024 [US2] Keep image and cut lines aligned in `src/components/molecules/ImageCutterPreview.tsx` while zooming and panning. Preview zoom and pan are viewing aids only and must not change the cut
- [X] T025 [US2] Draw unequal side margins correctly in `src/components/molecules/ImageCutterPreview.tsx`: the grid starts after each side’s own left, top, right, and bottom margin

**Checkpoint**: User Stories 1 and 2 both work independently (quickstart V3)

---

## Phase 5: User Story 3 - Add, Move, and Delete Cut Lines (Priority: P2)

**Goal**: After the regular grid is built, the user can add, drag, and delete horizontal and vertical cut lines on that same grid. The next cut uses the edited lines. Changing size, gap, margin, or lock rebuilds the regular grid.

**Independent Test**: Add a line, drag it, delete it, and confirm the preview and the cut pieces follow the edited lines. See quickstart V5.

### Implementation for User Story 3

- [X] T026 [US3] Extend `src/helpers/imageCutterGrid.ts` so added, moved, or deleted lines update `CutLine` and `CutterCell` state. Adding a line splits crossed cells with no extra gap. Moving a line moves every cell edge on that line. Deleting a line merges the two neighboring bands. Two lines of the same orientation at the same position count as one cut. Deleting every inner cut line leaves one piece inside the outer margins
- [X] T027 [US3] Add horizontal and vertical line buttons in `src/components/organisms/cards/CardImageCutterPanel.tsx`. Place a new line through the current view center, clamped to the image. Do not put help marks on those buttons
- [X] T028 [US3] Make lines selectable and draggable in `src/components/molecules/ImageCutterPreview.tsx` with pointer capture. A horizontal line moves only in Y. A vertical line moves only in X. Clamp both to the image. Update the preview as the line moves
- [X] T029 [US3] Add a Delete control in `src/components/organisms/cards/CardImageCutterPanel.tsx` that removes the selected line and joins neighboring cells. Do not put a help mark on Delete
- [X] T030 [US3] Cut the edited cells from `src/components/organisms/cards/CardImageCutterPanel.tsx` so pieces match the regions bounded by the remaining lines, image edges, and any remaining gap bands
- [X] T031 [US3] When cell size, either gap, any margin, or the margin lock changes, rebuild the regular grid in `src/helpers/imageCutterGrid.ts` and replace line edits from the previous grid

**Checkpoint**: User Story 3 is independently functional (quickstart V5)

---

## Phase 6: User Story 4 - Keep Cutter Work with the Project (Priority: P3)

**Goal**: Saving a project stores the cutter image, settings, lock, and cut lines. Opening that project restores the Image cutter so the user can preview and cut again without choosing the image a second time. A new project clears the cutter.

**Independent Test**: Load an image, change the grid, save the project, start a new project, open the saved file, and confirm the cutter image, settings, lock, and lines return. See quickstart V6.

### Implementation for User Story 4

- [X] T032 [US4] Keep project version 2 in `src/helpers/projectFile.ts` and add an optional `cutter` manifest field matching `specs/013-image-cutter/contracts/image-cutter-contract.md`. When a source image is loaded, save archive entry `cutter.png` or `cutter.jpg` with the image bytes. Do not store preview zoom or pan
- [X] T033 [US4] Restore cutter settings, lines, cells, and the source image in `src/helpers/projectFile.ts` when opening a project. Older projects without `cutter` use default settings and no source image. If settings restore but the source image is missing, keep the settings, ask for an image, and keep Cut unavailable until an image is chosen
- [X] T034 [US4] Clear cutter image, settings, lines, cells, and pending pieces in `resetWorkspace` in `src/helpers/projectFile.ts`, including revoking the cutter object URL. Defaults must restore the margin lock on
- [X] T035 [US4] Confirm a saved project with cutter data still restores Cards deck, Booklet, and Markers in `src/helpers/projectFile.ts` the same way it does today

**Checkpoint**: All user stories are independently functional (quickstart V6)

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Localization, documentation, regression checks, and end-to-end validation

- [X] T036 [P] Confirm Image cutter labels, help, empty states, and error messages follow English and Spanish in `src/i18n/messages.ts`, `src/components/organisms/cards/CardImageCutterPanel.tsx`, and `src/components/molecules/ImageCutterPreview.tsx`
- [X] T037 [P] Update `README.md` Cards workspace and how-to sections so Image cutter is listed with the other Cards configuration tabs
- [X] T038 Confirm Cards PDF Generate, Booklet, and Markers flows stay unchanged in `src/helpers/generateCardsPdf.ts` and the existing workspace tabs
- [X] T039 Run `npm run lint` and `npm run build` from repository root `package.json`
- [X] T040 Run the validation scenarios in `specs/013-image-cutter/quickstart.md` in the browser, including ZIP download, deck append, preview zoom/pan, line edits, and project save/open

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion — BLOCKS all user stories
- **User Stories (Phase 3+)**: All depend on Foundational phase completion
  - Sequential priority order is safest because US2–US4 extend the same Image cutter panel
  - US2 needs the US1 panel and source image; US3 needs the US2 preview; US4 needs cutter session state
- **Polish (Final Phase)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) — no dependencies on other stories. MVP
- **User Story 2 (P1)**: Can start after US1 has a panel and loaded image — independently testable by loading an image, changing the grid, and zooming/panning
- **User Story 3 (P2)**: Depends on the US2 preview — independently testable by adding, dragging, deleting, and cutting
- **User Story 4 (P3)**: Depends on cutter session state from US1–US3 — independently testable by save, new project, and reopen

### Within Each User Story

- Models/helpers before UI
- Core implementation before integration
- Story complete before moving to next priority

### Parallel Opportunities

- T002 can run in parallel with T001
- T006 and T009 can run in parallel with T003–T005 and T007–T008
- T011 can run in parallel with T010
- T021 can start in `src/components/molecules/ImageCutterPreview.tsx` while T010–T020 finish the US1 panel, as long as the preview is wired after the panel exists
- T036 can run in parallel with T037 after the stories are done
- US1–US3 share `src/components/organisms/cards/CardImageCutterPanel.tsx`, so those panel edits should stay sequential

---

## Parallel Example: User Story 1

```bash
# After foundation, crop helper work can run beside the Cards tab:
Task: "T010 [US1] Add an Image cutter tab to src/components/organisms/CardsSettings.tsx"
Task: "T011 [P] [US1] Implement canvas cropping in src/helpers/imageCutterCrop.ts"

# Panel edits stay sequential in src/components/organisms/cards/CardImageCutterPanel.tsx:
Task: "T012 [US1] Create CardImageCutterPanel with a PNG/JPEG file input"
Task: "T013 [US1] Add millimetre fields for cell size, gaps, and margins"
```

---

## Parallel Example: User Story 2

```bash
# Preview component can be built in its own file:
Task: "T021 [P] [US2] Create src/components/molecules/ImageCutterPreview.tsx"
Task: "T023 [US2] Rebuild the regular grid in src/helpers/imageCutterGrid.ts when settings change"
```

---

## Parallel Example: User Story 3

```bash
# Grid mutation lives in the helper; drag UI lives in the preview:
Task: "T026 [US3] Extend src/helpers/imageCutterGrid.ts for add, move, and delete"
Task: "T028 [US3] Make lines selectable and draggable in src/components/molecules/ImageCutterPreview.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL — blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test User Story 1 independently with quickstart V1, V2, and V4
5. Demo the regular-grid cut if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → MVP cut, ZIP, and deck choice
3. Add User Story 2 → Test independently → Zoomable aligned preview
4. Add User Story 3 → Test independently → Line add, move, delete
5. Add User Story 4 → Test independently → Project save and open
6. Polish: Spanish, README, lint, build, quickstart

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1 panel, cut, and destination choice
   - Developer B: `src/helpers/imageCutterCrop.ts` and later `src/components/molecules/ImageCutterPreview.tsx`
   - Developer C: Spanish strings in `src/i18n/messages.ts`
3. Integrate panel UI sequentially because US1–US3 share `src/components/organisms/cards/CardImageCutterPanel.tsx`

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Do not add automated test tasks; the spec did not request TDD
- Commit after each task or logical group only when the user asks
- Stop at any checkpoint to validate the story independently
- Avoid editing `src/components/organisms/cards/CardImageCutterPanel.tsx` from two stories at the same time
- Start implementation on `feature/image-cutter` from `develop`

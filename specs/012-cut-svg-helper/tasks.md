# Tasks: Card Cut SVG Helper

**Input**: Design documents from `/specs/012-cut-svg-helper/`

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

- [X] T001 Start from `develop` on `feature/cut-svg-helper`. Do not implement on `main` or `develop`. Confirm `npm install` and `npm run dev` start the current app from repository root `package.json`
- [X] T002 [P] Confirm no new UI framework or npm package is added; keep Vite 7, React 19, MUI 7, and Jotai 2 per `specs/012-cut-svg-helper/plan.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared geometry helper and bilingual strings that every story needs

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T003 Create `src/helpers/cardCutGridSvg.ts` that reads first-sheet trim slots only from `computeCardsLayout(settings, advancedSlots)` in `src/helpers/computeCardsLayout.ts`. Slot validation: width and height must be greater than 0. Empty layout → no slots. Later sheets reuse the same slots and are ignored. Do not read `cardsDeckAtom` for geometry
- [X] T004 Compute `CutGridBounds` in `src/helpers/cardCutGridSvg.ts`: `originXMm` = minimum slot `xMm`; `originYMm` = minimum slot `yMm`; `widthMm` = maximum right edge minus `originXMm`; `heightMm` = maximum bottom edge minus `originYMm`. If there are no slots, bounds are absent. For a regular grid, `widthMm = cols * cardWidth + (cols - 1) * gapX` and `heightMm = rows * cardHeight + (rows - 1) * gapY`. Bleed and margin are not included
- [X] T005 Translate each slot into a `CutGridRect` in `src/helpers/cardCutGridSvg.ts`: `xMm` = `slot.xMm - originXMm`; `yMm` = `slot.yMm - originYMm`; `widthMm` and `heightMm` stay the slot trim size; one rect per first-sheet slot, including empty slots
- [X] T006 Emit SVG markup in `src/helpers/cardCutGridSvg.ts` with root `width` and `height` in `mm`, `viewBox` in the same millimetre units, one `<rect>` per slot, `fill="#000000"`, no stroke, and no background rectangle. Download file name is `card-cut-grid.svg`. Return no SVG when slots are empty
- [X] T007 [P] Add English and Spanish strings in `src/i18n/messages.ts` for the radius label, radius help, size note, download button, and empty-grid message

**Checkpoint**: Foundation ready — user story implementation can now begin

---

## Phase 3: User Story 1 - Download a Cut Drawing That Matches the Card Grid (Priority: P1) 🎯 MVP

**Goal**: From the Cut marks window the user can download one SVG whose black filled rectangles match the first-sheet card grid in trim size, relative position, and gaps, inside a tight box with no sheet margin.

**Independent Test**: Configure a known card size, layout, and gaps, download the SVG from the Cut marks window, and confirm one black rectangle sits on each first-sheet card slot at the same size and relative position, and that the file size matches the tight grid box. See quickstart V1–V2.

### Implementation for User Story 1

- [X] T008 [US1] Read current layout from `src/store/atoms/cardsLayoutAtom.ts` and advanced slots from `src/store/atoms/cardsAdvancedSlotsAtom.ts` in `src/components/organisms/cards/CardCutMarksPanel.tsx`, then build the drawing with `src/helpers/cardCutGridSvg.ts`
- [X] T009 [US1] Add a download button in `src/components/organisms/cards/CardCutMarksPanel.tsx` that saves `card-cut-grid.svg` with a Blob URL and a temporary anchor. Do not put a help mark on the button
- [X] T010 [US1] Keep the helper available in `src/components/organisms/cards/CardCutMarksPanel.tsx` when cut-mark style is None. Cut-mark style and cut-mark color must not change the SVG shapes
- [X] T011 [US1] Include every first-sheet slot in the download from `src/helpers/cardCutGridSvg.ts`, including empty slots and a deck with no card images. Empty slots must not shrink the SVG canvas. Cards that continue onto later sheets must not add more rectangles
- [X] T012 [US1] If the current layout has no card slots, disable download in `src/components/organisms/cards/CardCutMarksPanel.tsx` and show the empty-grid message from `src/i18n/messages.ts`

**Checkpoint**: User Story 1 is fully functional and testable independently (quickstart V1–V2)

---

## Phase 4: User Story 2 - Set the Corner Radius (Priority: P1)

**Goal**: The user can set a corner radius in millimetres. Every rectangle uses that radius. Size, position, and canvas size stay unchanged.

**Independent Test**: Set a non-zero radius, download the SVG, and confirm every rectangle uses that radius while size, position, and canvas size stay the same as with a zero radius. See quickstart V3.

### Implementation for User Story 2

- [X] T013 [US2] Keep corner radius in local state in `src/components/organisms/cards/CardCutMarksPanel.tsx`. Default `0`. Do not write it to `src/store/atoms/cardsLayoutAtom.ts` or the project file
- [X] T014 [US2] Add a numeric radius field with `FieldWithHelp` in `src/components/organisms/cards/CardCutMarksPanel.tsx`. Help text must say the radius applies to every card shape in the downloaded drawing
- [X] T015 [US2] Apply the same `rx` and `ry` to every rectangle in `src/helpers/cardCutGridSvg.ts`. Radius `0` must produce square corners. A larger valid radius must produce rounded corners
- [X] T016 [US2] Clamp a committed radius in `src/helpers/cardCutGridSvg.ts` to a finite number `>= 0` and `<= min(widthMm, heightMm) / 2` of the smallest slot. Invalid input keeps the last valid value. Changing radius must not change bounds or rect positions

**Checkpoint**: User Stories 1 and 2 both work independently (quickstart V3)

---

## Phase 5: User Story 3 - See the Full Drawing Size (Priority: P2)

**Goal**: The Cut marks window shows the full SVG width and height in millimetres before download. The note matches the tight grid box and the downloaded file.

**Independent Test**: Open the Cut marks window, read the size note, download the SVG, and confirm the note’s width and height match the file’s canvas size. See quickstart V4.

### Implementation for User Story 3

- [X] T017 [US3] Show an information note in `src/components/organisms/cards/CardCutMarksPanel.tsx` with the full SVG width and height in millimetres from `CutGridBounds` in `src/helpers/cardCutGridSvg.ts`
- [X] T018 [US3] Update the size note in `src/components/organisms/cards/CardCutMarksPanel.tsx` when card size, rows, columns, gaps, or layout change the grid extent. For a regular grid, width equals the card widths plus the horizontal gaps between them, and height equals the card heights plus the vertical gaps between them
- [X] T019 [US3] Keep the size note unchanged in `src/components/organisms/cards/CardCutMarksPanel.tsx` when only the corner radius or only the sheet margin changes. When there are no slots, the note shows no grid size

**Checkpoint**: User Story 3 is independently functional (quickstart V4)

---

## Phase 6: User Story 4 - Keep the Drawing Aligned After Layout Changes (Priority: P2)

**Goal**: After size, gap, layout mode, or advanced slot changes, the next download matches the new first-sheet grid. Gutterfold, stacked, and advanced layouts use the same relative slot sizes and spacing as the cards.

**Independent Test**: Change one layout setting, download again, and confirm the new SVG matches the updated first-sheet card grid inside a tight bounding box. See quickstart V5.

### Implementation for User Story 4

- [X] T020 [US4] Rebuild the drawing in `src/components/organisms/cards/CardCutMarksPanel.tsx` from the latest `computeCardsLayout` result whenever layout settings or advanced slots change, so a later download has no leftover rectangles from the previous layout
- [X] T021 [US4] Confirm gutterfold, stacked, and advanced layouts in `src/helpers/cardCutGridSvg.ts` use the first-sheet slots from `src/helpers/computeCardsLayout.ts`: gutterfold includes the mirrored lower half; stacked yields one rectangle whose canvas size equals that card size; advanced slots keep each slot’s own size and relative position
- [X] T022 [US4] Confirm a margin-only change does not change SVG canvas size or rectangle positions inside the tight box in `src/helpers/cardCutGridSvg.ts`. Confirm a deck with no images still produces the configured first-sheet grid

**Checkpoint**: All user stories are independently functional (quickstart V5)

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Localization, regression checks, and end-to-end validation

- [X] T023 [P] Confirm helper labels, the size note, radius help, and the empty-grid message follow English and Spanish in `src/i18n/messages.ts` and `src/components/organisms/cards/CardCutMarksPanel.tsx`
- [X] T024 Confirm printed cut marks and Cards PDF Generate are unchanged in `src/helpers/cardCutMarks.ts` and `src/helpers/generateCardsPdf.ts`
- [X] T025 Run `npm run lint` and `npm run build` from repository root `package.json`
- [X] T026 Run the validation scenarios in `specs/012-cut-svg-helper/quickstart.md` in the browser, including download of `card-cut-grid.svg`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion — BLOCKS all user stories
- **User Stories (Phase 3+)**: All depend on Foundational phase completion
  - Sequential priority order is safest because US2–US4 extend the same Cut marks panel
  - US3 and US4 can start after US1 if the helper already returns bounds
- **Polish (Final Phase)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) — no dependencies on other stories. MVP
- **User Story 2 (P1)**: Can start after Foundational (Phase 2) — uses the US1 download path; independently testable by comparing a 0 mm download with a rounded download
- **User Story 3 (P2)**: Can start after Foundational (Phase 2) — uses bounds from the helper; independently testable by comparing the note with the downloaded file
- **User Story 4 (P2)**: Depends on US1 download working — independently testable by changing layout and downloading again

### Within Each User Story

- Models/helpers before UI
- Core implementation before integration
- Story complete before moving to next priority

### Parallel Opportunities

- T002 can run in parallel with T001
- T007 can run in parallel with T003–T006
- T023 can run in parallel with T024 after the stories are done
- US2 radius UI (T014) and US3 size note (T017) touch the same panel file, so they should not be edited in parallel

---

## Parallel Example: User Story 1

```bash
# After foundation, these US1 tasks share CardCutMarksPanel.tsx and should stay sequential:
Task: "T008 [US1] Read current layout ... in src/components/organisms/cards/CardCutMarksPanel.tsx"
Task: "T009 [US1] Add a download button in src/components/organisms/cards/CardCutMarksPanel.tsx"

# Helper work can stay in src/helpers/cardCutGridSvg.ts:
Task: "T011 [US1] Include every first-sheet slot in the download from src/helpers/cardCutGridSvg.ts"
```

---

## Parallel Example: User Story 2

```bash
# Radius state and field live in the panel; geometry lives in the helper:
Task: "T013 [US2] Keep corner radius in local state in src/components/organisms/cards/CardCutMarksPanel.tsx"
Task: "T015 [US2] Apply the same rx and ry to every rectangle in src/helpers/cardCutGridSvg.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL — blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test User Story 1 independently with quickstart V1–V2
5. Demo the download if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → MVP download of the cut grid
3. Add User Story 2 → Test independently → Rounded corners
4. Add User Story 3 → Test independently → Size note
5. Add User Story 4 → Test independently → Layout-mode coverage
6. Polish: lint, build, bilingual check, quickstart

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1 download path
   - Developer B: User Story 2 radius helper rules in `src/helpers/cardCutGridSvg.ts`
   - Developer C: User Story 3 size-note copy in `src/i18n/messages.ts`
3. Integrate panel UI sequentially because US1–US4 share `src/components/organisms/cards/CardCutMarksPanel.tsx`

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Do not add automated test tasks; the spec did not request TDD
- Commit after each task or logical group only when the user asks
- Stop at any checkpoint to validate the story independently
- Avoid editing `src/components/organisms/cards/CardCutMarksPanel.tsx` from two stories at the same time

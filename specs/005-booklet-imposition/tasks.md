---

description: "Task list for booklet imposition workspace"
---

# Tasks: Booklet Imposition Workspace

**Input**: Design documents from `/specs/005-booklet-imposition/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Not requested in the feature specification — no automated test tasks. Validation is manual via `specs/005-booklet-imposition/quickstart.md`.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

**Aesthetic constraint**: Booklet UI MUST match Markers (`MarkersWorkspace` grid, `sectionCardSx`, accents, upload/Generate chrome) per plan + contract §1.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- Single Vite React project: `src/` at repository root
- Feature docs: `specs/005-booklet-imposition/`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm baseline pieces this feature extends; no new packages

- [x] T001 Verify baseline files exist: `src/components/organisms/BookletWorkspace.tsx` (placeholder), `src/components/organisms/MarkersWorkspace.tsx`, `src/components/organisms/Settings.tsx`, `src/theme/accents.ts`, `src/helpers/mmToPdfPoints.ts`, `src/helpers/renderPdfPage.ts`, `src/components/molecules/UploadInput.tsx`
- [x] T002 [P] Confirm no new npm packages are required (`package.json`); pdf-lib, pdfjs-dist, MUI, jotai already available

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Booklet-only atoms and shared layout/imposition helpers used by all stories

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T003 [P] Create `src/store/atoms/bookletSourcePdfAtom.ts` exporting type `{ file: File; url: string } | undefined` (or equivalent), default unset, and `useBookletSourcePdfAtom` — isolated from `mainPDFAtom` / `markerPDFAtom` (`specs/005-booklet-imposition/data-model.md` SourceBookletPdf)
- [x] T004 [P] Create `src/store/atoms/bookletContentHeightMmAtom.ts` exporting a `number` atom with a sensible default that fits A4 landscape minus outer bleed (e.g. within ~210 mm usable height), fractional allowed, and `useBookletContentHeightMmAtom` (`data-model.md` BookletLayoutSettings.contentHeightMm)
- [x] T005 [P] Create `src/store/atoms/bookletGapMmAtom.ts` exporting a `number` atom default `0` (signed: negative = overlap, `0` = touch, positive = separate), fractional allowed, and `useBookletGapMmAtom` (`data-model.md` gapMm)
- [x] T006 Create `src/helpers/computeBookletLayout.ts` exporting A4 landscape constants via `mmToPdfPoints(297)` × `mmToPdfPoints(210)`, `BLEED_MM = 5`, and `computeBookletLayout(input)` → `BookletLayoutResult` with `leftRect`/`rightRect`, clamped `contentHeightPt`/`gapPt`, `layoutClamped: boolean`, `clampWarning: string | null`; outer bleed reserved on outer edges only; no bleed on gap-facing sides; clamp when height/gap would not fit (FR-016, research R3, contract §4)
- [x] T007 [P] Create `src/helpers/bookletImposition.ts` exporting pad-to-multiple-of-4 and sheet slots for short-edge duplex: sheet `i` front `N-2i | 2i+1`, back `2i+2 | N-2i-1` (1-based; `null` = blank pad) per research R2 / contract §5 / FR-007 / FR-015

**Checkpoint**: Foundation ready — booklet atoms + layout + imposition helpers in place

---

## Phase 3: User Story 1 - Load a Single-Page-Per-Sheet Source PDF (Priority: P1) 🎯 MVP

**Goal**: Booklet tab uses Markers-parity layout; user can upload one source PDF; empty state until loaded; Generate stays unavailable without a file

**Independent Test**: Open Booklet → prompted to choose PDF / Generate unavailable → upload multi-page PDF → file associated and page count known; replace PDF updates association (spec US1; quickstart V2)

### Implementation for User Story 1

- [x] T008 [US1] Rewrite `src/components/organisms/BookletWorkspace.tsx` to mirror `MarkersWorkspace` grid (`{ xs: '1fr', md: '340px 1fr' }`, `gap: 3`): left settings column, right preview card with `sectionCardSx(accents.preview)` and titled preview region (contract §1 aesthetic parity; quickstart V1)
- [x] T009 [US1] Create `src/components/organisms/BookletSettings.tsx` with a Source section using `sectionCardSx(accents.main)` + icon header pattern from `Settings.tsx`, wiring `UploadInput` to set `bookletSourcePdfAtom` (create object URL; revoke prior URL on replace); show loaded file name and page count once known (FR-001, FR-002)
- [x] T010 [US1] In `BookletSettings.tsx`, keep Generate disabled (or blocked with clear message) when no source PDF is loaded (FR-012); empty/waiting preview area when unset (FR-005 empty state)
- [x] T011 [US1] Load PDF page count for booklet source (reuse `loadPdf` or pdf.js/`pdf-lib` pattern from Markers) so US1 acceptance “page count is known” is met; treat each page as one booklet content page (FR-002)
- [ ] T012 [US1] Manually validate quickstart V1–V2 in `specs/005-booklet-imposition/quickstart.md` (aesthetic parity + load/empty Generate)

**Checkpoint**: Booklet tab looks like Markers and accepts a source PDF — MVP slice

---

## Phase 4: User Story 2 - Set Booklet Content Height and Inter-Page Gap (Priority: P1)

**Goal**: User sets content height (mm) and signed gap (mm); values drive layout; clamp warning when settings cannot fit

**Independent Test**: Change height/gap → stored and used by layout; gap `0` / positive / negative behave as touch / separate / overlap; oversized values clamp with visible warning (spec US2; quickstart V3–V4)

### Implementation for User Story 2

- [x] T013 [US2] Add Content height (mm) and Inter-page gap (mm) number `TextField`s (`type="number"`, fractional `step` ≤ `0.1`) in a `sectionCardSx(accents.marker)` section of `src/components/organisms/BookletSettings.tsx`, bound to `bookletContentHeightMmAtom` and `bookletGapMmAtom`; empty/invalid → last valid or defaults (FR-003, FR-004)
- [x] T014 [US2] Wire `computeBookletLayout` from current atoms + source page size in `BookletSettings.tsx` (and/or shared hook); when `layoutClamped` is true, show a visible MUI `Alert` or helper warning; Generate remains allowed once a PDF is loaded (FR-016, SC-008)
- [ ] T015 [US2] Manually validate quickstart V3–V4 in `specs/005-booklet-imposition/quickstart.md` (height/gap behavior + clamp warning)

**Checkpoint**: Height and gap controls drive clamped layout with user-visible feedback

---

## Phase 5: User Story 3 - Live Booklet Preview (Priority: P1)

**Goal**: One A4 landscape sheet preview updates live with height/gap (crosses/bleed indication); empty when no PDF

**Independent Test**: With PDF loaded, sheet preview shows paired pages; changing height/gap updates promptly; no PDF → empty state (spec US3; quickstart V3)

### Implementation for User Story 3

- [x] T016 [US3] Create `src/components/molecules/BookletSheetPreview.tsx` that renders **one** A4 landscape sheet (default `sheetIndex = 0`) using shared `computeBookletLayout` + `bookletImposition` slots and `renderPdfPage` (pdf.js) for left/right pages or blank pads; show gap, outer bleed indication, and cutting-cross marks consistent with Generate intent (FR-005, contract §7)
- [x] T017 [US3] Mount `BookletSheetPreview` in the right column of `src/components/organisms/BookletWorkspace.tsx`; subscribe to booklet source/height/gap atoms so preview updates without Generate (SC-003, SC-004)
- [ ] T018 [US3] Manually validate live preview scenarios in `specs/005-booklet-imposition/quickstart.md` V3 (and empty state from V2)

**Checkpoint**: Live one-sheet preview matches layout helper behavior

---

## Phase 6: User Story 4 - Generate Duplex Booklet PDF on A4 Landscape (Priority: P1)

**Goal**: Generate produces A4 landscape saddle-stitch PDF (short-edge order), scaled to content height, with gap, outer 5 mm bleed, cutting crosses; opens in new tab

**Independent Test**: Generate 8-page and 5-page sources → A4 landscape pages, correct front/back order, crosses, outer bleed only, padding; result opens in new tab (spec US4; quickstart V5–V7)

### Implementation for User Story 4

- [x] T019 [US4] Create `src/helpers/generateBooklet.ts` that loads source via pdf-lib, pads with blanks, builds sheets per `bookletImposition`, places pages with `computeBookletLayout`, draws **5 mm outer-only bleed** (no gap-facing bleed), draws cutting crosses at trim corners, and returns a blob URL (FR-006–FR-011, FR-015, contract §6)
- [x] T020 [US4] Add Generate section in `src/components/organisms/BookletSettings.tsx` using `sectionCardSx(accents.generate)`, progress indicator pattern from Markers `Settings.tsx`, optional short-edge duplex hint, call `generateBooklet`, then `window.open(blobUrl, '_blank')` on success (FR-013)
- [ ] T021 [US4] Manually validate quickstart V5–V7 in `specs/005-booklet-imposition/quickstart.md` (size/bleed/crosses, short-edge order for 8 pages, padding for 5 pages)

**Checkpoint**: Printable duplex booklet PDF is the Booklet tab deliverable

---

## Phase 7: User Story 5 - Booklet Tab Isolation from Markers (Priority: P2)

**Goal**: Booklet and Markers keep independent state and Generate; switching tabs does not break either workflow

**Independent Test**: Configure Markers → switch to Booklet → generate booklet → return to Markers; Markers still works; Booklet did not overwrite Markers atoms (spec US5; quickstart V8)

### Implementation for User Story 5

- [x] T022 [US5] Audit `src/components/organisms/BookletSettings.tsx`, `BookletSheetPreview.tsx`, and `generateBooklet.ts` to ensure they do not read/write `mainPDFAtom`, `markerPDFAtom`, `offsetAtom`, `printerTransformAtom`, or cut atoms; Booklet Generate must not apply Markers cuts or printer compensation (FR-014, assumptions)
- [x] T023 [US5] Confirm `src/App.tsx` still switches Markers/Booklet tabs without unmounting shared destructive state incorrectly; Markers workspace unchanged
- [ ] T024 [US5] Manually validate quickstart V8 in `specs/005-booklet-imposition/quickstart.md` (Markers isolation)

**Checkpoint**: Both tabs coexist safely

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Docs, lint, full quickstart pass

- [x] T025 [P] Update `README.md` (if present) with Booklet tab usage: upload, height, gap, short-edge duplex, outer bleed note
- [x] T026 Run `npm run lint` and fix any issues introduced by Booklet files
- [ ] T027 Run full manual validation of `specs/005-booklet-imposition/quickstart.md` V1–V8

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Setup — **BLOCKS** all user stories
- **US1 (Phase 3)**: After Foundational — MVP
- **US2 (Phase 4)**: After US1 shell (settings host) — needs atoms + `computeBookletLayout`
- **US3 (Phase 5)**: After US2 controls (or parallel once layout helper + source atom exist) — needs layout + source
- **US4 (Phase 6)**: After foundational imposition/layout; ideally after US2 for Generate UX in same settings panel
- **US5 (Phase 7)**: After US4 Generate wired
- **Polish (Phase 8)**: After desired stories complete

### User Story Dependencies

- **US1 (P1)**: After Foundational — no dependency on other stories
- **US2 (P1)**: Builds on US1 `BookletSettings` host; uses T006 layout helper
- **US3 (P1)**: Uses T006/T007 + source atom; mounts into US1 workspace grid
- **US4 (P1)**: Uses T006/T007; Generate UI in `BookletSettings`
- **US5 (P2)**: Verification after Booklet Generate exists; no new Markers features

### Parallel Opportunities

- T002 with T001
- T003, T004, T005, T007 in parallel during Foundational (T006 before stories that need clamp UI)
- After Foundational: preview (US3) and generate helper (T019) can proceed in parallel once layout/imposition exist
- T025 docs parallel with T026 lint once code is stable

---

## Parallel Example: Foundational

```bash
Task: "Create src/store/atoms/bookletSourcePdfAtom.ts"
Task: "Create src/store/atoms/bookletContentHeightMmAtom.ts"
Task: "Create src/store/atoms/bookletGapMmAtom.ts"
Task: "Create src/helpers/bookletImposition.ts"
# Then:
Task: "Create src/helpers/computeBookletLayout.ts"
```

## Parallel Example: After layout helpers

```bash
Task: "Create BookletSheetPreview.tsx (US3)"
Task: "Create generateBooklet.ts (US4)"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational
3. Complete Phase 3: US1 (Markers-parity shell + PDF load)
4. **STOP and VALIDATE**: quickstart V1–V2
5. Continue US2 → US3 → US4 for a usable Generate path

### Incremental Delivery

1. Setup + Foundational → atoms/helpers ready
2. US1 → upload + aesthetic shell
3. US2 → height/gap + clamp warning
4. US3 → live sheet preview
5. US4 → Generate booklet PDF
6. US5 → isolation check
7. Polish → README + lint + full quickstart

### Suggested MVP scope

**US1 only** for first demo (tab looks right + PDF loads). Practical first shippable increment is **US1–US4** (load → settings → preview → Generate).

---

## Notes

- [P] tasks = different files, no dependencies
- No automated test tasks (not requested)
- Quote constraints: bleed **5 mm** outer only; gap signed; pad ×4; short-edge flip; clamp + warn; one-sheet preview; Markers aesthetic parity
- Commit after each task or logical group when asked
- Stop at checkpoints to validate each story independently

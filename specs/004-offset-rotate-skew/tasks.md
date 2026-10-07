---

description: "Task list for final PDF offset, rotate, and skew (even/odd pages)"
---

# Tasks: Final PDF Offset, Rotate, and Skew (Even/Odd Pages)

**Input**: Design documents from `/specs/004-offset-rotate-skew/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Not requested in the feature specification — no automated test tasks. Validation is manual via `specs/004-offset-rotate-skew/quickstart.md`.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- Single Vite React project: `src/` at repository root
- Feature docs: `specs/004-offset-rotate-skew/`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm baseline pieces this feature extends

- [x] T001 Verify baseline files exist: `src/components/organisms/Settings.tsx`, `src/helpers/generateMarkers.ts`, `src/components/molecules/OverlayPreview.tsx`, `src/store/atoms/offsetAtom.ts` (marker alignment — must remain distinct)
- [x] T002 [P] Confirm no new npm packages are required (`package.json`); pdf-lib matrix/clip operators and MUI number fields are available

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared types, unit conversion, CTM builder, and identity helpers used by all stories

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T003 [P] Create `src/store/atoms/printerTransformAtom.ts` exporting `PageTransform` (`offsetXMm`, `offsetYMm`, `rotationDeg`, `skewMm` — all `number`, default `0`, fractional allowed per FR-013), `PrinterCompensationSettings` `{ odd: PageTransform; even: PageTransform }` with both groups defaulting to zeros, and `usePrinterTransformAtom` / default atom export (`specs/004-offset-rotate-skew/data-model.md`)
- [x] T004 [P] Create `src/helpers/mmToPdfPoints.ts` exporting `MM_TO_PT = 72 / 25.4` and `mmToPdfPoints(mm: number): number` per `specs/004-offset-rotate-skew/contracts/printer-compensation-contract.md` §3
- [x] T005 Create `src/helpers/pageTransformMatrix.ts` that builds a 6-number CTM `[a,b,c,d,e,f]` for page size `w,h` and a `PageTransform` using order **offset → rotation → skew**: `offsetX_pt = offsetXMm * MM_TO_PT`, `offsetY_pt = -offsetYMm * MM_TO_PT`, rotation `θ` radians CCW about top center `(w/2, h)`, skew `s = skew_pt / h` with matrix `[1, 0, -s, 1, s*h, 0]` (contract §4 / research R3); export `isIdentityPageTransform(t)` when all four fields are `0`
- [x] T006 [P] Create `src/helpers/applyPrinterCompensation.ts` that takes a composed `PDFDocument`, `PrinterCompensationSettings`, and returns a new same-size-page `PDFDocument`: for each page index `i`, select odd/even by `(i+1) % 2`, `embedPage`, `addPage([w,h])`, clip to page rect, `concatTransformationMatrix` when non-identity, `drawPage` embedded at `(0,0,w,h)`, restore graphics state (contract §5 / FR-011)

**Checkpoint**: Foundation ready — atom + mm/CTM helpers + post-pass helper in place

---

## Phase 3: User Story 1 - Set Offset for Odd and Even Final Pages (Priority: P1) 🎯 MVP

**Goal**: Users can set offsetX/offsetY (mm) for odd and even pages; Generate shifts composed content accordingly; preview unchanged

**Independent Test**: Set odd offsetX and/or even offsetY → Generate → measure shifts; change fields without Generate → OverlayPreview unchanged (quickstart V1–V3)

### Implementation for User Story 1

- [x] T007 [US1] Add a **Printer compensation** section in `src/components/organisms/Settings.tsx` with Odd and Even groups containing Offset X (mm) and Offset Y (mm) `TextField`s (`type="number"`, fractional `step` e.g. `0.1`) bound to `printerTransformAtom` (FR-001–FR-003, FR-013); empty/invalid → `0`
- [x] T008 [US1] Extend `src/helpers/generateMarkers.ts` to accept `printerCompensation` (or read via options) and, after the existing compose loop (crop/delta/cuts), call `src/helpers/applyPrinterCompensation.ts` then save/return the blob URL from the compensated document (FR-006, FR-009)
- [x] T009 [US1] Update `src/components/organisms/Settings.tsx` `handleGenerate` to pass current `printerTransformAtom` into `generateMarkers` alongside existing delta/cut options
- [x] T010 [US1] Confirm `src/components/molecules/OverlayPreview.tsx` does not import or subscribe to `printerTransformAtom` (FR-007)
- [x] T011 [US1] Manually validate quickstart V1–V3 in `specs/004-offset-rotate-skew/quickstart.md` (defaults, odd offsetX, even offsetY up, preview isolation)

**Checkpoint**: Odd/even millimeter offsets work on final PDF — MVP slice

---

## Phase 4: User Story 2 - Rotate Odd and Even Final Pages from Top Center (Priority: P1)

**Goal**: Rotation (degrees, +CCW about top center) per odd/even applies at Generate after offset in the CTM chain

**Independent Test**: Non-zero odd rotation → page 1 rotates about top center; even unaffected; preview unchanged (quickstart V4)

### Implementation for User Story 2

- [x] T012 [US2] Add Rotation (°) fields for Odd and Even in the Printer compensation section of `src/components/organisms/Settings.tsx`, fractional step, bound to `rotationDeg` (FR-004, FR-013)
- [x] T013 [US2] Verify `src/helpers/pageTransformMatrix.ts` applies positive degrees as counter-clockwise about `(w/2, h)` after offset (FR-004, FR-012); adjust if needed
- [x] T014 [US2] Manually validate quickstart V4 in `specs/004-offset-rotate-skew/quickstart.md` (top-center pivot, +CCW, page size unchanged)

**Checkpoint**: Rotation compensation works for odd/even independently

---

## Phase 5: User Story 3 - Skew Odd and Even Final Pages (Top Fixed) (Priority: P1)

**Goal**: Skew (mm, top fixed, + bottom right) applies last in the CTM chain; overflow still clipped

**Independent Test**: Even skew positive → bottom shifts right, top fixed; combined offset+rotation+skew order; large offset clips (quickstart V5–V6)

### Implementation for User Story 3

- [x] T015 [US3] Add Skew (mm) fields for Odd and Even in `src/components/organisms/Settings.tsx`, fractional step, bound to `skewMm` (FR-005, FR-013)
- [x] T016 [US3] Verify `src/helpers/pageTransformMatrix.ts` and `src/helpers/applyPrinterCompensation.ts` apply skew after rotation with top fixed / bottom shift sign, and page clip cuts overflow (FR-005, FR-011, FR-012)
- [x] T017 [US3] Manually validate quickstart V5–V6 in `specs/004-offset-rotate-skew/quickstart.md` (skew, combined order, clip)

**Checkpoint**: Full offset → rotation → skew chain with clipping

---

## Phase 6: User Story 4 - Configure Odd and Even Controls Independently (Priority: P2)

**Goal**: Odd and even control groups are fully independent; changing one does not alter the other; all eight fields usable with fractions

**Independent Test**: Distinct odd vs even full transforms on a ≥2-page Generate; fractional inputs accepted (quickstart V7 + US4 scenarios)

### Implementation for User Story 4

- [x] T018 [US4] Ensure Odd and Even field groups in `src/components/organisms/Settings.tsx` update only their own `PageTransform` slice (FR-010); labels distinguish Odd pages vs Even pages
- [x] T019 [US4] Confirm page selection in `src/helpers/applyPrinterCompensation.ts` uses 1-based odd/even (`(i+1) % 2`) so page 1 uses odd and page 2 uses even (FR-006)
- [x] T020 [US4] Manually validate quickstart V7 and distinct odd/even multi-page behavior in `specs/004-offset-rotate-skew/quickstart.md`

**Checkpoint**: Independent duplex-side calibration complete

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Docs and regression safety

- [x] T021 [P] Update `docs/06_CORE_FEATURES.md` with a short Printer compensation (odd/even offset/rotate/skew, final PDF only) note
- [x] T022 Confirm zero `PrinterCompensationSettings` short-circuits or yields equivalent output to pre-feature Generate in `src/helpers/applyPrinterCompensation.ts` / `src/helpers/generateMarkers.ts` (identity path)
- [x] T023 Run full quickstart V1–V7 in `specs/004-offset-rotate-skew/quickstart.md` and fix regressions in crop/delta/cut compose path
- [x] T024 [P] Confirm `src/store/atoms/offsetAtom.ts` remains marker-only and is not reused for mm printer offsets

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Setup — **BLOCKS** all user stories
- **US1 (Phase 3)**: Depends on Foundational — **MVP** (offset UI + Generate post-pass wiring)
- **US2 (Phase 4)**: Depends on Foundational + US1 Settings section existing (same `Settings.tsx`)
- **US3 (Phase 5)**: Depends on Foundational + US1 post-pass wiring; sequential with US2 recommended (shared Settings/CTM files)
- **US4 (Phase 6)**: Depends on US1–US3 fields existing; mostly validation/polish of independence
- **Polish (Phase 7)**: After desired stories complete

### User Story Dependencies

- **User Story 1 (P1)**: After Foundational — MVP
- **User Story 2 (P1)**: After US1 Settings shell + Generate wiring (rotation field + CTM verify)
- **User Story 3 (P1)**: After US1 Generate wiring (skew field + CTM verify)
- **User Story 4 (P2)**: After odd/even fields exist (US1+); validates independence

### Within Each User Story

- Helpers before Generate wiring
- Settings fields before manual quickstart validation
- Story complete before next priority when sharing `Settings.tsx` / `generateMarkers.ts`

### Parallel Opportunities

- T003 / T004 / T006 can run in parallel after T001–T002 (T005 before T006 if apply helper imports matrix)
- T010 can parallel T007–T009
- T021 / T024 polish tasks are parallelizable
- US2 and US3 are sequential in practice (same files) unless split by careful ownership

---

## Parallel Example: Foundational

```bash
Task: "Create printerTransformAtom in src/store/atoms/printerTransformAtom.ts"
Task: "Create mmToPdfPoints in src/helpers/mmToPdfPoints.ts"
Task: "Create pageTransformMatrix in src/helpers/pageTransformMatrix.ts"
```

## Parallel Example: User Story 1

```bash
Task: "Confirm OverlayPreview ignores printerTransformAtom"
Task: "Add Printer compensation Offset fields in Settings.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational
3. Complete Phase 3: User Story 1 (odd/even offsets on final PDF)
4. **STOP and VALIDATE**: quickstart V1–V3
5. Demo if ready

### Incremental Delivery

1. Setup + Foundational → helpers ready
2. US1 → offsets → Demo (MVP)
3. US2 → rotation
4. US3 → skew + clip/order validation
5. US4 → independence / fractions polish
6. Polish → docs + full V1–V7

### Parallel Team Strategy

1. Team completes Setup + Foundational together
2. After Foundational:
   - Dev A: US1 Settings + Generate wiring
   - Dev B: deepen CTM tests / applyPrinterCompensation edge cases
3. Then US2 → US3 → US4 sequentially on Settings

---

## Notes

- [P] tasks = different files, no dependencies on incomplete work
- No automated tests — manual quickstart only
- Never reuse `offsetAtom` for printer mm offsets
- Overlay preview must stay free of printer transforms
- Commit after each task or logical group; stop at checkpoints to validate independently

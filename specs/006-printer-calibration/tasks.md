---

description: "Task list for printer calibration"
---

# Tasks: Printer Calibration

**Input**: Design documents from `/specs/006-printer-calibration/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Not requested in the feature specification — no automated test tasks. Validation is manual via `specs/006-printer-calibration/quickstart.md`.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- Single Vite React project: `src/` at repository root
- Feature docs: `specs/006-printer-calibration/`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm baseline this feature extends; no new packages

- [x] T001 Verify baseline files exist: `src/components/molecules/PrinterCompensationPanel.tsx`, `src/store/atoms/printerTransformAtom.ts`, `src/store/atoms/mainPDFAtom.ts`, `src/helpers/mmToPdfPoints.ts`, `src/helpers/pageTransformMatrix.ts`, `src/helpers/applyPrinterCompensation.ts`, `src/components/organisms/Settings.tsx`
- [x] T002 [P] Confirm no new npm packages are required (`package.json`); pdf-lib, MUI, jotai, Canvas/`createImageBitmap` already available per `specs/006-printer-calibration/plan.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared types, mark geometry, clamp/proposal helpers, and page-size resolution used by all stories

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T003 [P] Create `src/helpers/calibrationTypes.ts` exporting `FlipStyle = 'long-edge' | 'short-edge'`, `IdealMark` (`id`, `xMm`, `yMm` from page left/top Y-down, `kind: 'corner' | 'cross'`), `CalibrationPageSize` (`widthPt`, `heightPt`, `widthMm`, `heightMm` with both dimensions > 0), `MeasuredSidePose` (`side: 'front' | 'back'`, `dxMm`, `dyMm`, `rotationDeg`, `confidence?`, `ok: boolean`), and `ProposedCompensation` (`odd`/`even` with `offsetXMm`/`offsetYMm`/`rotationDeg` only, `wasClamped: boolean`, `clampNotes: string[]`, `approximationNotice: true`) per `specs/006-printer-calibration/data-model.md`
- [x] T004 [P] Create `src/helpers/calibrationMarks.ts` exporting `buildIdealMarks(pageWidthMm, pageHeightMm, side: 'front' | 'back'): IdealMark[]` with ≥4 corner fiducials at documented mm insets (stable ids `tl`/`tr`/`br`/`bl`), shared geometry for PDF draw and analysis (contract §3.2)
- [x] T005 [P] Create `src/helpers/proposePrinterCompensation.ts` exporting clamp constants `MAX_OFFSET_MM = 15` and `MAX_ROTATION_DEG = 5`, and `proposeFromPoses(front: MeasuredSidePose, back: MeasuredSidePose): ProposedCompensation | { ok: false; message: string }` that requires both `ok`, maps front→odd / back→even via inverse (`offset* = -d*`, `rotationDeg = -measured`), clamps each component to the constants, sets `wasClamped`/`clampNotes`, always sets `approximationNotice: true` (research R3–R4, FR-006, FR-011, FR-015)
- [x] T006 [P] Create `src/helpers/applyCalibrationProposal.ts` exporting `applyCalibrationProposal(current: PrinterCompensationSettings, proposal: ProposedCompensation): PrinterCompensationSettings` that overwrites odd/even `offsetXMm`/`offsetYMm`/`rotationDeg` and preserves both `skewMm` values (contract §6, FR-008)
- [x] T007 Create `src/helpers/resolveCalibrationPageSize.ts` exporting async `resolveCalibrationPageSize(mainPdf: MainPDF | undefined): Promise<CalibrationPageSize | null>` that reads first page width/height in pt from the loaded Markers main PDF (via pdf-lib or existing load pattern) and derives mm; returns `null` when unavailable (data-model PageSize validation; FR-002 assumption)

**Checkpoint**: Foundation ready — types, marks, propose/apply, page-size helper in place

---

## Phase 3: User Story 1 - Print a Duplex Calibration Page (Priority: P1) 🎯 MVP

**Goal**: From Printer compensation, user selects long-edge/short-edge flip and prints/opens a 2-page calibration PDF at project page size with FRONT/BACK marks

**Independent Test**: Open compensation → Calibrate → choose flip → print → confirm 2-page PDF at main page size with marks; cannot print without flip; blocked when no main PDF (spec US1; quickstart V1–V3)

### Implementation for User Story 1

- [x] T008 [US1] Create `src/helpers/buildCalibrationPdf.ts` exporting `buildCalibrationPdf(pageWidthPt, pageHeightPt, flipStyle: FlipStyle): Promise<Uint8Array>` — 2-page pdf-lib doc; page 0 Front / page 1 Back; draw marks from `calibrationMarks`; FRONT/BACK labels; back orientation per flipStyle long-edge vs short-edge (contract §3, research R6, FR-002, FR-016)
- [x] T009 [US1] Create `src/components/molecules/PrinterCalibrationDialog.tsx` as an MUI dialog/stepper with step **Flip**: required exclusive toggle `long-edge` | `short-edge`; Continue disabled until selected; show approximation note placeholder area for later steps (FR-012, FR-016)
- [x] T010 [US1] In `PrinterCalibrationDialog.tsx`, add step **Print**: call `resolveCalibrationPageSize` + `buildCalibrationPdf`; open result as Blob in new tab and/or download (same pattern as Markers Generate); instruct user to duplex-print with the selected flip; advance to a “next: upload” hint (research R9, FR-002)
- [x] T011 [US1] In `src/components/molecules/PrinterCompensationPanel.tsx`, add **Calibrate printer…** control that opens `PrinterCalibrationDialog`; disable with clear explanation when `resolveCalibrationPageSize` would be null / no `mainPDFAtom` (contract §1, FR-001)
- [ ] T012 [US1] Manually validate quickstart V1–V3 in `specs/006-printer-calibration/quickstart.md` (entry gate, flip required, PDF shape/orientation)

**Checkpoint**: User can print a flip-aware calibration PDF from compensation — MVP slice

---

## Phase 4: User Story 2 - Upload Scanned Front and Back (Priority: P1)

**Goal**: Labeled Front/Back file slots accept JPEG/PNG/WebP; both required before analyze; replacing one slot does not clear the other

**Independent Test**: Fill both slots → can proceed; one slot → blocked; bad MIME rejected with message; wrong-slot labeling is user-owned (spec US2; quickstart V6)

### Implementation for User Story 2

- [x] T013 [US2] Extend `src/components/molecules/PrinterCalibrationDialog.tsx` with step **Upload**: two labeled slots **Front** and **Back** holding `File | null`; accept `image/jpeg`, `image/png`, `image/webp` only; reject others with clear message without clearing the other slot (FR-003, FR-004, contract §4)
- [x] T014 [US2] In upload step, disable Analyze/Continue until both slots filled; decode previews optional via `URL.createObjectURL` with revoke on replace/unmount; slot labels remain authoritative (no auto-swap) (FR-004; edge case wrong slots)
- [ ] T015 [US2] Manually validate quickstart V6 in `specs/006-printer-calibration/quickstart.md` (partial upload, reject non-image, slot authority)

**Checkpoint**: Reliable Front/Back capture ready for analysis

---

## Phase 5: User Story 3 - Analyze Deviation and Load Compensation (Priority: P1)

**Goal**: Analyze both images vs ideal marks; propose absolute odd/even offset+rotation (clamped with warning); Apply overwrites compensation; Cancel leaves atom unchanged

**Independent Test**: Synthetic shifted fixtures → proposal ≈ inverse; clamp warns; Apply updates odd/even fields and preserves skew; Cancel does not mutate; Generate uses applied values (spec US3; quickstart V4–V5, V7)

### Implementation for User Story 3

- [x] T016 [P] [US3] Create `src/helpers/analyzeCalibrationImage.ts` exporting per-side analysis: load `ImageBitmap`, grayscale/threshold, detect corner marks, perspective-normalize to page, fit rigid pose vs `buildIdealMarks`, return `MeasuredSidePose` with `ok: false` on marks-not-found / low confidence (fail closed; research R2, FR-005, FR-011)
- [x] T017 [US3] Create `src/helpers/analyzeCalibrationPair.ts` exporting `analyzeCalibrationPair({ front, back, pageWidthPt, pageHeightPt, flipStyle })` → `AnalyzeOk | AnalyzeErr` per contract §5; undo known back print orientation from flipStyle before fit; both sides must succeed or return user-facing error with no proposal (FR-011, research R6)
- [x] T018 [US3] In `PrinterCalibrationDialog.tsx`, add **Analyze** action calling `analyzeCalibrationPair` then `proposeFromPoses`; show loading; on failure show `message` and keep uploads; on success show review with odd/even proposed values, approximation copy (FR-012), and clamp warning when `wasClamped` (FR-015)
- [x] T019 [US3] In review step, wire **Apply** via `applyCalibrationProposal` into `usePrinterTransformAtom` setter, then close dialog; **Cancel**/dismiss MUST NOT write the atom (FR-007, FR-010, contract §6)
- [x] T020 [US3] Add synthetic fixtures under `specs/006-printer-calibration/fixtures/` (or document generation steps) for known front/back shifts usable in quickstart V4–V5
- [ ] T021 [US3] Manually validate quickstart V4–V5 and V7 in `specs/006-printer-calibration/quickstart.md` (synthetic propose/apply, clamp, Generate uses atom)

**Checkpoint**: End-to-end calibrate → apply → Generate compensation path works

---

## Phase 6: User Story 4 - Re-run or Refine Calibration (Priority: P2)

**Goal**: User can run calibration again; new Apply replaces prior offset/rotation; fields stay manually editable after apply

**Independent Test**: Apply once → re-run with different fixtures → Apply again updates fields; manual edit after apply sticks for Generate (spec US4)

### Implementation for User Story 4

- [x] T022 [US4] Ensure `PrinterCalibrationDialog` can be reopened from `PrinterCompensationPanel` after a prior Apply with fresh local state (uploads/proposal cleared; flip may default to last choice or require re-select — document choice in UI); second Apply overwrites odd/even offset/rotation again via `applyCalibrationProposal` (FR-014)
- [x] T023 [US4] Confirm compensation `TextField`s in `PrinterCompensationPanel.tsx` remain editable after Apply (no lock/readOnly); optional brief success toast/text that values were loaded and can be tweaked (FR-013)
- [ ] T024 [US4] Manually validate re-run + manual edit path against spec US4 acceptance scenarios

**Checkpoint**: Re-calibration and manual refine work without locking controls

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Cross-story UX, performance, and full quickstart pass

- [x] T025 [P] Add user-facing copy polish in `PrinterCalibrationDialog.tsx`: step titles, duplex flip instructions, approximation disclaimer always visible on review (FR-012)
- [x] T026 Verify analysis of two typical images completes under ~5s on a mid-range laptop (plan performance goal); if slow, profile threshold/downsample path in `analyzeCalibrationImage.ts` without new packages
- [x] T027 Confirm `OverlayPreview` does not read calibration state or `printerTransformAtom` (contract §7; no preview wiring regressions)
- [ ] T028 Run full manual validation of `specs/006-printer-calibration/quickstart.md` V1–V7 (V8 physical optional)
- [x] T029 [P] Update feature checklist notes if needed in `specs/006-printer-calibration/checklists/requirements.md` after implementation validation

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Setup — **BLOCKS** all user stories
- **US1 (Phase 3)**: Depends on Foundational — MVP print path
- **US2 (Phase 4)**: Depends on US1 dialog shell (extends same dialog file)
- **US3 (Phase 5)**: Depends on US2 uploads + Foundational propose/apply helpers
- **US4 (Phase 6)**: Depends on US3 Apply path
- **Polish (Phase 7)**: Depends on stories intended for release (at least US1–US3)

### User Story Dependencies

- **User Story 1 (P1)**: After Foundational — no dependency on US2–US4
- **User Story 2 (P1)**: After US1 dialog exists (same component extension)
- **User Story 3 (P1)**: After US2 slots + Foundational analysis helpers
- **User Story 4 (P2)**: After US3 Apply

### Within Each User Story

- Helpers before UI wiring where marked
- Core implementation before manual quickstart validation tasks
- Story checkpoint before next priority when sequential

### Parallel Opportunities

- Phase 1: T002 parallel with T001
- Phase 2: T003, T004, T005, T006 parallel; T007 after types (T003)
- Phase 5: T016 can start in parallel once T003/T004 exist (even before US2 UI finishes), then T017 integrates
- Phase 7: T025 and T029 parallel

---

## Parallel Example: Foundational

```bash
Task: "Create src/helpers/calibrationTypes.ts …"
Task: "Create src/helpers/calibrationMarks.ts …"
Task: "Create src/helpers/proposePrinterCompensation.ts …"
Task: "Create src/helpers/applyCalibrationProposal.ts …"
# Then:
Task: "Create src/helpers/resolveCalibrationPageSize.ts …"
```

## Parallel Example: User Story 3

```bash
Task: "Create src/helpers/analyzeCalibrationImage.ts …"
# After US2 slots + analyzeCalibrationImage:
Task: "Create src/helpers/analyzeCalibrationPair.ts …"
Task: "Wire Analyze/review/Apply in PrinterCalibrationDialog.tsx …"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational
3. Complete Phase 3: User Story 1 (flip + print calibration PDF)
4. **STOP and VALIDATE**: quickstart V1–V3
5. Demo printable calibration sheet

### Incremental Delivery

1. Setup + Foundational → helpers ready
2. US1 → printable calibration PDF (MVP)
3. US2 → Front/Back uploads
4. US3 → analyze + apply into compensation (full value)
5. US4 → re-run / refine
6. Polish → full quickstart

### Parallel Team Strategy

1. Team completes Setup + Foundational together
2. Dev A: US1 PDF + dialog shell
3. Dev B (after T003/T004): `analyzeCalibrationImage` / propose helpers ahead of US3 UI
4. Integrate US2 uploads → US3 review/apply → US4

---

## Notes

- [P] tasks = different files, no dependencies on incomplete work
- [Story] label maps task to US1–US4 from `spec.md`
- No automated test tasks (not requested); use quickstart manual checks
- Do not add npm packages without updating plan Complexity Tracking
- Commit after each task or logical group
- Avoid wiring calibration into `OverlayPreview` or `offsetAtom`

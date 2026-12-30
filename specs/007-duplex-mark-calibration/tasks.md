---

description: "Task list for duplex mark registration calibration"
---

# Tasks: Duplex Mark Registration Calibration

**Input**: Design documents from `/specs/007-duplex-mark-calibration/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Not requested in the feature specification — no automated test tasks. Validation is manual via `specs/007-duplex-mark-calibration/quickstart.md`.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

**Note**: Supersedes exploratory measurement behavior from `006-printer-calibration`; reuse dialog/panel entry where possible and replace pixel-delta analysis.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- Single Vite React project: `src/` at repository root
- Feature docs: `specs/007-duplex-mark-calibration/`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm baseline to extend; no new packages

- [x] T001 Verify baseline exists: `src/components/molecules/PrinterCompensationPanel.tsx`, `src/components/molecules/PrinterCalibrationDialog.tsx` (006), `src/store/atoms/printerTransformAtom.ts`, `src/store/atoms/mainPDFAtom.ts`, `src/helpers/mmToPdfPoints.ts`, `src/helpers/pageTransformMatrix.ts`, `src/helpers/applyPrinterCompensation.ts`, `src/helpers/resolveCalibrationPageSize.ts`, `src/helpers/applyCalibrationProposal.ts`
- [x] T002 [P] Confirm no new npm packages (`package.json`); pdf-lib, MUI, jotai, Canvas/`createImageBitmap` only per `specs/007-duplex-mark-calibration/plan.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared mark layout, types, TL rotation pivot, and propose/apply constants used by all stories

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T003 [P] Create `src/helpers/registrationMarks.ts` exporting exactly **9** ideal marks in a **3×3** grid with ids `M00`…`M22`, `xMm`/`yMm` from sheet top-left (Y-down), computed from `pageWidthMm`/`pageHeightMm` with documented edge inset (e.g. 15 mm) — single source of truth for PDF + analysis (`data-model.md` RegistrationMark; FR-002)
- [x] T004 [P] Create or rewrite `src/helpers/calibrationTypes.ts` exporting `FlipStyle`, `SheetFrame`, `PhysicalMarkObservation`, `SidePrintTransform` (`offsetXMm`, `offsetYMm`, `rotationDeg` about TL, `rmsMm`, `markCount`), and `ProposedCompensation` (`odd`/`even` offset+rotation only, `wasClamped`, `clampNotes`, `rmsMm`, `approximationNotice: true`) per `specs/007-duplex-mark-calibration/data-model.md`
- [x] T005 [P] Create `src/helpers/proposeBackCompensation.ts` exporting clamps `MAX_OFFSET_MM = 10`, `MAX_ROTATION_DEG = 3`, fail rules `MIN_MARKS = 7`, `MAX_RMS_MM = 1.0`, and `proposeBackCompensation(front: SidePrintTransform, back: SidePrintTransform)` implementing `C ≈ B⁻¹ ∘ F` → even offset+rotation (TL), odd always `{0,0,0}`, clamp even to ±10 mm / ±3°, fail closed (no proposal) if either `markCount < 7` or residual RMS `> 1.0` mm (FR-006, FR-015, FR-019, FR-020, FR-022; research R5)
- [x] T006 [P] Update `src/helpers/applyCalibrationProposal.ts` so Apply writes odd/even `offsetXMm`/`offsetYMm`/`rotationDeg` from proposal and **preserves** both `skewMm` values (FR-008)
- [x] T007 Change `src/helpers/pageTransformMatrix.ts` so rotation pivots at **top-left** `(0, pageHeight)` in PDF space for all page groups; keep order offset → rotation → skew and UI sign conventions; update any “top-center” comments/tooltips in `PrinterCompensationPanel.tsx` to top-left (FR-021; research R6; contract §6)

**Checkpoint**: Foundation ready — 3×3 layout, types, propose/fail/clamp, TL CTM pivot

---

## Phase 3: User Story 1 - Print a Marked Calibration Sheet (Priority: P1) 🎯 MVP

**Goal**: User selects flip and prints a duplex PDF with a 3×3 mark grid at project page size

**Independent Test**: Calibrate → flip required → open PDF → 2 pages, project size, nine marks; blocked without main PDF (quickstart V1–V2)

### Implementation for User Story 1

- [x] T008 [US1] Rewrite `src/helpers/buildCalibrationPdf.ts` to draw the **3×3** marks from `registrationMarks.ts` on front/back; FRONT/BACK human labels; short-edge back orientation for tumble; long-edge without tumble rotation (FR-002, FR-016; contract §3)
- [x] T009 [US1] Ensure `PrinterCalibrationDialog.tsx` Flip step requires `long-edge` \| `short-edge` before Continue; Print step calls `resolveCalibrationPageSize` + `buildCalibrationPdf` and opens Blob; instruct **flatbed scan** next (FR-012, FR-016)
- [x] T010 [US1] Keep **Calibrate printer…** in `PrinterCompensationPanel.tsx` gated on known page size / `mainPDFAtom` (FR-001)
- [ ] T011 [US1] Manually validate quickstart V1–V2 in `specs/007-duplex-mark-calibration/quickstart.md`

**Checkpoint**: Printable 3×3 calibration sheet from compensation — MVP

---

## Phase 4: User Story 2 - Upload Front and Back Scans (Priority: P1)

**Goal**: Labeled Front/Back scan slots; JPEG/PNG/WebP; both required before analyze

**Independent Test**: Partial upload blocked; bad MIME rejected; slots authoritative (quickstart V3)

### Implementation for User Story 2

- [x] T012 [US2] In `PrinterCalibrationDialog.tsx`, keep/ensure Upload step with labeled **Front** and **Back** slots (`File | null`), accept only `image/jpeg`/`image/png`/`image/webp`, reject others without clearing the other slot (FR-003, FR-004)
- [x] T013 [US2] Disable Analyze until both slots filled; object-URL previews with revoke on replace/unmount; no auto-swap (FR-004)
- [x] T014 [US2] Update upload copy to say **scan** (flatbed), not phone photo as the design path
- [ ] T015 [US2] Manually validate quickstart V3 in `specs/007-duplex-mark-calibration/quickstart.md`

**Checkpoint**: Reliable Front/Back scan capture ready for analysis

---

## Phase 5: User Story 3 - Measure in Physical Coordinates and Propose Back Compensation (Priority: P1)

**Goal**: Sheet-TL mm detection, fit F/B, even-only proposal with residuals, Apply/Cancel, fail-closed and clamp

**Independent Test**: Synthetic known back shift → even ≈ inverse within 0.5 mm / 0.3°, odd 0; fail &lt;7 marks or RMS&gt;1.0; clamp ±10/±3; Apply updates atom (quickstart V4–V6)

### Implementation for User Story 3

- [x] T016 [P] [US3] Create `src/helpers/detectSheetFrame.ts` exporting sheet paper rectangle detection (axis-aligned flatbed), origin at **paper top-left**, `mmPerPx` from page size (not DPI alone), optional refine from mark spacing (FR-017; research R3)
- [x] T017 [P] [US3] Create `src/helpers/detectRegistrationMarks.ts` exporting mark blob/centroid detection, assignment to nearest of 9 ideal ids in sheet mm, return `PhysicalMarkObservation[]` (research R8)
- [x] T018 [US3] Create `src/helpers/fitSidePrintTransform.ts` exporting fit of intended→measured as offset + rotation about **top-left**, returning `SidePrintTransform` with `rmsMm` and `markCount` (research R5)
- [x] T019 [US3] Create `src/helpers/analyzeDuplexMarkPair.ts` exporting `analyzeDuplexMarkPair(...)` per contract §4: flip-remap back ids, fit F/B, call `proposeBackCompensation`, return AnalyzeOk|AnalyzeErr; remove/stop using obsolete 006 pixel-delta relative path (`analyzeCalibrationImage.ts` / `estimateRelativeBackVsFront`) (FR-005, FR-018, FR-019)
- [x] T020 [US3] Wire Analyze in `PrinterCalibrationDialog.tsx` to `analyzeDuplexMarkPair`; Review shows odd=0, even values, RMS/max residual, approximation notice, clamp warning; Apply via `applyCalibrationProposal` + atom; Cancel does not write (FR-007–FR-012, FR-020, SC-006)
- [x] T021 [US3] Add synthetic fixture helper/docs under `specs/007-duplex-mark-calibration/fixtures/` (or `src/helpers/renderMarkCalibrationFixture.ts`) for known TL-frame back shifts (research R9)
- [x] T022 [US3] Remove or gut obsolete 006-only helpers that contradict 007 (`proposeFromRelativeBackPose`, 4-corner-only mark builders) so only one calibration math path remains
- [ ] T023 [US3] Manually validate quickstart V4–V6 in `specs/007-duplex-mark-calibration/quickstart.md`

**Checkpoint**: End-to-end physical-mm calibrate → Apply → Generate (TL pivot)

---

## Phase 6: User Story 4 - Re-run Calibration (Priority: P2)

**Goal**: Re-open flow; new Apply replaces prior odd/even offset/rotation; fields stay editable

**Independent Test**: Apply → recalibrate → Apply again; manual edit after Apply works (spec US4)

### Implementation for User Story 4

- [x] T024 [US4] Ensure `PrinterCalibrationDialog` resets local uploads/proposal on open; may preselect last flip; second Apply overwrites via `applyCalibrationProposal` (FR-014)
- [x] T025 [US4] Confirm compensation fields in `PrinterCompensationPanel.tsx` remain editable after Apply; brief success note that values can be tweaked (FR-013)
- [ ] T026 [US4] Manually validate re-run + manual edit against spec US4

**Checkpoint**: Re-calibration and manual refine without locking controls

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Copy, performance, preview isolation, full quickstart

- [x] T027 [P] Polish dialog copy in `PrinterCalibrationDialog.tsx`: scan instructions, TL/front-baseline explanation, approximation disclaimer always visible on review (FR-012)
- [x] T028 Verify analysis of two typical scans completes under ~5s; downsample in `detectSheetFrame.ts` / mark detection if needed (plan performance goal)
- [x] T029 Confirm `OverlayPreview` does not read `printerTransformAtom` (contract §6)
- [ ] T030 Run full manual validation of `specs/007-duplex-mark-calibration/quickstart.md` V1–V6 (V7 physical optional)
- [x] T031 [P] Note in `specs/006-printer-calibration/spec.md` or checklist that product behavior is superseded by `007` (optional doc hygiene)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Start immediately
- **Foundational (Phase 2)**: Depends on Setup — **BLOCKS** all stories
- **US1 (Phase 3)**: After Foundational — MVP print path
- **US2 (Phase 4)**: Extends dialog after US1 shell
- **US3 (Phase 5)**: After US2 uploads + Foundational propose/TL pivot
- **US4 (Phase 6)**: After US3 Apply
- **Polish (Phase 7)**: After US1–US3 (US4 optional)

### User Story Dependencies

- **US1**: After Foundational
- **US2**: After US1 dialog
- **US3**: After US2 + T003–T007 / detect helpers
- **US4**: After US3

### Parallel Opportunities

- Phase 2: T003, T004, T005, T006 parallel; T007 independent file
- Phase 5: T016 and T017 parallel after types/marks; then T018 → T019

---

## Parallel Example: Foundational

```bash
Task: "Create src/helpers/registrationMarks.ts …"
Task: "Create/rewrite src/helpers/calibrationTypes.ts …"
Task: "Create src/helpers/proposeBackCompensation.ts …"
Task: "Update applyCalibrationProposal.ts …"
Task: "Change pageTransformMatrix.ts to top-left pivot …"
```

## Parallel Example: User Story 3

```bash
Task: "Create src/helpers/detectSheetFrame.ts …"
Task: "Create src/helpers/detectRegistrationMarks.ts …"
# Then sequentially:
Task: "Create fitSidePrintTransform.ts …"
Task: "Create analyzeDuplexMarkPair.ts …"
Task: "Wire Analyze/Review/Apply in PrinterCalibrationDialog.tsx …"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Setup + Foundational (include TL pivot early so Generate stays consistent)
2. US1: 3×3 calibration PDF
3. **STOP** — validate quickstart V1–V2

### Incremental Delivery

1. US1 printable marks  
2. US2 scan upload  
3. US3 physical-mm analyze + Apply (full value)  
4. US4 re-run  
5. Polish + full quickstart  

---

## Notes

- [P] = different files, no incomplete deps
- [Story] maps to US1–US4 in `spec.md`
- Quote constraints in tasks: 9 marks, ≥7 detected, RMS ≤ 1.0 mm, clamp ±10 mm / ±3°, TL pivot, odd=0
- No automated test tasks
- Do not add OpenCV or new npm packages
- Avoid wiring calibration into `OverlayPreview` or `offsetAtom`

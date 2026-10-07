---

description: "Task list for oversized marker crop-before-overlay feature"
---

# Tasks: Resize Oversized Marker Pages Before Overlay

**Input**: Design documents from `/specs/001-resize-marker-a4/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Not requested in the feature specification — no automated test tasks. Validation is manual via `specs/001-resize-marker-a4/quickstart.md` and the PDF visualizer.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- Single Vite React project: `src/` at repository root
- Feature docs: `specs/001-resize-marker-a4/`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm the existing app baseline; no greenfield project init

- [x] T001 Verify existing overlay baseline files exist and match the plan inventory: `src/helpers/generateMarkers.ts`, `src/helpers/loadPdf.ts`, `src/components/molecules/PDFPreview.tsx`, `src/components/organisms/Settings.tsx`, `src/App.tsx`, `src/store/atoms/outputPDFAtom.ts`
- [x] T002 [P] Confirm app runs with current dependencies (`package.json` pdf-lib / pdfjs-dist / jotai / MUI) via `npm install` and `npm run dev` without adding new packages for crop

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared crop math and prepare helper used by all user stories

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T003 Create `src/helpers/computeTopLeftCropBox.ts` exporting `computeTopLeftCropBox(main, marker)` per `specs/001-resize-marker-a4/contracts/marker-crop-overlay-contract.md` §1: return `null` when marker fits (`marker.width <= main.width` AND `marker.height <= main.height`); otherwise return pdf-lib `{ left, right, bottom, top }` with top-left visual crop matching main size, clamped inside marker MediaBox (`0…marker.width`, `0…marker.height`)
- [x] T004 Create `src/helpers/prepareMarkerPageForOverlay.ts` exporting async prepare per contract §2: read main/marker page sizes, call `computeTopLeftCropBox`, `embedPage` full page when `null` else `embedPage(markerPage, box)`, return `{ embeddedPage, x: 0, y: 0, width: embedded.width, height: embedded.height }` with no UI side effects and no main-page size mutation
- [x] T005 Export pure types/helpers consistently from the new helper files (PageSize-like `{ width, height }` inputs only; no React imports) so `generateMarkers.ts` can consume them without circular deps

**Checkpoint**: Foundation ready — crop/prepare helpers exist; user story integration can begin

---

## Phase 3: User Story 1 - Correct Overlay for Oversized Marker Pages (Priority: P1) 🎯 MVP

**Goal**: When the marker page is larger than the destination main page, crop to a top-left main-page-sized region, overlay, and show the result in the PDF visualizer

**Independent Test**: Upload A4 main + A3 (or larger) marker with top-left landmarks → Generate → PDF visualizer shows overlay with top-left alignment and overflow discarded (quickstart V1)

### Implementation for User Story 1

- [x] T006 [US1] Refactor `src/helpers/generateMarkers.ts` to stop using full-page `embedPdf` + draw of oversized dimensions; for each main page, prepare marker page `0` via `prepareMarkerPageForOverlay` using that main page’s width/height as crop target (contract §3 minimum pairing)
- [x] T007 [US1] In `src/helpers/generateMarkers.ts`, `drawPage` using prepared `{ x: 0, y: 0, width, height }` so cropped top-left marker content aligns to the main page top-left (FR-002, FR-003, FR-005); do not scale-to-fit
- [x] T008 [US1] Preserve existing generate error when files missing (`Please select both main PDF and marker PDF files.`) and return a blob URL from `src/helpers/generateMarkers.ts` with no crop-warning payload (FR-010)
- [x] T009 [US1] Ensure `src/components/organisms/Settings.tsx` still sets `outputPDFAtom` from `generateMarkers` result after Generate so the overlay is available to the visualizer (FR-011)
- [x] T010 [US1] Ensure `src/App.tsx` prefers `outputPDFAtom` over main PDF URL when rendering `src/components/molecules/PDFPreview.tsx` so the overlayed result is displayed after generate (FR-011, SC-007)
- [x] T011 [US1] Manually validate quickstart V1 and V3 in `specs/001-resize-marker-a4/quickstart.md` (oversized A3-on-A4 and non-A4 main crop target) using the PDF visualizer

**Checkpoint**: Oversized markers overlay correctly; result visible in PDF visualizer — MVP deliverable

---

## Phase 4: User Story 2 - Unchanged Behavior When Marker Fits the Main Page (Priority: P2)

**Goal**: Same-size or smaller marker pages keep correct overlay positioning with no erroneous crop/shift

**Independent Test**: A4-on-A4 and smaller-marker cases match prior correct behavior (quickstart V2, V4)

### Implementation for User Story 2

- [x] T012 [US2] Verify `computeTopLeftCropBox` in `src/helpers/computeTopLeftCropBox.ts` returns `null` for equal and smaller marker sizes so `prepareMarkerPageForOverlay` embeds the full page (FR-006; data-model rule: cropBox null when not oversized)
- [x] T013 [US2] Confirm `src/helpers/generateMarkers.ts` draw path for non-oversized markers still uses prepared full-page embed at `(0,0)` without forcing a main-sized crop window that shifts content
- [x] T014 [US2] Manually validate quickstart V2 and V4 in `specs/001-resize-marker-a4/quickstart.md` (same-size regression and smaller marker) in `src/components/molecules/PDFPreview.tsx`

**Checkpoint**: Fitting markers unchanged; US1 oversized path still works

---

## Phase 5: User Story 3 - Mixed Page Sizes in a Marker PDF (Priority: P3)

**Goal**: Multi-page marker PDFs prepare each page independently — oversized pages cropped, fitting pages left alone — when pairing with main pages

**Independent Test**: Multi-page marker with at least one fitting and one oversized page; each overlay pair correct in the visualizer

### Implementation for User Story 3

- [x] T015 [US3] Extend `src/helpers/generateMarkers.ts` page pairing toward FR-007 / contract §3 complete: pair marker page `i` with main page `i` when both exist (stop applying only marker index `0` to every main page when multiple marker pages are available)
- [x] T016 [US3] For each pair in `src/helpers/generateMarkers.ts`, call `prepareMarkerPageForOverlay` so oversized pairs crop to that main page’s size and fitting pairs embed full marker page
- [x] T017 [US3] Document leftover-page behavior in a short comment in `src/helpers/generateMarkers.ts` when main/marker page counts differ (extra main pages: reuse last marker or skip; pick one simple rule and stick to it)
- [x] T018 [US3] Manually validate mixed-size multi-page marker overlay in the PDF visualizer via `src/App.tsx` / `src/components/molecules/PDFPreview.tsx`

**Checkpoint**: All three user stories independently demonstrable

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Build sanity and doc alignment after story work

- [x] T019 Run `npm run build` and fix any TypeScript errors introduced in `src/helpers/computeTopLeftCropBox.ts`, `src/helpers/prepareMarkerPageForOverlay.ts`, and `src/helpers/generateMarkers.ts`
- [x] T020 [P] Update `docs/06_CORE_FEATURES.md` (or nearest active PDF-merge section) to describe crop-before-overlay + PDF visualizer display; do not resurrect scale-to-fit guidance from deleted A3 docs
- [x] T021 [P] Re-run full `specs/001-resize-marker-a4/quickstart.md` V1–V4 and confirm silent crop (no new warning UI in `src/components/organisms/Settings.tsx`)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately
- **Foundational (Phase 2)**: Depends on Setup — BLOCKS all user stories
- **User Story 1 (Phase 3)**: Depends on Foundational — MVP
- **User Story 2 (Phase 4)**: Depends on Foundational; practically after US1 integration exists in `generateMarkers.ts` so regression checks are meaningful
- **User Story 3 (Phase 5)**: Depends on US1 prepare/draw path in `generateMarkers.ts`
- **Polish (Phase 6)**: Depends on desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: After Phase 2 only — delivers MVP crop + visualizer
- **User Story 2 (P2)**: After Phase 2; validates/`null` path of the same helpers — independently testable with same-size PDFs
- **User Story 3 (P3)**: After US1 pairing/draw loop exists — extends multi-page pairing

### Within Each User Story

- Helpers (Phase 2) before `generateMarkers` integration
- Generate integration before Settings/App visualizer checks
- Manual quickstart validation at end of each story phase

### Parallel Opportunities

- T001 and T002 can overlap (verify files vs run app)
- T020 and T021 can run in parallel during Polish
- US2 validation tasks are mostly verification once T003/T004 exist; US3 should not start until US1 draw loop is in place

---

## Parallel Example: User Story 1

```bash
# After Phase 2 completes, US1 is mostly sequential on generateMarkers + UI wiring:
Task: "T006 Refactor generateMarkers.ts to use prepareMarkerPageForOverlay per main page"
Task: "T007 drawPage with prepared x/y/width/height in generateMarkers.ts"
# Then UI confirmations can be checked together:
Task: "T009 Settings.tsx sets outputPDFAtom"
Task: "T010 App.tsx prefers output in PDFPreview"
```

---

## Parallel Example: Foundational

```bash
# T003 must finish before T004 (prepare imports compute).
# T005 is light cleanup after both helpers exist.
Task: "T003 Create computeTopLeftCropBox.ts"
# then
Task: "T004 Create prepareMarkerPageForOverlay.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL)
3. Complete Phase 3: User Story 1 (crop + overlay + PDF visualizer)
4. **STOP and VALIDATE**: quickstart V1 / V3
5. Demo oversized marker fix

### Incremental Delivery

1. Setup + Foundational → helpers ready
2. US1 → oversized fix + visualizer (MVP)
3. US2 → fitting/smaller regression confidence
4. US3 → multi-page pairing
5. Polish → build + docs + full quickstart

### Parallel Team Strategy

With multiple developers:

1. Complete Setup + Foundational together
2. Developer A: US1 integration in `generateMarkers.ts` + visualizer wiring
3. Developer B (after helpers): US2 edge-case verification / clamp review in `computeTopLeftCropBox.ts`
4. Developer C (after US1 loop): US3 multi-page pairing

---

## Notes

- [P] tasks = different files, no dependencies on incomplete work
- [Story] label maps task to US1/US2/US3 for traceability
- Do not implement scale-to-fit; do not add crop warning UI
- Crop target is destination main page size, not fixed ISO A4
- Existing upload/generate/preview flow must remain; only fix preparation before overlay
- Commit after each task or logical group when implementing

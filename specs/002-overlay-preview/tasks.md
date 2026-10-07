---

description: "Task list for interactive overlay preview feature"
---

# Tasks: Interactive Overlay Preview for Marker Alignment

**Input**: Design documents from `/specs/002-overlay-preview/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Not requested in the feature specification — no automated test tasks. Validation is manual via `specs/002-overlay-preview/quickstart.md`.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- Single Vite React project: `src/` at repository root
- Feature docs: `specs/002-overlay-preview/`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm baseline app pieces this feature extends

- [x] T001 Verify baseline files exist: `src/App.tsx`, `src/components/molecules/PDFPreview.tsx`, `src/components/organisms/Settings.tsx`, `src/helpers/generateMarkers.ts`, `src/store/atoms/offsetAtom.ts`, `src/store/atoms/mainPDFAtom.ts`, `src/store/atoms/markerPDFAtom.ts`
- [x] T002 [P] Confirm pdfjs-dist worker is configured in `src/App.tsx` and no new npm packages are required for overlay preview (`package.json`)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared render helper and delta atom conventions used by all stories

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T003 Create `src/helpers/renderPdfPage.ts` that renders a single PDF page (page index 0 by default) via pdf.js to a canvas/ImageBitmap from a `File` or `ArrayBuffer`, returning `{ canvas, widthPts, heightPts }` (PDF point sizes) without applying Generate-time crop
- [x] T004 Document/enforce `src/store/atoms/offsetAtom.ts` as Alignment Delta: `{ x: number; y: number }` in PDF points, default `{ x: 0, y: 0 }` (integer steps of ±1 per arrow; ↑ increases `y`, → increases `x` per `specs/002-overlay-preview/contracts/overlay-preview-contract.md`)
- [x] T005 [P] Add a small reset helper or clear pattern so replacing main/marker files can set `offsetAtom` to `{ x: 0, y: 0 }` (used by upload flows in later stories)—keep logic in `src/store/atoms/offsetAtom.ts` or a tiny `src/helpers/resetAlignmentDelta.ts`

**Checkpoint**: Foundation ready — page raster helper + delta atom conventions in place

---

## Phase 3: User Story 1 - See First-Page Overlay Preview After Both Uploads (Priority: P1) 🎯 MVP

**Goal**: When both PDFs are loaded, show a single in-app composite of main page 1 + full marker page 1 without requiring Generate

**Independent Test**: Upload both PDFs → composite overlay appears before Generate; main-only shows no fake marker overlay (quickstart V1)

### Implementation for User Story 1

- [x] T006 [US1] Create `src/components/molecules/OverlayPreview.tsx` that, when both main and marker files are present, renders page-1 rasters via `src/helpers/renderPdfPage.ts` as stacked layers (main base, full marker on top)—no `prepareMarkerPageForOverlay` / crop in this path (FR-001, FR-013)
- [x] T007 [US1] In `src/components/molecules/OverlayPreview.tsx`, handle one-PDF / empty states so only-main or only-marker does not show a false composite overlay (US1 acceptance #1)
- [x] T008 [US1] Fit the composite to the preview container with a single `displayScale` (CSS px per PDF point) in `src/components/molecules/OverlayPreview.tsx` so both layers share the same scale
- [x] T009 [US1] Wire `src/App.tsx` to mount `OverlayPreview` (reading `mainPDFAtom` / `markerPDFAtom`) instead of using `PDFPreview` with `output||pdf?.url` as the alignment surface
- [x] T010 [US1] Reset alignment delta to `{ x: 0, y: 0 }` when main or marker file changes (hook in `src/components/organisms/MainSettings.tsx` / `src/components/organisms/MarkerSettings.tsx` or inside `OverlayPreview.tsx` watching file identity) per FR-010
- [x] T011 [US1] Manually validate quickstart V1 in `specs/002-overlay-preview/quickstart.md` (composite without Generate; full marker page)

**Checkpoint**: First-page overlay preview works without Generate — MVP slice

---

## Phase 4: User Story 2 - Nudge Marker Alignment with Arrow Keys (Priority: P1)

**Goal**: Focused arrow keys move the marker layer by 1 PDF point and update `offsetAtom` immediately via transform (no full re-render)

**Independent Test**: Focus preview, press arrows, confirm motion + delta; unfocused arrows do nothing (quickstart V2)

### Implementation for User Story 2

- [x] T012 [US2] Make `src/components/molecules/OverlayPreview.tsx` focusable (`tabIndex={0}`), focus on click, and handle `keydown` for ArrowLeft/ArrowRight/ArrowUp/ArrowDown only when focused (FR-011); call `preventDefault` on handled keys
- [x] T013 [US2] On each arrow key in `src/components/molecules/OverlayPreview.tsx`, update `offsetAtom` by ±1 PDF point (`→ x+=1`, `← x-=1`, `↑ y+=1`, `↓ y-=1`) per contract §2
- [x] T014 [US2] Apply delta to the marker layer with CSS transform / positioning using `displayScale` (`translate(delta.x * scale, …)` with correct Y sign so visual ↑ matches `y+=1` in Generate) without re-invoking `renderPdfPage` on each nudge (SC-002)
- [x] T015 [US2] Manually validate quickstart V2 in `specs/002-overlay-preview/quickstart.md` (1pt steps, focus gating, snappy updates)

**Checkpoint**: Interactive alignment delta works in the preview

---

## Phase 5: User Story 3 - Generate Final PDF Using the Chosen Delta (Priority: P1)

**Goal**: Generate applies delta to marker draw position, opens final PDF in a new browser tab, keeps in-app overlay preview

**Independent Test**: Nudge → Generate → new tab shows matching shift; app preview remains (quickstart V3, V5)

### Implementation for User Story 3

- [x] T016 [US3] Extend `src/helpers/generateMarkers.ts` to accept optional `delta: { x: number; y: number }` (default `{0,0}`) and draw with `x: prepared.x + delta.x`, `y: prepared.y + delta.y` while keeping `prepareMarkerPageForOverlay` crop behavior (FR-007)
- [x] T017 [US3] Update `src/components/organisms/Settings.tsx` to pass current `offsetAtom` into `generateMarkers`, keep Generate busy/disabled while running, and on success call `window.open(blobUrl, '_blank')` in the same click/async handler chain (FR-008)
- [x] T018 [US3] Ensure `src/App.tsx` keeps `OverlayPreview` mounted after Generate (do not swap to final-PDF iframe); optionally still set `outputPDFAtom` to the blob URL for bookkeeping
- [x] T019 [US3] Manually validate quickstart V3 and V5 in `specs/002-overlay-preview/quickstart.md` (delta applied in new tab; zero-delta still works; preview stays)

**Checkpoint**: End-to-end align → generate → new tab complete

---

## Phase 6: User Story 4 - Replace Static Pre-Generate Visualizer (Priority: P2)

**Goal**: Confirm the old static visualizer is no longer the alignment tool; in-app surface stays interactive overlay after Generate

**Independent Test**: Full flow load → align → generate → new tab; in-app pane is always `OverlayPreview` (quickstart V1–V3)

### Implementation for User Story 4

- [x] T020 [US4] Remove or stop using `src/components/molecules/PDFPreview.tsx` from `src/App.tsx` for the alignment workflow so the static iframe is not the pre-generate surface (FR-002)
- [x] T021 [US4] Leave a brief comment on `src/components/molecules/PDFPreview.tsx` (or delete if unused) stating final review is via new-tab viewer and alignment is `OverlayPreview`
- [x] T022 [US4] Manually validate quickstart V4 (file replace resets delta) and confirm in-app pane never switches to the old static visualizer after Generate

**Checkpoint**: Old visualizer role fully replaced for alignment

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Build sanity and docs

- [x] T023 Run `npm run build` and fix TypeScript errors in `src/helpers/renderPdfPage.ts`, `src/components/molecules/OverlayPreview.tsx`, `src/helpers/generateMarkers.ts`, `src/components/organisms/Settings.tsx`, `src/App.tsx`
- [x] T024 [P] Update `docs/06_CORE_FEATURES.md` (preview / generate sections) to describe interactive overlay preview, 1pt arrow delta, Generate opens new tab, and preview shows full marker page
- [x] T025 [P] Re-run full `specs/002-overlay-preview/quickstart.md` V1–V5

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies
- **Foundational (Phase 2)**: Depends on Setup — BLOCKS all user stories
- **US1 (Phase 3)**: Depends on Foundational — MVP preview
- **US2 (Phase 4)**: Depends on US1 `OverlayPreview` existing
- **US3 (Phase 5)**: Depends on US2 delta in `offsetAtom` (can stub delta earlier, but validation needs nudges)
- **US4 (Phase 6)**: Depends on US1–US3 wiring in `App.tsx`
- **Polish (Phase 7)**: After desired stories complete

### User Story Dependencies

- **US1 (P1)**: After Phase 2 — composite preview only
- **US2 (P1)**: After US1 component shell — keyboard + transform
- **US3 (P1)**: After delta exists — Generate + new tab
- **US4 (P2)**: Cleanup/confirmation that static visualizer is gone

### Within Each User Story

- Helper/render before UI
- UI before App wiring
- Manual quickstart check at end of story

### Parallel Opportunities

- T001 ∥ T002 (setup)
- T005 can overlap docs of atom after T004 shape is clear
- T024 ∥ T025 (polish)
- US2/US3 should stay sequential on `OverlayPreview.tsx` / `Settings.tsx` to avoid file conflicts

---

## Parallel Example: User Story 1

```bash
# After T003 exists:
Task: "T006 Create OverlayPreview.tsx composite layers"
Task: "T007 Empty/one-PDF states in OverlayPreview.tsx"
# Then:
Task: "T009 Wire App.tsx to OverlayPreview"
Task: "T010 Reset offsetAtom on file change"
```

---

## Parallel Example: Foundational

```bash
Task: "T003 Create renderPdfPage.ts"
Task: "T004 Enforce offsetAtom delta conventions"
# T005 after T004
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 Setup
2. Phase 2 Foundational
3. Phase 3 US1 — composite preview without Generate
4. **STOP and VALIDATE** quickstart V1
5. Then add US2 (nudges) before claiming alignment value

### Incremental Delivery

1. Setup + Foundational
2. US1 → preview MVP
3. US2 → interactive delta
4. US3 → Generate + new tab (full P1 value)
5. US4 → visualizer replacement cleanup
6. Polish

### Parallel Team Strategy

1. Shared Setup + Foundational
2. Dev A: OverlayPreview US1/US2
3. Dev B: generateMarkers delta + Settings new-tab (after atom contract agreed)
4. Dev C: docs / US4 cleanup

---

## Notes

- [P] = different files, no incomplete dependencies
- Preview must NOT call crop helpers; Generate still does
- Arrow step is exactly 1 PDF point; focus required
- Final PDF opens in new browser tab; in-app `OverlayPreview` stays
- No mouse-drag in v1
- Commit after each task or logical group when implementing

# Tasks: Fix A3 Marker PDF Overlay Positioning Issue

**Feature**: Fix A3 Marker PDF Overlay Positioning Issue  
**Branch**: 001-fix-a3-overlay  
**Date**: 2026-10-06  
**Spec**: [spec.md](../001-fix-a3-overlay/spec.md)  
**Plan**: [plan.md](../001-fix-a3-overlay/plan.md)  
**Research**: [research.md](../001-fix-a3-overlay/research.md)  
**Data Model**: [data-model.md](../001-fix-a3-overlay/data-model.md)

---

## Implementation Strategy (MVP First, Incremental Delivery)

This feature follows an **MVP-first approach**:
1. **Phase 1: MVP** - Implement core cropping functionality with minimal code
2. **Phase 2+:** Add additional features and edge case handling as needed

**Rationale**: The spec requires fixing a positioning bug, so we start with the essential crop-and-overlay flow, then add polish and error handling.

---

## Tasks

### Phase 1: Setup

**Goal**: Initialize project structure and dependencies for PDF operations.

- [ ] T001 Create src/pdf-overlay directory for main overlay service
- [ ] T002 Install pdf-lib dependency (npm install pdf-lib)
- [ ] T003 Create tests/integration directory for integration tests
- [ ] T004 Set up Jest configuration in package.json for PDF tests

---

### Phase 2: Foundational Tasks

**Goal**: Implement core page detection and cropping utilities needed by all user stories.

#### Data Model Implementation

- [ ] T005 [P] Create Page model with detectOversizedPage function (src/pdf-overlay/page-detector.js)
  - Include width, height, pageNumber, sourcePDF properties
  - Add isOversized boolean detection logic
  - Include originX=0, originY=0 for top-left positioning

- [ ] T006 [P] Create OverlayOperation model with crop logic (src/pdf-overlay/overlay-operation.js)
  - Implement resize_if_needed method
  - Implement position_with_origin method
  - Implement apply_overlay method
  - Handle mainPDFPath and markerPDFPath parameters

#### Core Functions

- [ ] T007 [P] Implement calculateCropRatio function (src/pdf-overlay/crop-utils.js)
  - Use larger dimension's scaling factor as limiting factor
  - Formula: min(A4.width/page.width, A4.height/page.height)
  - Return cropFactor ≤ 1.0 for oversized pages

- [ ] T008 Implement cropFromBottomRight function (src/pdf-overlay/crop-utils.js)
  - Crop excess from bottom-right only, keeping top-left as origin
  - Maintain aspect ratio during crop
  - Preserve original resolution within crop area

- [ ] T009 Implement getA4Dimensions constant (src/pdf-overlay/constants.js)
  - Set A4_WIDTH_POINTS = 595.28
  - Set A4_HEIGHT_POINTS = 841.89
  - Include conversion helpers to mm if needed

---

### Phase 3: User Story 1 (P1) - A3 Marker Page on A4 Main Document

**Goal**: Support overlaying A3 marker pages onto A4 main documents with automatic cropping.

#### Independent Test Criteria for US1:
- [ ] A3 marker page loads and is detected as oversized
- [ ] Crop factor calculated correctly (~0.5 for A3-to-A4)
- [ ] Cropped page fits exactly within A4 bounds (595.28 pt × 841.89 pt)
- [ ] Overlay positions cropped page from top-left corner (0, 0)
- [ ] Original resolution maintained within crop area

#### Implementation Tasks

- [ ] T010 [P] [US1] Create page-size-detector module (src/pdf-overlay/page-size-detector.js)
  - Detect PDF page dimensions from metadata
  - Compare against A4 standard dimensions
  - Return Page object with width, height, isOversized flag

- [ ] T011 [P] [US1] Create crop-page-to-a4 function (src/pdf-overlay/crop-page-to-a4.js)
  - Load marker PDF page using pdf-lib
  - Calculate crop ratio based on larger dimension
  - Apply viewport transformation to crop from bottom-right
  - Return cropped page with origin at (0, 0)

- [ ] T012 [P] [US1] Create overlay-service integration (src/pdf-overlay/overlay-service.js)
  - Integrate page detection with cropping
  - Chain operations: detect → crop if needed → overlay
  - Handle both A3 and A4 marker pages

- [ ] T013 [US1] Write unit tests for page size detection (tests/unit/page-detection.test.js)
  - Test case: A3 page detected as oversized
  - Test case: A4 page detected as normal
  - Test case: Custom oversized page (e.g., 17x22 inch)

- [ ] T014 [US1] Write unit tests for crop ratio calculation (tests/unit/crop-ratio.test.js)
  - Test crop factor for A3-to-A4 conversion
  - Test crop factor for smaller pages (no crop)
  - Verify aspect ratio is maintained

- [ ] T015 [US1] Write integration test for full overlay workflow (tests/integration/pdf-overlay-a3.test.js)
  - Load sample A4 main PDF
  - Load sample A3 marker PDF  
  - Run detect → crop → overlay pipeline
  - Verify output PDF contains correctly positioned overlay

---

### Phase 4: User Story 2 (P2) - Normal A4 Marker Page (No Change Required)

**Goal**: Ensure A4-sized marker pages are overlaid without any cropping or transformation.

#### Independent Test Criteria for US2:
- [ ] A4 marker page is detected as not oversized
- [ ] Crop factor = 1.0 (no crop applied)
- [ ] Overlay occurs directly without transformation
- [ ] Positioning from top-left corner maintained
- [ ] No quality degradation or unintended modifications

#### Implementation Tasks

- [ ] T016 [P] [US2] Implement skip-crop-for-a4 function (src/pdf-overlay/skip-crop.js)
  - Detect A4-sized page (width ≤ 595.28 AND height ≤ 841.89)
  - Return cropFactor = 1.0
  - Mark page as ready for direct overlay

- [ ] T017 [P] [US2] Add conditional logic to overlay-service (src/pdf-overlay/overlay-service.js)
  - Check if cropping is needed before proceeding
  - Skip crop operation when cropFactor = 1.0
  - Maintain same overlay positioning logic

- [ ] T018 [US2] Write unit tests for A4 skip-crop behavior (tests/unit/skip-crop.test.js)
  - Test case: Exactly A4 dimensions (no crop)
  - Test case: Slightly under A4 dimensions (no crop)
  - Verify cropFactor = 1.0 for both cases

- [ ] T019 [US2] Write integration test for direct A4-to-A4 overlay (tests/integration/pdf-overlay-a4.test.js)
  - Load sample A4 main PDF
  - Load sample A4 marker PDF
  - Run detect → skip-crop → overlay pipeline
  - Verify output matches expected behavior

---

### Phase 5: User Story 3 (P3) - Edge Cases and Quality Preservation

**Goal**: Handle various edge cases including corrupted PDFs, quality preservation, and non-standard page sizes.

#### Independent Test Criteria for US3:
- [ ] Corrupted PDF metadata handled gracefully with error message
- [ ] Very large pages (e.g., larger than A3) cropped proportionally
- [ ] Quality preserved within crop area (no blur or pixelation)
- [ ] Aspect ratio maintained for all page sizes
- [ ] Clear error messages for invalid inputs

#### Implementation Tasks

- [ ] T020 [P] [US3] Implement error-handling utilities (src/pdf-overlay/error-handler.js)
  - Define INVALID_PAGE_INDEX error type
  - Define CORRUPTED_PDF error type  
  - Define MISSING_DIMENSIONS error type
  - Include human-readable error messages

- [ ] T021 [P] [US3] Create quality-preserving crop implementation (src/pdf-overlay/crop-utils.js)
  - Ensure no downsampling during crop
  - Use lossless PDF operations where possible
  - Maintain original resolution within crop bounds

- [ ] T022 [P] [US3] Add page size validation utility (src/pdf-overlay/validation.js)
  - Validate PDF metadata exists
  - Check for valid width/height values
  - Reject invalid dimensions with clear error

- [ ] T023 [US3] Write unit tests for error handling scenarios (tests/unit/error-handling.test.js)
  - Test case: Corrupted PDF file
  - Test case: Invalid page index
  - Test case: Missing dimension metadata

- [ ] T024 [US3] Write unit tests for quality preservation (tests/unit/quality-preservation.test.js)
  - Verify no downsampling occurs
  - Check that resolution is maintained within crop area
  - Validate aspect ratio consistency

---

### Phase 6: Polish & Cross-Cutting Concerns

**Goal**: Add logging, documentation, and final refinements.

#### Implementation Tasks

- [ ] T025 Create structured logging for PDF operations (src/pdf-overlay/logger.js)
  - Log page detection results
  - Log crop operations with before/after dimensions
  - Include operation timestamps

- [ ] T026 Update README.md with feature documentation (specs/001-fix-a3-overlay/README.md)
  - Describe the fix and how it works
  - Document usage examples
  - Include API reference

- [ ] T027 Add quickstart validation guide to repository (specs/001-fix-a3-overlay/quickstart.md)
  - Include test scenarios
  - Document prerequisites and setup commands
  - Add expected outcomes for each scenario

- [ ] T028 Create migration notes for existing codebase (if applicable) (specs/001-fix-a3-overlay/MIGRATION.md)
  - Note changes to overlay positioning logic
  - Document breaking changes if any
  - Provide upgrade checklist

- [ ] T029 Write final integration tests covering all scenarios (tests/integration/pdf-overlay-complete.test.js)
  - Test A3 marker on A4 main document
  - Test A4 marker on A4 main document
  - Test error handling with corrupted inputs
  - Verify end-to-end workflow

- [ ] T030 Perform code review and add inline comments (src/pdf-overlay/**/*.js)
  - Add JSDoc documentation to functions
  - Explain crop logic in comments
  - Document edge cases handled

---

## Dependencies

### Execution Order Graph

```
Phase 1: Setup → Phase 2: Foundational → Phase 3+: User Stories → Phase 6: Polish
           ↓              ↓                        ↓                          ↓
      T001-T004      T005-T009            US1 (T010-T015)         US2 (T016-T019)
                                    └────────────┬───────────────┘
                                                   ↓
                                            US3 (T020-T024) → Polish (T025-T030)
```

**Key Dependencies**:
- Phase 2 must complete before any User Story phase can begin
- Each User Story (US1, US2, US3) is independent and can be implemented in parallel
- Polish phase depends on all user stories being complete

### Parallel Execution Opportunities

**Can run simultaneously:**
- T010 (page-size-detector) and T016 (skip-crop-for-a4) - different modules
- T013 and T018 unit tests can be written in parallel
- T025 (logging) is independent of core logic

**Should wait for:**
- Phase 2 foundational tasks must complete before US1, US2, US3
- Polish tasks should only start after user stories are complete

---

## Checklist Validation

All 30 tasks follow the required checklist format:
✅ Checkbox present (`- [ ]`)  
✅ Sequential Task ID (T001-T030)  
✅ Parallel marker `[P]` where applicable  
✅ User story label `[US1]`, `[US2]`, or `[US3]` for story phases  
✅ Clear description with file paths  

---

## Implementation Notes

### MVP Scope
The **minimum viable product** consists of:
- Phase 1 (Setup) + Phase 2 (Foundational) + US1 (P1) only
- This delivers core A3-to-A4 overlay functionality
- US2 (A4 pages) and US3 (edge cases) can be deferred if time-constrained

### Testing Strategy
- Write unit tests for each function as you implement it
- Integration tests validate end-to-end workflows
- Mock corrupted PDF inputs for error handling tests

### Code Quality
- Follow existing project code style from package.json and existing src files
- Add JSDoc comments to all exported functions
- Include inline comments explaining crop logic and edge cases

---

## Next Steps

1. Review tasks.md with the team
2. Run **`/speckit-implement`** to start implementing these tasks
3. Or commit this plan and begin implementation manually

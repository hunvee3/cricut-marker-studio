# Feature Specification: Resize Oversized Marker Pages Before Overlay

**Feature Branch**: `001-resize-marker-a4`

**Created**: 2026-10-06

**Status**: Draft

**Input**: User description: "currently the marker pdf gets overlayed over the main pdf correctly but in the case the marker pdf contains pages that are bigger than A4 (lets say A3 for example) the pdf is miss positioned. I need you to propose a plan to implement the following changes: 1- before overlaying, we need to resize the marker page to A4 - to do so we need to meassure the A4 size from the top left corner, not the bottom left corner. 2- once resized, then we overlay it over the main pdf page"

## Clarifications

### Session 2026-10-06

- Q: When a marker page is larger than A4, should the system keep only the A4-sized area starting at the top-left and discard the rest, or shrink the whole page so it fits inside A4? → A: Crop/window — keep the A4-sized region from the top-left; discard content outside it (not scale-to-fit)
- Q: Should the crop always use fixed ISO A4 dimensions, or should it match the size of the main PDF page being overlaid? → A: Match the destination main PDF page’s width and height (not fixed ISO A4)
- Q: When part of a marker page is discarded by the top-left crop, should the user be told, or should generation stay silent like today? → A: Silent — crop and overlay with no extra message
- Q (plan input): Should the overlayed result be shown in-app? → A: Yes — display the generated overlay in the existing PDF visualizer after generate

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Correct Overlay for Oversized Marker Pages (Priority: P1)

A user uploads a main PDF (commonly A4) and a marker PDF whose page is larger than that main page (for example an A3 marker on an A4 main page). When they generate the marked document, the marker content that falls within a region matching the main page’s width and height, measured from the top-left of the marker page, appears correctly positioned on the corresponding main PDF page—without the vertical or horizontal misalignment that currently occurs.

**Why this priority**: This is the reported defect and the core value of the change. Without it, marker overlays from larger pages are unusable.

**Independent Test**: Upload a known larger-than-main marker PDF (e.g. A3 marker with A4 main) with content near the top-left, generate the overlay, and verify that top-left marker content aligns with the top-left of the main page as expected.

**Acceptance Scenarios**:

1. **Given** a main PDF page (e.g. A4) and a marker PDF page larger than that main page (e.g. A3), **When** the user generates the marked document, **Then** the system first crops the marker page to a region matching the main page’s width and height measured from the marker page’s top-left corner, and only then overlays that result onto the main page.
2. **Given** an oversized marker page with distinctive content near its top-left corner, **When** overlay completes, **Then** that top-left content appears near the top-left of the main page (not shifted as if measured from the bottom-left).
3. **Given** an oversized marker page with content only outside the top-left main-page-sized region (bottom or right overflow), **When** overlay completes, **Then** that overflow content does not appear on the main page.
4. **Given** a main PDF page that is not A4 (e.g. Letter) and a larger marker page, **When** overlay completes, **Then** the crop region matches that main page’s width and height (not a fixed ISO A4 box).

---

### User Story 2 - Unchanged Behavior When Marker Fits the Main Page (Priority: P2)

A user uploads a marker PDF whose pages are the same size as, or smaller than, the corresponding main pages. Generating the marked document continues to overlay markers correctly, with no regression in position or content.

**Why this priority**: Existing successful overlays (especially same-size A4 marker on A4 main) must keep working; the fix must not break the common matching-size case.

**Independent Test**: Overlay using a marker PDF that matches the main page size (and optionally a smaller marker page) and confirm visual alignment matches current correct behavior.

**Acceptance Scenarios**:

1. **Given** a marker PDF page that matches the main page size (e.g. both A4), **When** the user generates the marked document, **Then** the overlay result matches the current correct positioning behavior (no unintended crop or shift).
2. **Given** a marker PDF page smaller than the main page, **When** the user generates the marked document, **Then** the marker is still overlaid without being forced into an incorrect top-left crop that shifts content.

---

### User Story 3 - Mixed Page Sizes in a Marker PDF (Priority: P3)

A user uploads a marker PDF that contains both pages that fit their destination main pages and pages that are larger. Each marker page is prepared independently before overlay so oversized pages are cropped to the matching main page size from the top-left, and fitting pages are left correctly positioned.

**Why this priority**: Improves robustness for real-world marker files; less common than a single oversized page but still valuable.

**Independent Test**: Use a multi-page marker PDF with at least one fitting page and one oversized page; verify each corresponding overlay is correctly positioned.

**Acceptance Scenarios**:

1. **Given** a marker PDF with both fitting and oversized pages relative to their destination main pages, **When** generation runs, **Then** each oversized page is cropped to the top-left main-page-sized region before overlay, and each fitting page overlays without the oversized-page correction changing its correct position.

---

### Edge Cases

- Marker page width larger than the main page but height equal to or smaller than the main page (and the inverse): the crop window still uses the full main-page width and height from the top-left, clipping overflow on the oversized side(s).
- Marker page only slightly larger than the main page: still treated as oversized and corrected via the top-left main-page-sized region.
- Marker or main page in landscape orientation: the crop window uses the destination main page’s actual width and height; the region remains anchored at the top-left of the marker page.
- Marker PDF with multiple pages where only some exceed their destination main page: correction applies per page pair.
- Empty or nearly empty marker page that is larger than the main page: still cropped to the top-left main-page-sized region, then overlaid (result may be blank in the visible area).
- Main PDF page size differs from A4: crop target is that main page’s dimensions, not ISO A4.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Before overlaying a marker page onto a main PDF page, the system MUST detect when that marker page’s dimensions exceed the destination main page’s width and/or height.
- **FR-002**: When a marker page exceeds the destination main page, the system MUST **crop** that page to a region matching the main page’s width and height **before** performing the overlay. The system MUST NOT scale the entire larger page down to fit.
- **FR-003**: The crop region MUST be measured and anchored from the **top-left** corner of the marker page, not from the bottom-left corner.
- **FR-004**: Content of the marker page that lies outside the top-left main-page-sized region MUST NOT appear in the overlay result.
- **FR-005**: After the marker page has been cropped to the main page size (when required), the system MUST overlay that prepared marker page onto the corresponding main PDF page using the existing overlay workflow.
- **FR-006**: Marker pages that already fit the destination main page (same size or smaller) MUST continue to overlay with correct positioning (no regression relative to today’s successful same-size overlay behavior, including A4-on-A4).
- **FR-007**: The crop-then-overlay sequence MUST be applied per marker/main page pair when processing multi-page PDFs.
- **FR-008**: The user-facing generate/download flow MUST remain the same; this change is a correction inside the existing mark/overlay process, not a new user step.
- **FR-009**: The crop region size MUST equal the destination main page’s width and height for that overlay pair (not a fixed ISO A4 box), even when the motivating example is A3 marker on A4 main.
- **FR-010**: When oversized marker content is discarded by the crop, the system MUST NOT show an extra warning, notice, or confirmation; generation proceeds silently as it does today.
- **FR-011**: After a successful generate, the system MUST display the overlayed result PDF in the in-app PDF visualizer (not only leave the original main PDF on screen).

### Key Entities

- **Main PDF**: The primary document that receives marker overlays; page size may be A4 or another size.
- **Marker PDF**: The secondary document whose pages are overlaid onto the main PDF (stamps, marks, annotations as page content).
- **Marker Page**: A single page of the marker PDF, with a defined width and height.
- **Main Page**: The destination page of the main PDF for a given overlay, with a defined width and height that define the crop target when the marker is oversized.
- **Main-Page-Sized Region (Top-Left)**: A rectangular area on a marker page whose width and height match the destination main page and whose origin is the top-left corner of the marker page; used when the marker page is larger than the main page.
- **Prepared Marker Page**: The marker page after any required crop to the top-left main-page-sized region, ready to overlay onto the main page.
- **Overlay Result**: The main PDF page after the prepared marker page has been applied.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In 100% of tested cases where the marker page is larger than the main page (including A3 marker on A4 main), top-left marker content lands within a visually acceptable alignment of the main page’s top-left area (no bottom-origin shift).
- **SC-002**: In 100% of tested same-size marker overlay cases that already work today (including A4-on-A4), positioning remains correct with no new misalignment introduced by this change.
- **SC-003**: Oversized marker content outside the top-left main-page-sized region is absent from the overlay result in 100% of tested oversized cases.
- **SC-004**: Users complete the existing generate-marked-PDF flow without additional steps; the correction is automatic whenever a marker page exceeds its destination main page.
- **SC-005**: A reviewer can verify correct vs incorrect positioning using a simple visual checklist (top-left reference marks on an oversized marker file) in under 5 minutes per test file.
- **SC-006**: For a non-A4 main page with a larger marker page, the kept marker region matches that main page’s width and height in 100% of tested cases (not a fixed A4 crop).
- **SC-007**: After generate, users can inspect the overlayed result in the PDF visualizer without an extra export step, in 100% of successful generate runs during validation.

## Assumptions

- “Resize” (confirmed) means a **crop/window** of the marker page anchored at the **top-left**, not scaling the entire larger page down to fit. Content outside that window is discarded.
- The crop window size (confirmed) matches the **destination main page’s width and height**, not a fixed ISO A4 box. The common A3-on-A4 case is covered because the main page is A4.
- “Oversized” means the marker page’s width or height (or both) exceeds the corresponding dimension of the destination main page.
- Marker pages smaller than or equal to the destination main page do not require the top-left crop step.
- The existing product flow (upload main PDF, upload marker PDF, generate marked PDF) remains unchanged for users.
- Overlay pairing between main pages and marker pages follows whatever page-mapping rules the product already uses; this feature only inserts preparation of oversized marker pages before that overlay.
- PDF coordinate systems that naturally use a bottom-left origin must still produce a region that is visually and logically top-left–anchored on the page; the requirement is about the user’s top-left, not about adopting bottom-left as the measurement origin.
- Main PDF page sizes themselves are not changed by this feature; only oversized marker pages are cropped before overlay.
- Cropping discarded content does not require user notification (confirmed); behavior stays silent within the existing generate flow.
- Exact numeric tolerance for “slightly larger than main page” comparisons can follow normal page-size measurement precision used by the product; no special user-facing threshold is required.

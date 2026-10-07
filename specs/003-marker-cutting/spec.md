# Feature Specification: Enable Cut Regions on Marker Overlay

**Feature Branch**: `003-marker-cutting`

**Created**: 2026-10-06

**Status**: Draft

**Input**: User description: "cutting: - add a Enable cut toggle to the configuration When toggle is on: - user can now draw a rectangle over the preview window (click and hold to draw, lock the drawing on mouse up) - the rectangle area will be used to cut off the content within it from the markers pdf, leaving only the area outside the rectangle. User can draw as many rectangles as he wants, they all are used to cut off content from the markers pdf."

## Clarifications

### Session 2026-10-06

- Q: When marker content inside a cut rectangle is removed, should that area become a clear hole so the main PDF shows through, or a solid blank patch? → A: Clear hole — remove marker content; main PDF shows through (not an opaque white fill)
- Q: When the marker has been nudged with the arrow keys, should a cut rectangle remove what you see under that box on the preview, or ignore the nudge? → A: WYSIWYG — cut the marker content that appears under the rectangle on the preview, including after alignment nudges
- Q: On the overlay preview, should cut rectangles only show as outlines, or also hide marker ink inside those boxes? → A: Outlines with a transparent red background fill; marker ink remains visible inside until Generate (not live punched holes)

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Turn On Enable Cut and Draw a Cut Rectangle (Priority: P1)

A user has loaded a main PDF and a marker PDF and sees the overlay preview. They turn on **Enable cut** in the configuration panel. They click and hold on the preview, drag to form a rectangle, and release the mouse. The rectangle locks in place on the preview and marks an area that will be removed from the marker content.

**Why this priority**: Drawing at least one cut region is the core of the feature; without it, Enable cut has no effect.

**Independent Test**: Enable cut → draw one rectangle on the preview → confirm it stays visible after mouse up and is listed/remembered as a cut region.

**Acceptance Scenarios**:

1. **Given** Enable cut is off, **When** the user tries to click-drag on the preview, **Then** no new cut rectangle is created (normal preview/alignment behavior continues).
2. **Given** Enable cut is on and both PDFs are loaded, **When** the user click-holds, drags, and releases on the preview, **Then** a rectangle is locked at that area on the preview.
3. **Given** the user has locked a rectangle, **When** they view the preview, **Then** the cut region remains visible as an outline with a transparent red fill so they can see the area that will be removed, while marker ink inside the rectangle is still visible underneath.

---

### User Story 2 - Draw Multiple Cut Rectangles (Priority: P1)

With Enable cut on, the user draws several rectangles on the preview. Every locked rectangle participates in cutting: all area inside any of those rectangles is removed from the marker PDF; content outside all rectangles remains.

**Why this priority**: The request explicitly allows as many rectangles as needed; multi-region cutting is part of the primary value.

**Independent Test**: Draw two or more non-overlapping rectangles → Generate → confirm marker content is missing inside each rectangle and present outside them.

**Acceptance Scenarios**:

1. **Given** Enable cut is on, **When** the user draws a second (and further) rectangle after the first, **Then** each new rectangle is added without removing the previous ones.
2. **Given** multiple cut rectangles exist, **When** the final overlay PDF is generated with Enable cut on, **Then** marker content inside **any** of those rectangles is absent (clear hole; main PDF shows through), and marker content outside all of them remains.
3. **Given** two rectangles that overlap, **When** Generate runs with Enable cut on, **Then** the union of the rectangles is cut out as clear holes (no marker content remains in the overlapping or non-overlapping interiors; main shows through).

---

### User Story 3 - Generate Applies Cuts Only When Enable Cut Is On (Priority: P1)

After defining cut rectangles, the user generates the overlay PDF. Cuts are applied to the marker PDF only when Enable cut is on. The result still uses the existing overlay flow (alignment offset, page pairing, and any existing crop behavior).

**Why this priority**: Cutting only matters if it affects the deliverable document under the correct toggle state.

**Independent Test**: With Enable cut on and rectangles drawn, Generate and verify holes in marker content; turn Enable cut off and Generate again and verify marker content is intact in those areas.

**Acceptance Scenarios**:

1. **Given** Enable cut is on and at least one cut rectangle exists, **When** the user generates the overlay PDF, **Then** the marker layer in the result has content removed inside every cut rectangle as a clear hole so the main page shows through (not a solid blank fill).
2. **Given** cut rectangles exist but Enable cut is off, **When** the user generates, **Then** those rectangles are not applied (marker content in those areas remains).
3. **Given** Enable cut is on but the user has drawn no rectangles, **When** the user generates, **Then** the marker is overlaid without additional cut holes (same as cut disabled for empty region list).

---

### User Story 4 - Clear or Disable Cut Drawing Without Losing Core Overlay (Priority: P2)

The user can turn Enable cut off to stop drawing new rectangles and to stop applying cuts at Generate, while keeping the rest of the alignment/overlay workflow usable. They can clear all cut rectangles to start over while Enable cut remains on.

**Why this priority**: Prevents stuck or accidental cut regions; secondary to drawing and applying cuts.

**Independent Test**: Draw rectangles → Clear all → confirm none remain; toggle Enable cut off → confirm drag no longer creates rectangles.

**Acceptance Scenarios**:

1. **Given** Enable cut is on and rectangles exist, **When** the user chooses Clear all cut regions, **Then** all rectangles are removed from the preview and will not affect the next Generate.
2. **Given** Enable cut is turned from on to off, **When** the user interacts with the preview, **Then** they cannot draw new cut rectangles (arrow-key alignment remains available if it was before).
3. **Given** Enable cut is turned off after rectangles were drawn, **When** Enable cut is turned on again without clearing, **Then** previously drawn rectangles are shown again and will apply at Generate unless cleared.

---

### Edge Cases

- Click without meaningful drag (zero or near-zero size): no rectangle is locked, or a degenerate rectangle is discarded.
- Rectangle drawn partly outside the preview page bounds: only the portion intersecting the preview page is kept as the cut region.
- Enable cut on before both PDFs are loaded: drawing is unavailable until the overlay preview is ready.
- Very many rectangles: all still apply; performance remains acceptable for typical interactive use (tens of regions).
- Cut rectangles after the user changes alignment delta: Generate still removes the marker content that appeared under those rectangles on the preview (WYSIWYG), accounting for the current alignment delta.
- Replacing the main or marker PDF: cut rectangles reset (clear) because page geometry may change.
- Cut regions that cover the entire page: marker content is fully removed for that page’s overlay (blank marker contribution).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The configuration panel MUST provide an **Enable cut** toggle (on/off).
- **FR-002**: When Enable cut is off, the system MUST NOT create cut rectangles from pointer drawing on the preview, and MUST NOT apply cut regions when generating the overlay PDF.
- **FR-003**: When Enable cut is on and the overlay preview is available, the user MUST be able to draw a rectangle by click-and-hold, drag, and release (mouse up locks the rectangle).
- **FR-004**: Each locked rectangle MUST be retained as a cut region and shown on the preview while Enable cut is on (or when regions are restored after toggling back on). Preview display MUST use a rectangle **outline plus a transparent red background fill**; marker content inside the rectangle MUST remain visible on the preview until Generate (preview does not punch a live hole).
- **FR-005**: The user MUST be able to draw multiple cut rectangles; all of them MUST participate in cutting.
- **FR-006**: When Generate runs with Enable cut on, the system MUST remove marker PDF content that falls **inside** any cut rectangle as a **clear hole** (main PDF shows through), leaving marker content that lies **outside** all cut rectangles. The cut area MUST NOT be filled with opaque white or paper-colored paint.
- **FR-013**: Cut holes MUST be visually transparent with respect to the main page in the final overlay PDF (main artwork remains visible where marker content was removed).
- **FR-007**: Overlapping cut rectangles MUST cut the union of their interiors (no marker content remains inside any rectangle).
- **FR-008**: The system MUST provide a Clear all action that removes every cut rectangle from the current session.
- **FR-009**: Replacing the main PDF or marker PDF MUST clear all cut rectangles.
- **FR-010**: Degenerate (empty / near-zero) drag gestures MUST NOT create a cut rectangle.
- **FR-011**: Enable cut MUST NOT remove the existing overlay preview, alignment delta, or Generate flow when off; it only gates cut drawing and cut application.
- **FR-012**: Cut application MUST target the marker PDF content used in the overlay (not the main PDF page content).
- **FR-014**: Cut rectangles MUST be interpreted in a WYSIWYG way relative to the overlay preview: the content removed from the marker is whatever marker content appears under each rectangle on the preview after the current alignment delta is applied. At Generate time, the system MUST use the alignment delta then in effect so holes match the preview.

### Key Entities

- **Enable Cut Setting**: On/off configuration flag controlling cut drawing and whether cuts apply at Generate.
- **Cut Rectangle**: A rectangular region on the overlay preview defining an area of the marker to remove; defined by opposite corners from a drag gesture.
- **Cut Region Set**: The ordered or unordered collection of all cut rectangles for the current session.
- **Marker PDF**: The overlay document whose content inside cut rectangles is removed when Enable cut is on at Generate.
- **Overlay Preview**: The interactive first-page composite where cut rectangles are drawn and displayed.
- **Final Overlay PDF**: The generated document after marker preparation, optional cuts, alignment, and overlay onto the main PDF.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With Enable cut on, 100% of validation runs that complete a click-drag-release on the preview produce a locked visible rectangle (excluding discarded near-zero drags).
- **SC-002**: In 100% of Generate runs with Enable cut on and N≥1 rectangles, marker content inside each rectangle is absent in the final PDF with the main page showing through those areas (not covered by a solid blank patch), and marker content outside all rectangles remains visible where it existed before.
- **SC-007**: When the marker is nudged before Generate, cut holes in the final PDF match the preview rectangles’ visual positions in 100% of tested nudged cases (WYSIWYG).
- **SC-003**: In 100% of Generate runs with Enable cut off (even if rectangles were drawn earlier), marker content inside those rectangle areas is still present in the final PDF.
- **SC-004**: Users can add at least 5 cut rectangles in one session and have all of them applied in a single Generate without losing earlier rectangles.
- **SC-005**: Clear all removes every cut rectangle from the preview in under 1 second of perceived delay and prevents them from affecting the next Generate.
- **SC-006**: At least 9 of 10 first-time testers can enable cut, draw two rectangles, and produce a final PDF that matches those cut-outs on the first successful attempt.

## Assumptions

- Cut rectangles are drawn on the same overlay preview used for alignment (first-page composite of main + marker).
- Cutting removes marker ink/content inside rectangles as a **clear hole** (confirmed) so the main PDF shows through; it does not delete pages, does not paint opaque white fills, and does not alter main PDF artwork.
- Cut placement is **WYSIWYG** (confirmed): rectangles cut the marker content visible under them on the preview after alignment nudges; Generate uses the alignment delta in effect at Generate time.
- The same cut region set is applied to each marker page used during Generate (mapped consistently with that page’s overlay placement), unless a page has no corresponding marker.
- Arrow-key alignment remains available; when Enable cut is on, rectangle drawing uses pointer drag, while arrow keys still adjust alignment delta (pointer drag is for cuts, not for moving the marker).
- Individual rectangle edit/resize after lock is out of scope for v1; users clear all and redraw if needed.
- Preview cut guides use outline + transparent red fill (confirmed); they do not hide marker ink on the preview. Final PDF still uses clear holes (main shows through) when Enable cut is on at Generate.
- Turning Enable cut off does not destroy the Cut Region Set; turning it back on restores the rectangles on the preview.
- Replacing either uploaded PDF clears cut rectangles because page size/content may change.
- Near-zero size threshold uses a small practical minimum so accidental clicks do not create tiny cut regions.
- Existing marker crop / top-left placement / alignment delta behavior still runs; cuts are an additional step on marker content before or as part of overlay generation.

# Feature Specification: Card Cut SVG Helper

**Feature Branch**: `012-cut-svg-helper`

**Created**: 2026-12-31

**Status**: Draft

**Input**: User description: "cut svg helper: add a button to the cut marks modal that, making usage of the deck, size and layout of the cards, generates a single svg with a grid of rectangules (with rounded corners) where each rectangule correspond in size and position with each card of the grid. the rectangules are black filled and each is centered with their respective card. also add a control to modify the radius for the corners and an info note indicating the full svg size w and h. The svg should be downloadable from that modal. the rectangules should be spaced using the gap information too. by all mean it should reflect the actual card grid."

## Clarifications

### Session 2026-12-31

- Q: Should the downloaded SVG be the full card-sheet size, or only as large as the card grid itself? → A: Tight box around the card grid only. Width and height change with card size, rows, columns, and gaps. Margins are left out.
- Q: If some slots on the first sheet have no card image, should the SVG still include a rectangle for every slot in the grid? → A: One rectangle for every slot in the first-sheet grid, including empty slots.
- Q: Should each black rectangle match the card’s finished trim size, or the larger size that includes bleed? → A: Finished card trim size. Bleed is left out of the rectangles and of the SVG box.
- Q: When the deck needs more than one sheet, should the SVG show only the first sheet’s grid, or every card in the deck? → A: First sheet only. The SVG is the grid of that one sheet, even if more cards continue on later sheets.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Download a Cut Drawing That Matches the Card Grid (Priority: P1)

A user is preparing cards to print and cut. In the Cut marks window they download one SVG file that contains a black, filled, rounded rectangle for every card slot on the first sheet. Each rectangle has the same width and height as its card. Neighboring rectangles keep the same relative positions and gaps as the cards on the sheet. The SVG canvas is a tight box around that grid: it starts at the outer edges of the outermost cards and leaves out the sheet margins.

**Why this priority**: The download is the whole purpose of the helper. Without a grid that matches the real card sizes and spacing, the file cannot be used to cut.

**Independent Test**: Configure a known card size, layout, and gaps, download the SVG from the Cut marks window, and confirm one black rounded rectangle sits on each first-sheet card slot at the same size and relative position, and that the file size matches the tight grid box.

**Acceptance Scenarios**:

1. **Given** the Cards workspace has a configured size and layout, **When** the user opens the Cut marks window, **Then** a download action for the cut-grid drawing is available.
2. **Given** a grid layout with more than one card slot on the first sheet, **When** the user downloads the cut-grid drawing, **Then** the file is a single SVG whose canvas is a tight box around the card grid, and it contains one black filled rectangle per first-sheet card slot.
3. **Given** that downloaded drawing, **When** the user compares each rectangle with the matching card, **Then** the rectangle’s width and height match that card’s trim size, and neighboring rectangles keep the same relative centers as those cards.
4. **Given** a horizontal gap and a vertical gap greater than zero, **When** the user downloads the drawing, **Then** neighboring rectangles are separated by those same gaps.
5. **Given** a margin greater than zero, **When** the user downloads the drawing, **Then** the SVG does not include that margin. The canvas still starts at the outer edges of the outermost card rectangles.
6. **Given** the cut-mark style is None, **When** the user opens the Cut marks window, **Then** the cut-grid download is still available.
7. **Given** a first-sheet grid with some empty slots, **When** the user downloads the drawing, **Then** the SVG still contains one rectangle for every slot, including the empty ones, and the canvas stays the tight box around the full grid.

---

### User Story 2 - Set the Corner Radius (Priority: P1)

The user chooses how round the card corners are before downloading. A control on the Cut marks window sets the corner radius for every rectangle in the drawing. Changing the radius does not change the rectangle size, position, or the full SVG size.

**Why this priority**: Playing cards are usually cut with rounded corners. The user asked for this control in the same window as the download.

**Independent Test**: Set a non-zero radius, download the SVG, and confirm every rectangle uses that radius while size, position, and canvas size stay the same as with a zero radius.

**Acceptance Scenarios**:

1. **Given** the Cut marks window is open, **When** the user views the cut-grid helper, **Then** a corner-radius control is visible and starts at 0 millimetres.
2. **Given** a radius greater than 0, **When** the user downloads the drawing, **Then** every rectangle has that same circular corner radius on all four corners.
3. **Given** a radius of 0, **When** the user downloads the drawing, **Then** every rectangle has square corners and still matches the card size and relative position.
4. **Given** the user changes only the radius, **When** they download again, **Then** rectangle size, rectangle position, gaps, and the full SVG width and height are unchanged.
5. **Given** the radius control, **When** the user asks for help on that control, **Then** a short explanation says the radius applies to the corners of every card shape in the downloaded drawing.

---

### User Story 3 - See the Full Drawing Size (Priority: P2)

Before downloading, the user sees an information note that states the full SVG width and height. The note uses millimetres and matches the tight box around the card grid. It updates when card size, rows, columns, gaps, or layout change the grid extent.

**Why this priority**: The user asked for this note so they know the physical size of the file they will cut.

**Independent Test**: Open the Cut marks window, read the size note, download the SVG, and confirm the note’s width and height match the file’s canvas size.

**Acceptance Scenarios**:

1. **Given** the Cut marks window is open, **When** the user looks at the cut-grid helper, **Then** a note shows the full SVG width and the full SVG height in millimetres.
2. **Given** a regular grid of cards, **When** the user reads the note, **Then** the width equals the card widths plus the horizontal gaps between them, and the height equals the card heights plus the vertical gaps between them.
3. **Given** the size note is visible, **When** the user downloads the SVG, **Then** the file’s full canvas width and height match the values in the note.
4. **Given** the user changes only the corner radius, **When** the note is read again, **Then** the displayed width and height stay the same.
5. **Given** the user changes only the sheet margin, **When** the note is read again, **Then** the displayed width and height stay the same.

---

### User Story 4 - Keep the Drawing Aligned After Layout Changes (Priority: P2)

After the user changes card size, rows, columns, gaps, layout mode, or advanced slot placement, the next download reflects the new first-sheet grid. Gutterfold, stacked, and advanced layouts use the same relative slot sizes and spacing the cards themselves use. A margin-only change does not change the drawing.

**Why this priority**: The user said the drawing must reflect the actual card grid. A stale grid would cut in the wrong places.

**Independent Test**: Change one layout setting, download again, and confirm the new SVG matches the updated first-sheet card grid inside a tight bounding box.

**Acceptance Scenarios**:

1. **Given** a downloaded drawing for the current grid, **When** the user changes card width or height and downloads again, **Then** each rectangle uses the new card size and the SVG canvas size updates to the new tight grid box.
2. **Given** a downloaded drawing, **When** the user changes the horizontal or vertical gap and downloads again, **Then** the spacing between rectangles matches the new gap and the SVG canvas size updates.
3. **Given** gutterfold layout, **When** the user downloads the drawing, **Then** the SVG includes a rectangle for each first-sheet slot of that layout, including the mirrored lower half, at the same size and relative position as those cards.
4. **Given** stacked layout, **When** the user downloads the drawing, **Then** the SVG contains one rectangle whose size matches the single card, and the canvas size equals that card size.
5. **Given** advanced layout with custom slot sizes and positions, **When** the user downloads the drawing, **Then** each rectangle uses that slot’s own width and height, neighboring rectangles keep the same relative placement as those slots, and the canvas is the tight box around all of those slots.
6. **Given** the deck has no images yet, **When** the user downloads the drawing, **Then** the SVG still shows the configured first-sheet grid.

---

### Edge Cases

- What happens when the current layout produces no card slots on the sheet? The download action is unavailable, and the size note shows no grid size. The user is told there is no card grid to export.
- What happens when the corner radius is larger than half the shorter side of the smallest card on the sheet? The control does not accept a radius that would exceed that limit. The largest allowed radius is half the shorter side of the smallest card rectangle.
- What happens when the radius is negative or not a number? The control rejects the value and keeps the last valid radius.
- What happens when copies or extra deck cards continue onto later sheets? The single SVG still describes only the first sheet’s grid. Later sheets reuse that same slot arrangement. Confirmed: the file does not grow to include every card in the deck.
- What happens when bleed is greater than zero? Rectangles match the card trim size, not the extra bleed around the artwork. Bleed is not added to the SVG canvas. Confirmed: trim size is the cut size.
- What happens when the sheet margin changes? The SVG stays the same, because margins are left out of the tight grid box.
- What happens when cut marks are hidden or a cut-mark color is set? The downloaded shapes stay solid black. Cut-mark style and color do not change the SVG.
- What happens when the interface language is Spanish? Labels, the size note, help text, and the empty-grid message appear in Spanish.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Cut marks window MUST offer a download action that produces one SVG file of the card cut grid.
- **FR-002**: The SVG canvas MUST be a tight box around the first-sheet card grid. Its origin MUST be the top-left outer corner of that grid. Sheet margins MUST NOT be included.
- **FR-003**: The SVG MUST contain one black filled rectangle for each card slot on the first sheet of the current layout. Cards that continue onto later sheets MUST NOT add more rectangles or enlarge the SVG.
- **FR-004**: Each rectangle MUST have the same width and height as its card’s finished trim size. Bleed MUST NOT enlarge the rectangle. Neighboring rectangles MUST keep the same relative centers as those cards.
- **FR-005**: Rectangles MUST be spaced with the current horizontal and vertical gaps, and MUST follow the current layout placement relative to the other cards, so the drawing matches the actual first-sheet card grid.
- **FR-006**: The drawing MUST use the current size and layout settings, including grid, gutterfold, stacked, and advanced layouts. Advanced slots MUST use each slot’s own size and relative position.
- **FR-007**: The Cut marks window MUST provide a control for the corner radius, in millimetres, applied equally to all four corners of every rectangle.
- **FR-008**: The default corner radius MUST be 0 millimetres. A radius of 0 MUST produce square corners. A larger valid radius MUST produce rounded corners.
- **FR-009**: The radius MUST NOT be allowed to exceed half the shorter side of the smallest card rectangle on the sheet.
- **FR-010**: Changing the radius MUST NOT change rectangle size, rectangle position, gaps, or the full SVG size.
- **FR-011**: The Cut marks window MUST show an information note with the full SVG width and height in millimetres. Those values MUST match the downloaded file’s canvas size, which is the tight box around the card grid.
- **FR-012**: The user MUST be able to download the SVG from the Cut marks window after choosing the radius.
- **FR-013**: The downloaded file name MUST identify it as the card cut grid.
- **FR-014**: The area outside the black rectangles MUST be empty, so the file can be used as a cut mask.
- **FR-015**: The helper MUST remain available when the cut-mark style is None. Cut-mark style and cut-mark color MUST NOT change the SVG shapes.
- **FR-016**: The helper MUST produce one rectangle for every first-sheet slot, including empty slots and a deck with no card images. Empty slots MUST NOT shrink the SVG canvas.
- **FR-017**: If the current layout has no card slots, the download MUST be unavailable and the user MUST be told that there is no card grid to export.
- **FR-018**: Helper labels, the size note, radius help, and the empty-grid message MUST follow the current interface language (English or Spanish).
- **FR-019**: The radius control MUST include help text explaining that the radius applies to every card shape in the downloaded drawing.
- **FR-020**: Changing only the sheet margin MUST NOT change the SVG canvas size or the rectangle positions inside that canvas.

### Key Entities

- **Card grid**: The first-sheet arrangement of card slots. Its tight outer box is the canvas of the SVG.
- **Card slot**: One card position on the first sheet. It has a trim width, trim height, and a position relative to the other slots. The SVG rectangle for that slot uses those same values.
- **Cut-grid drawing**: The single SVG the user downloads. It contains the black rounded rectangles for the first-sheet slots, the chosen corner radius, and a canvas size equal to the tight box around the card grid.
- **Corner radius**: The millimetre radius of each rectangle corner. It is the same for every rectangle in one download.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: From the Cut marks window, a user can set a corner radius and download the cut-grid drawing in under 1 minute.
- **SC-002**: For a configured first-sheet grid, 100% of card slots have a matching black rectangle whose width, height, and relative center are within 0.1 mm of the card grid.
- **SC-003**: After a change to card size, gap, or layout mode, the next download matches the updated first-sheet grid with no leftover rectangles from the previous layout. A margin-only change leaves the drawing unchanged.
- **SC-004**: The size note and the downloaded file agree on full width and height, and both match the tight box around the card grid.
- **SC-005**: A user can tell, from the Cut marks window alone, the drawing’s full width and height before downloading.
- **SC-006**: Changing only the corner radius changes the corner shape of every rectangle and leaves size, position, and canvas size unchanged.

## Assumptions

- The SVG canvas is a tight box around the card grid, not the full card sheet. Sheet margins are left out. The size note therefore reports the grid’s outer width and height.
- One SVG covers the first sheet only. Confirmed: extra cards and copies that continue onto later sheets use the same slot arrangement and do not add extra pages or extra rectangles to the file.
- Rectangles are drawn for every first-sheet slot in the layout, including slots that do not yet have a card image. Confirmed: empty slots still belong to the grid and do not shrink the SVG.
- Rectangle size is the card trim size the user set. Confirmed: bleed around the artwork is not added to the rectangle or to the SVG canvas.
- The default corner radius is 0 mm so the first download matches the trim until the user chooses a radius.
- The corner radius is a setting of this helper for the current session. It is written into the downloaded file and is not required to be stored in the project file.
- The downloaded file name is `card-cut-grid.svg`.
- Help text belongs on the radius control. The download action itself does not need a help mark.
- Printed cut marks, PDF generation, and the Cricut Markers workspace are outside this feature.
- The project constitution is still an unfilled template, so no extra governance rules apply beyond this specification.

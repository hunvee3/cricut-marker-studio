# Feature Specification: Image Cutter

**Feature Branch**: `013-image-cutter`

**Created**: 2026-12-31

**Status**: Draft

**Input**: User description: "image cutter. given an image file, png or jpeg. allow the user to specify a grid with which the image will be cut and all resulting images will be saved as a zip file. The user may specify the size of the cells or, optionally, add horizontal and vertical cut lines (visuallize in a preview over the image file, they should be movable and deletable. the preview shoudl be zoomable and panable) the user may specify cell size, gap between cells, grid margins (gap outside the grid) This is all a new sub tab in the cards tab"

## Clarifications

### Session 2026-12-31

- Q: After the user sets cell size, should extra cut lines refine that same grid, or should cell size and cut lines be two separate ways to cut? → A: Cell size, horizontal gap, vertical gap, and margin build a regular grid. The user may then add, move, or delete cut lines on that grid. Changing cell size, either gap, or margin rebuilds the regular grid and replaces line edits.
- Q: Should cell size, gap, and margin be entered in image pixels, or in print millimetres? → A: Millimetres, using the image’s print resolution when it has one, otherwise 300 dots per inch.
- Q: After the image is cut, should the pieces only download as a ZIP, or should they also be added to the Cards deck? → A: Ask each time whether to download the ZIP, add the pieces to the deck, or both.
- Q: Should the cutter use one gap for every space between cells, or separate horizontal and vertical gaps? → A: The user sets a horizontal gap and a vertical gap separately.
- Q: Should the outer margin be one value for every side of the grid, or a separate margin for each side? → A: Separate top, right, bottom, and left margins, with a lock control that keeps all four margins the same. When the lock is off, the user can set each side individually.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Cut a Regular Grid and Download the Pieces (Priority: P1)

A user opens the Image cutter section of the Cards workspace, chooses a PNG or JPEG image, and sets cell width, cell height, the horizontal gap, the vertical gap, and the outer margins, all in millimetres. A lock control keeps the top, right, bottom, and left margins the same until the user unlocks them and sets each side individually. The image is cut into one piece per cell. Areas that fall in a margin or in a horizontal or vertical gap are left out of the pieces. After the cut, the user chooses whether to download one ZIP of every piece, add every piece to the Cards deck as fronts, or do both.

**Why this priority**: Cutting the sheet and getting the pieces is the purpose of the feature. Without this, the preview and line tools have nothing to produce.

**Independent Test**: Load a known PNG or JPEG, set a cell size, horizontal gap, vertical gap, and margins that produce a known number of cells, cut the image, and confirm the user is asked whether to download a ZIP, add the pieces to the Cards deck, or both. Then complete each choice and confirm the ZIP contents, the deck, or both match the cut pieces.

**Acceptance Scenarios**:

1. **Given** the Cards workspace is open, **When** the user looks at the Cards configuration sections, **Then** an Image cutter section is available alongside the existing Cards sections.
2. **Given** the Image cutter section is open and no image is loaded, **When** the user chooses a PNG or JPEG file, **Then** that image becomes the cutter source.
3. **Given** a loaded image and a cell width, cell height, horizontal gap, vertical gap, and margins in millimetres that fit at least one cell, **When** the user cuts the image, **Then** the app produces one image per complete cell and asks whether to download a ZIP, add the pieces to the Cards deck, or both.
4. **Given** the cut has finished, **When** the user chooses ZIP only, **Then** one ZIP download is offered and the Cards deck is unchanged.
5. **Given** the cut has finished, **When** the user chooses to add the pieces to the Cards deck, **Then** each piece is added as a front in reading order, starting at the top-left cell, and no ZIP is downloaded.
6. **Given** the cut has finished, **When** the user chooses both, **Then** the ZIP is offered and the same pieces are added to the Cards deck as fronts in reading order.
7. **Given** a top, right, bottom, or left margin greater than zero, **When** the image is cut, **Then** the outer border of that side’s margin is not included in any piece.
8. **Given** a horizontal gap greater than zero, **When** the image is cut, **Then** the vertical strips between neighboring columns are not included in any piece.
9. **Given** a vertical gap greater than zero, **When** the image is cut, **Then** the horizontal strips between neighboring rows are not included in any piece.
10. **Given** a PNG source, **When** the ZIP is opened, **Then** each piece is a PNG. **Given** a JPEG source, **When** the ZIP is opened, **Then** each piece is a JPEG.
11. **Given** the user chose a ZIP download, **When** the ZIP is saved, **Then** the file name identifies it as the image-cutter result, and each piece has a unique name that shows its row and column.
12. **Given** the margin lock is on, **When** the user changes any one margin value, **Then** the top, right, bottom, and left margins all become that same value.
13. **Given** the margin lock is off, **When** the user changes one side’s margin, **Then** only that side’s margin changes.

---

### User Story 2 - See the Cut Grid on a Zoomable Preview (Priority: P1)

After an image is loaded, the user sees that image in a preview with the current cut lines drawn on top. Cell size, horizontal gap, vertical gap, and margin changes update the lines immediately. The user can zoom the preview and pan it so they can inspect the cuts closely or see the whole sheet.

**Why this priority**: The user asked to visualize the cuts on the image. A preview that can be zoomed and panned is how they confirm the grid before cutting.

**Independent Test**: Load an image, change cell size, horizontal gap, vertical gap, and margins, and confirm the overlay lines follow those values. Zoom in, pan, and confirm the image and lines stay aligned.

**Acceptance Scenarios**:

1. **Given** a source image is loaded, **When** the Image cutter preview is shown, **Then** the full image is visible and the current cut lines are drawn over it.
2. **Given** the preview is visible, **When** the user changes cell width, cell height, horizontal gap, vertical gap, or any margin, **Then** the overlay lines move to the new grid without reloading the image.
3. **Given** the preview is visible, **When** the user zooms in or out, **Then** the image and the cut lines stay aligned at the new zoom.
4. **Given** the preview is zoomed so the image is larger than the preview area, **When** the user pans, **Then** the visible part of the image and its cut lines move together.
5. **Given** no source image is loaded, **When** the user opens the Image cutter section, **Then** the preview shows that an image is needed and cutting is unavailable.
6. **Given** unequal side margins, **When** the preview is shown, **Then** the grid starts after each side’s own margin.

---

### User Story 3 - Add, Move, and Delete Cut Lines (Priority: P2)

After a regular grid is built from cell size, horizontal gap, vertical gap, and margins, the user can optionally add horizontal and vertical cut lines on that same grid. Added lines, and the lines that form the current grid, can be moved by dragging and can be deleted. The preview updates as a line moves. The next cut uses the edited lines, so cells no longer have to be a perfectly regular grid. Cell size and cut lines are not separate modes.

**Why this priority**: The user asked for this as an optional way to define cuts when a uniform cell size is not enough, for example on a scanned sheet that is slightly uneven.

**Independent Test**: Add a line, drag it, delete it, and confirm the preview and the cut pieces follow the edited lines.

**Acceptance Scenarios**:

1. **Given** a source image is loaded, **When** the user adds a horizontal cut line, **Then** a new horizontal line appears on the preview and can be selected.
2. **Given** a source image is loaded, **When** the user adds a vertical cut line, **Then** a new vertical line appears on the preview and can be selected.
3. **Given** a cut line is on the preview, **When** the user drags that line, **Then** the line follows the pointer and stays on the image. A horizontal line moves only up and down. A vertical line moves only left and right.
4. **Given** a cut line is on the preview, **When** the user deletes that line, **Then** the line disappears and the neighboring cells join across the removed cut.
5. **Given** the user has moved, added, or deleted lines, **When** they cut the image, **Then** each piece matches the region bounded by the remaining lines, the image edges, and any remaining horizontal or vertical gap.
6. **Given** a regular grid from cell size, horizontal gap, vertical gap, and margins, **When** the user then changes cell size, either gap, any margin, or the margin lock, **Then** the preview rebuilds that regular grid and unsaved line edits from the previous grid are replaced.

---

### User Story 4 - Keep Cutter Work with the Project (Priority: P3)

When the user saves the project, the cutter source image, cell size, horizontal gap, vertical gap, the four margins, the margin lock, and any edited cut lines are stored with the other project data. Opening that project restores the Image cutter section so the user can preview and cut again without choosing the image a second time.

**Why this priority**: Project save already keeps Cards, Booklet, and Markers work. The cutter is part of the same Cards workspace, so losing the source image or grid on save would force the user to rebuild the cuts.

**Independent Test**: Load an image, change the grid, save the project, start a new project, open the saved file, and confirm the cutter image, settings, lock, and lines return.

**Acceptance Scenarios**:

1. **Given** a cutter image and grid are set, **When** the user saves the project and later opens that file, **Then** the Image cutter section shows the same source image, cell size, horizontal gap, vertical gap, four margins, margin lock, and cut lines.
2. **Given** the user starts a new project, **When** the Image cutter section is opened, **Then** no cutter image is loaded and the grid settings return to their defaults.
3. **Given** a saved project with cutter data, **When** it is opened, **Then** Cards deck, Booklet, and Markers data still restore as they do today.

---

### Edge Cases

- What happens when the chosen file is not a PNG or JPEG? The file is rejected and the user is told that the cutter accepts PNG or JPEG only. An already loaded image stays in place.
- What happens when the image cannot be read? The user is told the image could not be loaded, and no preview or cut is produced from that file.
- What happens when cell width, cell height, horizontal gap, vertical gap, or any margin is empty, negative, or not a number? The control keeps the last valid value. Either gap and any margin may be zero. Cell width and cell height must be greater than zero.
- What happens when the margins, gaps, and cell size cannot fit even one complete cell inside the image? Cutting is unavailable and the user is told that the current grid does not produce any complete cell.
- What happens when leftover image area remains on the right or bottom after the last complete cell? Those leftover strips are discarded and are not saved as extra pieces.
- What happens when the image has no print resolution? Cell size, horizontal gap, vertical gap, and margins still use millimetres, converted with 300 dots per inch.
- What happens when a dragged line would leave the image? The line stops at the image edge.
- What happens when two lines of the same orientation occupy the same position? The cut treats them as one cut. The user can still move or delete each line.
- What happens when the user deletes every inner cut line? The remaining piece is the image inside the outer margins, and that single piece follows the same ZIP, deck, or both choice as any other cut.
- What happens when the user cancels the after-cut choice? No ZIP is downloaded and the Cards deck stays unchanged. The cut pieces remain available so the user can choose again without cutting a second time.
- What happens when the interface language is Spanish? Image cutter labels, help text, empty states, and error messages appear in Spanish.
- What happens when the user replaces the source image? The new image is shown, and the regular grid is rebuilt from the current cell size, horizontal gap, vertical gap, and margins. Previous line edits are cleared.
- What happens when a saved project has cutter settings but the source image is missing? The settings restore, the preview asks for an image, and cutting stays unavailable until an image is chosen.
- What happens when the user turns the margin lock back on after setting unequal sides? All four margins become the same value as the top margin.
- What happens when the user turns the margin lock off? The four current margin values stay as they are, and each side can then be edited on its own.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Cards workspace MUST offer a new Image cutter section among the Cards configuration sections.
- **FR-002**: The Image cutter section MUST accept one source image that is a PNG or a JPEG.
- **FR-003**: The user MUST be able to set cell width, cell height, the horizontal gap, the vertical gap, and the top, right, bottom, and left margins, in millimetres.
- **FR-003a**: Millimetre values MUST be converted with the source image’s print resolution when that resolution is present. When it is missing, the conversion MUST use 300 dots per inch.
- **FR-003b**: The Image cutter section MUST provide a margin lock control. When the lock is on, changing any one margin MUST set the top, right, bottom, and left margins to that same value.
- **FR-003c**: When the margin lock is off, the user MUST be able to set each of the four margins individually.
- **FR-003d**: Turning the lock on after unequal margins MUST set all four margins to the current top margin value.
- **FR-003e**: The margin lock MUST start on, with all four margins equal.
- **FR-004**: Cell width and cell height MUST be greater than zero. Horizontal gap, vertical gap, and each margin MUST be allowed to be zero and MUST NOT be negative.
- **FR-005**: A regular grid MUST place cells starting after the left and top margins, repeating each cell and then the matching gap: the horizontal gap between columns and the vertical gap between rows, for as many complete cells as fit before the right and bottom margins.
- **FR-006**: The preview MUST show the source image with the current horizontal and vertical cut lines drawn over it.
- **FR-007**: Changing cell size, horizontal gap, vertical gap, any margin, or the margin lock MUST update the preview lines to the rebuilt regular grid.
- **FR-008**: The preview MUST be zoomable and pannable. Zoom and pan MUST keep the image and the cut lines aligned.
- **FR-009**: The user MUST be able to add a horizontal cut line and a vertical cut line on the current grid preview. Cell size and cut lines MUST work together on one grid. They MUST NOT be separate cutting modes.
- **FR-010**: The user MUST be able to move a cut line by dragging it. Horizontal lines MUST move only vertically. Vertical lines MUST move only horizontally. Lines MUST stay on the image.
- **FR-011**: The user MUST be able to delete a cut line from the preview.
- **FR-012**: Cutting MUST produce one image for each cell region defined by the current lines, excluding margin and both gap areas.
- **FR-013**: After a successful cut, the user MUST be asked whether to download one ZIP of every piece, add every piece to the Cards deck as fronts, or do both.
- **FR-013a**: If the user chooses ZIP, the resulting pieces MUST be saved together as one ZIP download and the Cards deck MUST stay unchanged.
- **FR-013b**: If the user chooses to add the pieces to the Cards deck, each piece MUST be added as a front in reading order, starting at the top-left cell, using the same front-import rules as other Cards images.
- **FR-013c**: If the user chooses both, the ZIP MUST be offered and the same pieces MUST be added to the Cards deck.
- **FR-014**: Each piece MUST keep the source image type: PNG pieces from a PNG source, JPEG pieces from a JPEG source.
- **FR-015**: Each piece file name MUST uniquely identify its row and column in reading order, starting at the top-left cell.
- **FR-016**: Cutting MUST be unavailable when no source image is loaded or when the current grid produces no complete cell. The user MUST be told why.
- **FR-017**: Files that are not PNG or JPEG MUST be rejected with a clear message.
- **FR-018**: Image cutter labels, help on the size, horizontal gap, vertical gap, margin, and margin-lock controls, empty states, and error messages MUST follow the current interface language (English or Spanish).
- **FR-019**: Help marks MUST appear on the cutter option and input controls. Section tabs and action buttons MUST NOT receive help marks.
- **FR-020**: Saving a project MUST store the cutter source image when one is loaded, plus cell size, horizontal gap, vertical gap, the four margins, the margin lock, and the current cut lines. Opening that project MUST restore those values.
- **FR-021**: Starting a new project MUST clear the cutter image and restore default cutter settings, including the margin lock on.
- **FR-022**: Replacing the source image MUST rebuild the regular grid from the current cell size, horizontal gap, vertical gap, and margins.

### Key Entities

- **Source image**: The PNG or JPEG the user loads into the Image cutter. All preview and cut operations use this image. Its print resolution, or 300 dots per inch when none is stored, converts millimetre sizes into the image.
- **Cut grid**: The set of horizontal and vertical cut lines that divide the source image. A regular grid is built from cell size, horizontal gap, vertical gap, and the four margins. The user may then add, move, or delete lines.
- **Margins**: The unused bands on the top, right, bottom, and left of the grid. A lock control keeps the four values the same until the user unlocks them.
- **Cell**: One rectangular region that becomes an output piece. Neighboring columns are separated by the horizontal gap when that gap is set. Neighboring rows are separated by the vertical gap when that gap is set. The outer margins are not part of any cell.
- **Cut piece**: One image cropped from a cell. After a cut, the user chooses whether pieces go into a ZIP, the Cards deck, or both.
- **ZIP result**: The single downloadable archive that contains every cut piece from the current source image and grid, when the user chooses a ZIP download.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user can load a PNG or JPEG, set a regular grid, cut the image, and finish the chosen ZIP, deck, or combined result in under 2 minutes.
- **SC-002**: For a regular grid that produces N complete cells, a ZIP download contains exactly N images, a deck add places exactly N fronts, and each piece’s width and height match that cell’s millimetre size within 0.2 mm.
- **SC-003**: After a cell-size, horizontal-gap, vertical-gap, margin, or margin-lock change, the preview lines match the new grid before the user cuts.
- **SC-004**: A user can zoom and pan the preview and still see cut lines aligned with the image at the new view.
- **SC-005**: After adding, moving, or deleting a cut line, the next cut pieces match the edited preview regions, whether they go to a ZIP, the Cards deck, or both.
- **SC-006**: Saving and reopening a project restores the cutter image, grid settings, four margins, margin lock, and cut lines with no second image pick.
- **SC-007**: A first-time user can tell, from the Image cutter section alone, that they need to load a PNG or JPEG, set the grid, cut the image, and then choose ZIP, Cards deck, or both.
- **SC-008**: With the margin lock on, changing one margin updates all four sides. With the lock off, changing one margin leaves the other three sides unchanged.

## Assumptions

- The Image cutter is a Cards configuration section, shown with the same kind of Cards section tabs used for Size, Print, Cut marks, and Alignment.
- Confirmed: cell size, horizontal gap, vertical gap, and margins are entered in millimetres. Conversion uses the image’s print resolution when present, otherwise 300 dots per inch.
- Confirmed: cell size, horizontal gap, vertical gap, and margins build a regular grid. Optional cut lines refine that same grid. Changing cell size, either gap, any margin, or the margin lock rebuilds the regular grid and replaces line edits. Cell size and cut lines are not separate modes.
- Confirmed: the user sets a horizontal gap and a vertical gap separately.
- Confirmed: top, right, bottom, and left margins can be set separately. A lock control keeps all four margins the same until the user unlocks them. The lock starts on.
- Margins are the unused bands around the outside of the grid. Horizontal gap is the unused band between neighboring columns. Vertical gap is the unused band between neighboring rows. Margins and both gaps are excluded from the output pieces.
- Only complete cells are exported. Leftover strips that cannot form another full cell are discarded.
- Confirmed: after each cut, the user chooses ZIP only, Cards deck only, or both. Deck pieces are added as fronts in reading order and follow the existing Cards front-import rules.
- One source image is cut at a time. Batch cutting of several sheets is out of scope.
- WEBP and other image types already accepted by the Cards deck are out of scope for the cutter. The user asked for PNG or JPEG only.
- Output pieces keep the source type. The cutter does not convert PNG to JPEG or JPEG to PNG.
- Preview zoom and pan are viewing aids. They do not change the cut and are not stored in the project file.
- The default cell size is large enough to be visible on a typical sheet image, the default horizontal gap is 0, the default vertical gap is 0, and the default margins are 0 with the lock on, so the first preview already shows a simple grid after an image is loaded.
- Cutter source image and grid settings belong to the project, consistent with other Cards workspace data.
- Help text belongs on cell size, horizontal gap, vertical gap, margin, margin-lock, and line-editing options. The Cards section tab and the cut or download actions do not get help marks.
- The project constitution is still an unfilled template, so no extra governance rules apply beyond this specification.

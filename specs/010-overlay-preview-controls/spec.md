# Feature Specification: Overlay Preview Rotate, Zoom, Opacity, and Static-Site Project Files

**Feature Branch**: `010-overlay-preview-controls`

**Created**: 2026-12-30

**Status**: Draft

**Input**: User description: "add rotate, zoom and opacity controls to the preview overlay: Rotate: allows to rotate the main or market pdfs independently (this rotation should be considered in the rest of operations). Zoom: allows user to zoom in and out in the preview window to better align pdfs. the zoom is not preserved for later operations, is just visual and preview. opacity: allows user to change the opacity of the marker pdf to better align the pdfs, same as zoom, is just a visual feature. Also, open/save features should work even when the site is published to github pages"

## Clarifications

### Session 2026-12-30

- Q: On the published GitHub Pages site, when the user opens a saved project, how should the PDFs come back? → A: Store the entire PDF files inside a self-contained proprietary project file (not paths only). Open restores documents and settings with no PDF re-selection.
- Q: When the user rotates the main PDF or the marker PDF, which rotation amounts should the controls allow? → A: Only 90° steps (0°, 90°, 180°, 270°) for each document.
- Q: If the main PDF is rotated 90° or 270°, should Generate keep the original page size or swap width and height? → A: Swap to the closest A4 orientation and set the page to actual A4 size (portrait 210×297 mm or landscape 297×210 mm). Crop overflow; do not scale the content to fit.
- Q: When the main PDF is rotated 90° or 270°, should the overlay preview show the full rotated page or the cropped A4 page that Generate will use? → A: Preview shows the cropped A4 page, same size and crop as Generate. If any content is cropped, show a warning.
- Q: When a 90° or 270° main rotation is cropped to A4, which part of the rotated page should stay on the A4 sheet? → A: Keep the center of the rotated page; crop overflow equally on opposite edges.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Rotate the Main or Marker Document Independently (Priority: P1)

A user has loaded a main PDF and a marker PDF and is aligning them on the overlay preview. One of the documents is the wrong way up or sideways. They rotate the **main** document, the **marker** document, or both, **independently**, in **90° steps** only (0°, 90°, 180°, or 270°). The preview updates immediately. That rotation is part of the document placement for later work: Generate, cut drawing, crop of oversized markers, page pairing, and project save/open all use the rotated orientation. Zoom and marker opacity do not change this result.

**Why this priority**: Wrong page orientation blocks alignment. Unlike zoom and opacity, rotation changes the documents the rest of the workflow uses.

**Independent Test**: Load both PDFs, set a visible main rotation and a different marker rotation, confirm the preview shows both, then Generate and confirm the final overlay uses those same rotations.

**Acceptance Scenarios**:

1. **Given** both PDFs are loaded and both rotations are 0°, **When** the user views the overlay preview, **Then** pages appear in their original orientation (same as before this feature).
2. **Given** both PDFs are loaded, **When** the user changes only the main document rotation by a 90° step, **Then** the main layer rotates in the preview to 0°, 90°, 180°, or 270° and the marker layer keeps its own rotation. If the main rotation is 90° or 270°, the preview shows the cropped A4 page that Generate will use.
3. **Given** both PDFs are loaded, **When** the user changes only the marker document rotation by a 90° step, **Then** the marker layer rotates in the preview to 0°, 90°, 180°, or 270° and the main layer keeps its own rotation.
4. **Given** a non-zero main and/or marker rotation, **When** the user presses Generate, **Then** the final overlay PDF applies those same document rotations to every paired page of that document (together with existing alignment offset, crop, cuts, and printer compensation).
5. **Given** the main PDF is rotated 90° or 270°, **When** the user presses Generate, **Then** each final page is actual A4 size in the closer orientation (portrait 210×297 mm or landscape 297×210 mm), the **center** of the rotated main content is kept, overflow is cropped equally on opposite edges without scaling, and content outside the A4 page is discarded.
6. **Given** a non-zero rotation on either document, **When** the user draws cut rectangles or nudges the marker, **Then** those operations use the rotated preview as the user sees it (cuts remove what appears under the rectangle).
7. **Given** the main PDF is rotated 90° or 270° and some rotated content falls outside the A4 page, **When** the preview updates, **Then** a visible warning tells the user that content will be cropped. Generate remains available.
8. **Given** a non-zero rotation, **When** the user changes zoom or marker opacity, **Then** document rotation values stay the same and Generate still uses those rotations.

---

### User Story 2 - Zoom the Overlay Preview (Priority: P1)

While aligning, the user zooms the overlay preview in and out so small details are easier to see. Zoom changes only how large the preview appears. It does not change document size, marker offset, rotation, cuts, Generate output, or saved project settings.

**Why this priority**: Fine alignment is hard at the default fit-to-window size. Zoom is a visual aid only, as requested.

**Independent Test**: Load both PDFs, zoom in, nudge alignment, zoom out, Generate, and confirm the final PDF matches the alignment offset and rotations — not the zoom level.

**Acceptance Scenarios**:

1. **Given** the overlay preview is showing, **When** the user zooms in, **Then** the composite preview appears larger and both layers scale together.
2. **Given** the preview is zoomed in, **When** the user zooms out, **Then** the preview appears smaller, down to a usable minimum that still shows the page.
3. **Given** the user has zoomed, **When** they press Generate, **Then** the final PDF is produced at the real document sizes and placements; zoom is not applied to the output.
4. **Given** the user has zoomed, **When** they save and later open the project, **Then** restored settings do not include the previous zoom; the preview returns to the default fit.
5. **Given** the preview is zoomed in so the page is larger than the window, **When** the user inspects an edge, **Then** they can pan/scroll to see the rest of the page.

---

### User Story 3 - Change Marker Overlay Opacity (Priority: P1)

The user lowers or raises the **marker** layer opacity so they can see the main page through the overlay while aligning. Opacity is preview-only: Generate still draws the marker at full opacity, and opacity is not stored with the project.

**Why this priority**: Opaque overlay ink hides the main artwork and makes alignment slower. Opacity does not belong in the printed result.

**Independent Test**: Lower marker opacity, confirm the main page shows through, Generate, and confirm the final PDF marker is fully opaque.

**Acceptance Scenarios**:

1. **Given** the overlay preview is showing, **When** the user lowers marker opacity, **Then** the marker layer becomes more transparent and the main page is easier to see through it.
2. **Given** marker opacity is below full, **When** the user raises it to full, **Then** the marker layer looks fully opaque again.
3. **Given** marker opacity is not full, **When** the user presses Generate, **Then** the final overlay PDF uses full marker opacity (the same marker ink as if opacity had never been changed).
4. **Given** the user changed marker opacity, **When** they save and later open the project, **Then** marker opacity returns to the default preview value and is not restored from the file.
5. **Given** Enable cut is on, **When** the user changes marker opacity, **Then** cut rectangle outlines remain clearly visible on top of the preview.

---

### User Story 4 - Open and Save a Self-Contained Project on GitHub Pages (Priority: P1)

The app is already published as a static site (GitHub Pages). Today, project Open and Save are unavailable there because they depend on a local file service and on reopening PDFs by disk path. The user on the published site can still create, rename, open, save, and save-as a project. Save produces one proprietary project file that contains **every loaded PDF in full** plus every project setting. Open reads that single file and restores the PDFs and settings with **no PDF re-selection**. The same self-contained file works when the app is run locally.

**Why this priority**: The live app is the published site. A public website cannot reopen files by disk location, so the project file itself must carry the PDFs.

**Independent Test**: On the published site, load PDFs, change settings (including document rotations), Save, New, Open the saved project file only, and confirm PDFs and settings match what was saved with zero extra PDF picks.

**Acceptance Scenarios**:

1. **Given** the user is on the published GitHub Pages site, **When** they look at project controls, **Then** New, Open, Save, and Save as are available (not disabled for lack of a local file service).
2. **Given** a configured workspace with one or more PDFs loaded, **When** the user saves, **Then** they receive one proprietary project file that contains the full content of each loaded PDF (main, marker, and/or booklet) and all project settings.
3. **Given** that saved project file, **When** the user opens it on the published site, **Then** the embedded PDFs load automatically and all settings restore (overlay offset, main rotation, marker rotation, cuts, printer compensation, booklet gap and content height, active tab, project name), with no request to re-select PDFs.
4. **Given** the original PDF files were moved, renamed, or deleted after save, **When** the user opens the project file, **Then** the workspace still restores from the PDFs stored inside the project file.
5. **Given** the app is run locally, **When** the user saves and opens a project, **Then** Open still restores PDFs and settings from that same self-contained project file in one action.
6. **Given** save or open fails (including a project file that is too large to read or write in the browser), **Then** a clear error is shown and the current workspace is left unchanged.
7. **Given** an older path-only project file that does not contain PDF content, **When** the user opens it, **Then** settings restore and the app asks the user to re-select any PDF that cannot be loaded from the file; the current workspace is not wiped if that open fails.

---

### User Story 5 - Keep Visual Aids Separate from Document Settings (Priority: P2)

Zoom and marker opacity are session visual aids. Document rotations are real overlay settings. Replacing a PDF, starting a new project, or generating a PDF must not mix these two kinds of state.

**Why this priority**: Users must not think zoom or a faded marker will print that way, and must not lose rotation when they only meant to zoom.

**Independent Test**: Set rotation, zoom, and opacity; replace a PDF or start New; confirm rotation resets with the documents while zoom/opacity return to defaults; Generate never uses zoom or opacity.

**Acceptance Scenarios**:

1. **Given** non-default zoom, opacity, and rotations, **When** the user replaces the main or marker PDF, **Then** both document rotations reset to 0°, zoom returns to the default fit, and marker opacity returns to the default.
2. **Given** non-default values, **When** the user starts a new project, **Then** rotations, zoom, and opacity all return to defaults.
3. **Given** the Booklet tab is active, **When** the user views booklet preview, **Then** these Markers overlay rotate/zoom/opacity controls are not required on that workspace.

---

### Edge Cases

- Only one PDF loaded: rotate/zoom/opacity for the overlay stay unavailable until both PDFs are loaded and the overlay preview is showing; rotation of a missing document is not applied. Save still stores whichever PDFs are loaded.
- Main rotation of 90° or 270°: preview and Generate use actual A4 size in the closer orientation (portrait if the rotated page is taller than wide, landscape if wider than tall). The center of the rotated main content is kept; overflow is cropped equally on opposite edges. Content is not scaled to fit. If any content is cropped, a warning is shown. The warning does not block Generate.
- Rotated main content smaller than A4 on an axis: that axis is not cropped; the content stays centered and empty margin may appear on the A4 page.
- Main rotation of 90° or 270° with no overflow: preview shows the A4 page and no crop warning is shown.
- Marker rotation of 90° or 270°: the marker page’s width and height swap; oversized-marker crop then uses the destination main page size (the A4 page when the main document was also turned 90° or 270°).
- Main rotation of 0° or 180°: final page size stays the original main page size (no A4 conversion from this feature).
- A stored or entered rotation that is not 0°, 90°, 180°, or 270° is rejected or snapped to the nearest 90° step; free-angle rotation is out of scope.
- Printer-compensation rotation remains a separate fine-angle setting on the final PDF and is not limited to 90° steps.
- Extreme zoom: zoom is clamped to a minimum and maximum so the preview stays usable; the default is fit-to-window.
- Marker opacity at 0%: the marker is invisible in the preview but still present; Generate still includes the marker at full opacity.
- Marker opacity at 100%: preview matches a fully opaque overlay (or the previous default preview opacity if that default is kept for new sessions).
- Cut drawing while zoomed: the locked rectangle matches the area the user dragged on the zoomed preview and maps to the correct place on the main page.
- Arrow-key nudge while zoomed: each press still moves the marker by 1 document point, not by 1 screen pixel.
- Replacing either PDF: rotations, alignment delta, and cut rectangles reset; zoom and opacity reset.
- Save with no PDFs loaded: the project file still stores settings; Open restores settings and an empty document set.
- Large embedded PDFs: save and open may take longer than a settings-only file; if the browser cannot complete the read or write, show a clear error and leave the workspace unchanged.
- Corrupt, truncated, or wrong project file: error shown; current workspace unchanged.
- Older path-only project file: settings restore; PDFs that are not inside the file must be re-selected or, on a local run with the file service, may still load from a stored path if that path still exists.
- Published site, page reload: the last project does not reopen from a disk path (the site cannot read that path). The user opens the project file again. After Open, the embedded PDFs are already inside that file.
- Local file service available: Open and Save still use the self-contained project file. Path-only save is no longer the current format.
- Booklet PDF: if loaded, its full content is stored in the same project file and restored on Open with the booklet settings.
- Document rotation is independent of printer-compensation rotation (odd/even, applied only to the final PDF after composition). Changing one does not change the other.
- “Market PDF” in the request means the **marker** overlay PDF.
- Preview zoom and marker opacity are **not** part of “everything” in the project file; they remain session-only visual aids.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The overlay preview MUST provide a control to rotate the **main** PDF and a separate control to rotate the **marker** PDF. Changing one MUST NOT change the other.
- **FR-002**: Each document rotation MUST be shown immediately on the overlay preview (page 1 composite). When the main document rotation is 90° or 270°, the preview MUST show the same cropped A4 page that Generate will use.
- **FR-003**: Document rotation MUST be applied in all later Markers operations that use those PDFs: overlay Generate (every paired page of that document), oversized-marker crop sizing after rotation, cut-rectangle mapping, and project save/open.
- **FR-004**: Document rotations MUST default to 0°. Replacing the corresponding PDF or starting a new project MUST reset that document’s rotation to 0°.
- **FR-005**: Each document rotation MUST be limited to **90° steps**: 0°, 90°, 180°, or 270° only. The controls MUST NOT offer free-angle or fractional-degree document rotation. Positive direction MUST be **counter-clockwise**, matching the product’s existing rotation sign. Rotation MUST pivot about the **center** of the page being rotated.
- **FR-023**: When the main document rotation is 90° or 270°, Generate MUST set each final page to **actual A4 size** in the closer orientation: **portrait 210×297 mm** if the rotated main page is taller than it is wide, or **landscape 297×210 mm** if it is wider than it is tall. The rotated main content MUST be **cropped** to that A4 page. The system MUST NOT scale the content to fit. Content outside the A4 page MUST be discarded.
- **FR-026**: The A4 crop MUST keep the **center** of the rotated main page and MUST crop overflow **equally on opposite edges**. If the rotated content is smaller than A4 on an axis, that axis MUST NOT be cropped; the content MUST stay centered on the A4 page.
- **FR-024**: When the main document rotation is 0° or 180°, Generate MUST keep the original main page size. A4 conversion in FR-023 MUST NOT apply in those cases.
- **FR-025**: When main rotation of 90° or 270° causes any content to be cropped to the A4 page, the system MUST show a visible warning. The warning MUST NOT block Generate. If nothing is cropped, the warning MUST NOT appear.
- **FR-006**: Overlay preview zoom MUST let the user zoom in and zoom out of the composite preview. Both layers MUST scale together.
- **FR-007**: Zoom MUST be visual and preview-only. Generate, cut geometry in document units, alignment offset, document rotations, and printer compensation MUST ignore the current zoom level. Arrow-key nudges MUST remain 1 document point per press regardless of zoom.
- **FR-008**: Zoom MUST NOT be stored in the project file and MUST return to the default fit when a project is opened, a PDF is replaced, or a new project is started.
- **FR-009**: When zoom makes the page larger than the preview window, the user MUST be able to pan or scroll to see the rest of the page.
- **FR-010**: The overlay preview MUST provide a control to change **marker** layer opacity. Main layer opacity MUST stay fully opaque.
- **FR-011**: Marker opacity MUST be visual and preview-only. Generate MUST draw the marker at full opacity. Opacity MUST NOT be stored in the project file and MUST return to the default when a project is opened, a PDF is replaced, or a new project is started.
- **FR-012**: Cut rectangle outlines MUST remain visible while marker opacity is reduced.
- **FR-013**: On the published GitHub Pages site, New, Open, Save, and Save as MUST be usable. They MUST NOT be blocked because the local file service is absent.
- **FR-014**: Save and Save as MUST write one proprietary project file that stores all project settings **and the full content of every currently loaded PDF** (main, marker, and booklet as applicable). Disk paths alone MUST NOT be the way documents are restored from a newly saved file.
- **FR-015**: Open MUST accept that project file and restore the embedded PDFs and all stored settings, including main rotation and marker rotation, with no PDF re-selection when the file contains those PDFs.
- **FR-016**: The current project file type MUST use a dedicated proprietary extension and a versioned format that can hold PDF content. Newly saved files MUST use this self-contained format on both the published site and local runs.
- **FR-017**: Opening an older path-only project file MUST restore settings. If a PDF is not embedded, the app MUST try a stored local path when the local file service can read it; otherwise it MUST ask the user to re-select that PDF by the saved name.
- **FR-018**: Project files MUST store main document rotation and marker document rotation. They MUST NOT store preview zoom or marker opacity.
- **FR-019**: A failed Open or Save MUST show a clear error and MUST leave the current workspace unchanged.
- **FR-020**: Printer-compensation rotation MUST remain a separate final-PDF setting and MUST NOT be shown as these overlay document rotations.
- **FR-021**: Rotate, zoom, and marker-opacity controls MUST apply to the Markers overlay preview. The Booklet workspace is out of scope for these three preview controls.
- **FR-022**: After Open of a self-contained project file, the user MUST be able to continue aligning and generating without the original PDF files still existing at their old disk locations.

### Key Entities

- **Main document rotation**: Quarter-turn applied to the main PDF for preview and all later Markers operations. Allowed values: 0°, 90°, 180°, 270°. Default 0°. Independent of marker rotation. At 90° or 270°, Generate uses a cropped A4 page in the closer orientation.
- **A4 destination page**: Portrait 210×297 mm or landscape 297×210 mm page used when the main document is rotated 90° or 270°. The rotated main content is centered on this page; overflow is cropped equally on opposite edges.
- **Marker document rotation**: Quarter-turn applied to the marker PDF for preview and all later Markers operations. Allowed values: 0°, 90°, 180°, 270°. Default 0°. Independent of main rotation.
- **Preview zoom**: Temporary scale of the overlay preview. Default is fit-to-window. Not part of Generate or the project file.
- **Marker preview opacity**: Temporary transparency of the marker layer in the overlay preview. Not part of Generate or the project file.
- **Project file**: Proprietary, versioned project document that stores settings **and the full bytes of each loaded PDF**. This replaces path-only save as the current format.
- **Embedded document**: Main, marker, or booklet PDF stored in full inside the project file, including the original file name.
- **Legacy path-only project file**: Older project file that stores PDF paths and settings but not PDF content.
- **Published site session**: Use of the app from GitHub Pages, where files are chosen and saved through the browser rather than a local file service.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: After both PDFs are loaded, a user can set a main rotation and a different marker rotation and see both changes on the overlay preview in under 2 seconds on a typical desktop session.
- **SC-002**: In 100% of validation runs, a non-zero main or marker rotation set in the preview appears as the same orientation on the generated overlay PDF.
- **SC-011**: In 100% of validation runs where the main document is rotated 90° or 270°, the overlay preview and every generated page measure A4 portrait or A4 landscape (the closer orientation), rotated main content is cropped rather than scaled, and the kept region is the center of the rotated page.
- **SC-012**: In 100% of validation runs where 90° or 270° main rotation crops content, a warning is visible before Generate; when nothing is cropped, that warning is absent.
- **SC-003**: In 100% of validation runs, changing zoom or marker opacity does not change the generated overlay PDF compared with the same alignment, rotation, cuts, and compensation at default zoom and default opacity.
- **SC-004**: A user can zoom in enough to inspect a small alignment detail and still pan to every edge of the page, then zoom back to the default fit, in under 30 seconds.
- **SC-005**: At least 9 of 10 first-time testers can lower marker opacity, align the overlay, and Generate a fully opaque result on the first attempt after reading the on-screen labels.
- **SC-006**: On the published GitHub Pages site, a user can Save a project and later Open that one project file, restoring PDFs and every stored setting with zero PDF re-selections, in under 3 minutes for a typical Markers project.
- **SC-007**: On the published site, Open and Save succeed in 100% of validation runs that use a valid self-contained project file; a corrupt project file fails without changing the current workspace.
- **SC-008**: After the original PDFs are moved or deleted, Open of the saved project file still restores those PDFs from the project file in 100% of validation runs.
- **SC-009**: After Open, main rotation and marker rotation match the saved values exactly (each is 0°, 90°, 180°, or 270°).
- **SC-010**: A newly saved project file contains the complete content of each PDF that was loaded at save time (byte-for-byte recoverable as a usable PDF).

## Assumptions

- “Market pdfs” in the request means the **marker** overlay PDF.
- Rotate, zoom, and opacity apply to the **Markers** overlay preview of page 1. Booklet preview controls are out of scope. Project Open/Save on GitHub Pages applies to the whole app, including booklet settings and the booklet PDF content.
- The same main rotation is applied to every page of the main PDF; the same marker rotation is applied to every page of the marker PDF.
- Document rotation is **quarter-turn only**: 0°, 90°, 180°, or 270°. Positive **counter-clockwise**, pivot at the **page center**.
- A 90° or 270° **main** rotation makes preview and Generate use actual A4 size in the closer orientation and crop overflow; content is not scaled to fit A4. A warning appears when content is cropped.
- A 90° or 270° **marker** rotation swaps the marker page width and height; existing oversized-marker crop then uses the destination main page size.
- A4 crop after a 90° or 270° main rotation keeps the **center** of the rotated page and crops overflow equally on opposite edges. This is separate from the existing oversized-**marker** crop, which still uses the top-left origin.
- Main rotation of 0° or 180° does not convert the page to A4.
- Fine-angle correction of a crooked scan is out of scope for these overlay document controls; printer-compensation rotation remains available for small final-PDF angles.
- Default preview zoom is **fit-to-window**, matching today’s preview sizing.
- Default marker preview opacity stays the current overlay default so existing sessions look the same until the user changes it.
- Zoom and opacity reset when the session’s documents or project change; they are not remembered across Save/Open.
- “Saves everything” means all project settings plus the full loaded PDFs. It does **not** include preview zoom or marker opacity.
- The proprietary project file may keep the existing `.cmsproj` extension with a new format version, or use a new dedicated extension; newly saved files must be self-contained either way. The exact extension string can be chosen at planning time if a new extension is preferred.
- Older path-only `.cmsproj` files remain openable for settings, with PDF fallback as in FR-017.
- On GitHub Pages, silent auto-reopen of the last project after a page reload is not required, because the site cannot read the previous disk path. The user opens the project file again.
- Save on GitHub Pages delivers a project file the user can keep (download or equivalent browser save). Save as always lets them keep a new copy.
- Local path-based PDF reload is no longer required for newly saved projects, because the PDFs travel inside the project file.
- Existing overlay rules stay in force: 1-point arrow nudges, full marker page in preview except where main 90°/270° A4 crop is shown, marker crop only at Generate, cuts as clear holes, Generate opens the result in a new tab, printer compensation is final-PDF only.
- No cloud sync, accounts, or encryption of project files.

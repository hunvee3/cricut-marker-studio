# Feature Specification: Interactive Overlay Preview for Marker Alignment

**Feature Branch**: `002-overlay-preview`

**Created**: 2026-10-06

**Status**: Draft

**Input**: User description: "overlay preview — this feature is intended to replace the current pdf visualizer and to better the alignment. - once the user loads a main pdf and a marker pdf, we take the first page of both and show a single preview with the overlay. - this preview is interactive, it will be used to calculate the position of the marker pdf to generate the final overlay pdf. - this preview must be fast. when the user is shown both the main and marker pdf first page overlayed on to each other, the user also can move the marker page in 4 directions using the arrow keys. this will generate a delta position that later will be applied to the final overlay. - once the user has corrected the alignment, he can press the generate button and the system will generate the full final pdf and present it using a pdf viewer."

## Clarifications

### Session 2026-10-06

- Q: After Generate finishes, should the final PDF replace the interactive overlay preview in the same preview area, or should both stay available somehow? → A: Keep the interactive overlay preview in place; open the final PDF in a **new browser tab** (PDF viewer)
- Q: Should the first-page interactive preview use the same oversized-marker cropping rules as the final Generate, or show the full marker page for alignment? → A: Preview always shows the **full** first marker page; crop (if any) happens only at Generate
- Q: How far should one arrow-key press move the marker for fine alignment? → A: About **1 point** (~1/72 inch) per press

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See First-Page Overlay Preview After Both Uploads (Priority: P1)

A user uploads a main PDF and a marker PDF. As soon as both are available, the right-hand preview area shows a single combined view of the **first page** of the main PDF with the **first page** of the marker PDF overlaid on top—replacing the previous simple PDF visualizer for this alignment stage. The preview appears quickly enough that the user can start aligning without waiting on a full-document merge.

**Why this priority**: Without a clear, fast first-page overlay, users cannot judge or correct alignment before generating the final document.

**Independent Test**: Upload both PDFs and confirm a single overlay preview of page 1 appears without pressing Generate.

**Acceptance Scenarios**:

1. **Given** only the main PDF is loaded, **When** the user views the preview area, **Then** the system does not show an interactive marker overlay (it may show the main first page or an empty/waiting state, but not a false combined overlay).
2. **Given** both main and marker PDFs are loaded, **When** the preview is ready, **Then** the user sees one preview that composites the first page of the main PDF and the **full** first page of the marker PDF (no Generate-time crop applied in the preview).
3. **Given** both PDFs are loaded, **When** the overlay preview appears, **Then** it is available without requiring the user to run Generate first.

---

### User Story 2 - Nudge Marker Alignment with Arrow Keys (Priority: P1)

While viewing the interactive overlay preview, the user moves the marker layer up, down, left, or right with the arrow keys. Each move updates a **delta position** (horizontal and vertical offset) that is reflected immediately in the preview so the user can fine-tune alignment before generating.

**Why this priority**: Interactive delta adjustment is the core value of replacing the static visualizer—alignment correction is the purpose of the feature.

**Independent Test**: With both PDFs loaded and preview focused, press arrow keys and confirm the marker layer moves and the stored delta changes accordingly.

**Acceptance Scenarios**:

1. **Given** the interactive overlay preview is active and focused, **When** the user presses ← / → / ↑ / ↓, **Then** the marker layer moves about **1 point** in that direction on the preview (and the cumulative delta updates by the same amount in document units).
2. **Given** the user has nudged the marker, **When** they continue pressing keys, **Then** the preview updates promptly with each step (feels responsive for alignment work).
3. **Given** the user has applied several nudges, **When** they inspect the current alignment offset, **Then** a single cumulative delta (X and Y) represents the net movement from the initial overlay position.
4. **Given** the preview is not the active focus (e.g. user is typing elsewhere), **When** arrow keys are pressed, **Then** those keys do not unintentionally move the marker (focus/activation rules prevent accidental nudges).

---

### User Story 3 - Generate Final PDF Using the Chosen Delta (Priority: P1)

After the user is satisfied with alignment in the preview, they press Generate. The system produces the full final overlay PDF applying the preview’s delta position to the marker placement, then opens that result in a PDF viewer in a **new browser tab**. The interactive overlay preview remains available in the app so the user can adjust and generate again.

**Why this priority**: The delta only delivers value when it drives the final document the user downloads/views.

**Independent Test**: Set a noticeable delta in the preview, Generate, and confirm a new browser tab opens with the final PDF showing marker content shifted consistently with that delta, while the app preview stays on the interactive overlay.

**Acceptance Scenarios**:

1. **Given** both PDFs are loaded and a non-zero delta is set in the preview, **When** the user presses Generate, **Then** the system creates the full final overlay PDF using that delta for marker positioning.
2. **Given** generation succeeds, **When** the result is ready, **Then** the final document opens in a PDF viewer in a new browser tab, and the in-app interactive overlay preview remains visible.
3. **Given** the delta is zero (no nudges), **When** the user presses Generate, **Then** the final PDF is still produced with default (unadjusted) marker placement and opened in a new browser tab.
4. **Given** generation is in progress, **When** the user waits, **Then** they receive clear busy/disabled feedback on Generate so they do not double-submit.

---

### User Story 4 - Replace Static Pre-Generate Visualizer (Priority: P2)

The interactive overlay preview becomes the primary in-app preview experience, replacing the previous static PDF visualizer for the alignment workflow. After Generate, the finished file is opened in a new browser tab; the in-app surface stays on the interactive overlay preview.

**Why this priority**: Clarifies product UX boundaries; depends on P1 stories working but defines the intended replacement of the old visualizer role.

**Independent Test**: Walk the flow load → align → generate → view final in a new tab and confirm the in-app surface remains the interactive overlay (not the old static visualizer).

**Acceptance Scenarios**:

1. **Given** both PDFs are loaded, **When** the user looks at the in-app preview area, **Then** they use the interactive overlay preview for alignment—not the old static full-PDF visualizer as the alignment tool.
2. **Given** a final PDF has been generated, **When** the user views the result, **Then** it opens in a new browser tab while the interactive overlay preview remains in the app.

---

### Edge Cases

- User replaces the main or marker PDF after nudging: delta resets to zero and the preview rebuilds from the new first pages.
- Marker or main PDF has only one page: preview still uses that first (only) page; Generate still produces the full document with the delta applied per existing page-pairing rules.
- Very large first pages: preview remains usable and responsive for arrow-key nudging (may show a scaled view of page 1, but delta is applied in real document units for Generate). Oversized marker pages appear in full in the preview even if Generate will later crop them.
- Preview vs Generate crop mismatch: alignment is performed on the full marker page; Generate may still crop oversized markers per existing rules, so overflow regions visible in the preview may not appear in the final PDF.
- User holds an arrow key: movement either repeats at a controlled rate or advances one step per key event without freezing the UI.
- User presses Generate before both PDFs are loaded: Generate remains unavailable or shows the existing error requiring both files.
- Focus leaves the preview: arrow keys stop adjusting the marker until the preview is focused/activated again.
- Delta would push marker entirely off the visible page: preview still applies the offset; user can nudge back in the opposite direction.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: When both a main PDF and a marker PDF are loaded, the system MUST show a single interactive overlay preview of the first page of each, composited together. The preview MUST show the **full** first marker page (not the Generate-time cropped region).
- **FR-013**: Oversized-marker cropping (if any) MUST apply only during Generate, not in the interactive overlay preview.
- **FR-002**: The interactive overlay preview MUST replace the previous static PDF visualizer for the pre-generate alignment stage.
- **FR-003**: The interactive overlay preview MUST load and update quickly enough for alignment work (see Success Criteria for responsiveness targets).
- **FR-004**: While the interactive preview is active/focused, arrow keys MUST move the marker layer in four directions (left, right, up, down). Each press MUST move the marker by **1 point** (~1/72 inch) in document space (visual up/down/left/right matching user expectation).
- **FR-005**: Marker movement MUST update a cumulative delta position (horizontal and vertical offset from the initial overlay placement), in the same document units as the 1-point step.
- **FR-006**: The preview MUST visually reflect the current delta immediately after each nudge.
- **FR-007**: When the user presses Generate, the system MUST apply the current delta to marker positioning in the full final overlay PDF.
- **FR-008**: After successful Generate, the system MUST open the final overlay PDF in a PDF viewer in a **new browser tab**. The in-app interactive overlay preview MUST remain available (not replaced by the final document).
- **FR-009**: Generate MUST remain available with the existing upload prerequisites (both files required); the interactive preview MUST NOT require Generate to appear.
- **FR-010**: Changing either uploaded file MUST reset the delta to zero and refresh the first-page overlay preview from the new files.
- **FR-011**: Arrow-key nudging MUST NOT activate when the interactive preview is not focused/active, so keys are not captured globally by accident.
- **FR-012**: The system MUST NOT require a separate “apply offset” step beyond Generate; the delta in the preview is what Generate uses.

### Key Entities

- **Main PDF**: Uploaded primary document; first page used in the interactive preview; all pages used in final Generate.
- **Marker PDF**: Uploaded overlay document; first page used in the interactive preview; pages used in final Generate with delta applied.
- **Interactive Overlay Preview**: Fast, first-page composite view used only for alignment before Generate.
- **Alignment Delta**: Cumulative X/Y offset from the default marker placement, produced by arrow-key nudges, consumed by Generate.
- **Final Overlay PDF**: Full merged document after Generate, with delta applied to marker positioning.
- **PDF Viewer (new tab)**: Browser-tab presentation of the finished Final Overlay PDF after Generate; separate from the in-app interactive alignment preview, which stays on screen.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: After both PDFs are loaded, the interactive first-page overlay preview is ready for interaction in under 2 seconds on a typical desktop session with ordinary office-sized PDFs.
- **SC-002**: Each arrow-key nudge updates the visible marker position in the preview in under 100 ms of perceived delay for ordinary first pages (user can “tap” keys and see immediate motion).
- **SC-003**: In 100% of validation runs, a non-zero delta set in the preview is reflected as a corresponding shift of marker content in the generated final PDF when reviewed in the PDF viewer.
- **SC-004**: Users can complete the path load both PDFs → nudge alignment → Generate → view final PDF in a new browser tab without using the old static visualizer as the alignment tool, and the in-app interactive preview remains available afterward.
- **SC-005**: At least 9 out of 10 first-time testers successfully move the marker with arrow keys and produce a final PDF that matches their preview alignment intent on the first attempt.
- **SC-006**: Replacing either uploaded PDF clears prior delta so a new session starts from a zero offset in 100% of tested replacement cases.

## Assumptions

- The interactive preview always uses **page 1** of each PDF only; multi-page alignment preview is out of scope.
- The same delta is applied consistently during Generate according to the product’s existing page-pairing rules (not a different offset per page).
- Arrow-key step size is **1 point** per press (confirmed). Holding Shift (or similar) for larger steps is optional polish, not required for v1.
- “Fast” refers to first-page preview and nudge updates, not necessarily the duration of full-document Generate.
- The post-generate PDF viewer opens in a **new browser tab** (confirmed); the in-app pane keeps the interactive overlay preview. The tab viewer does not need alignment interactivity.
- Focus/click on the preview area is required before arrow keys move the marker.
- Existing oversized-marker crop behavior (if present) remains in effect for **Generate only** (confirmed). The interactive preview always shows the full first marker page; crop is not applied in the preview.
- Alignment delta from the preview is still applied at Generate in addition to any Generate-only crop.
- No on-screen numeric delta readout is required for v1, as long as visual movement and final-PDF application are correct (a small readout is nice-to-have).
- Mouse/drag repositioning is out of scope for v1; arrow keys are the supported alignment control.

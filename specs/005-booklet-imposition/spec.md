# Feature Specification: Booklet Imposition Workspace

**Feature Branch**: `005-booklet-imposition`

**Created**: 2026-10-07

**Status**: Draft

**Input**: User description: "Booklet feature in the remaining Booklet tab: user must load a pdf (1 book/manual page per PDF page, no double pages); user specifies final content height in mm; user indicates in-between pages gap in mm (0 = pages touching, negative = overlap, positive = separate); live preview like Markers; Generate produces A4 landscape pages ordered for front-and-back booklet printing, shrinks content to the specified height, adds cutting crosses at corners, and extends border pixels to avoid white edges on slight print misalignment."

## Clarifications

### Session 2026-10-07

- Q: How far outward should the system extend the border pixels beyond the booklet content edges? → A: 5 mm
- Q: When printing the booklet PDF double-sided, should users flip the paper on the short edge or the long edge so the back of each sheet lines up correctly? → A: Flip on short edge
- Q: If the content height or gap makes two pages (plus bleed) too large to fit on an A4 landscape sheet, should Generate be blocked with an error, or should the system automatically shrink/clamp so it always fits? → A: Clamp with a visible warning, still allow Generate; bleed is not applied on gap-facing sides (avoids overlapping bleeds)
- Q: What should the live Booklet preview show by default? → A: One sheet preview (how a printed landscape sheet looks)

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Load a Single-Page-Per-Sheet Source PDF (Priority: P1)

A user opens the **Booklet** tab and uploads a PDF where each PDF page is one book/manual page (not two facing pages already on one sheet). The app accepts the file and makes it available for layout and preview.

**Why this priority**: Without a source document, no other booklet steps can run.

**Independent Test**: Upload a multi-page PDF → Booklet tab shows the file as loaded and preview/controls become usable.

**Acceptance Scenarios**:

1. **Given** no PDF is loaded, **When** the user views the Booklet tab, **Then** they are prompted to choose a PDF and Generate remains unavailable.
2. **Given** the user selects a valid PDF, **When** loading completes, **Then** the document is associated with the Booklet workspace and the page count is known for layout.
3. **Given** a PDF is already loaded, **When** the user replaces it with another PDF, **Then** the new file becomes the source and prior layout preview updates for the new pages.

---

### User Story 2 - Set Booklet Content Height and Inter-Page Gap (Priority: P1)

The user sets the **final content height** in millimeters (overall height of the booklet content when fitted on A4 landscape) and an **in-between pages gap** in millimeters: `0` means adjacent pages touch; negative values overlap them; positive values separate them.

**Why this priority**: Height and gap define how content is scaled and spaced for both preview and Generate.

**Independent Test**: Change height and gap → preview updates; Generate uses the same numeric settings.

**Acceptance Scenarios**:

1. **Given** a PDF is loaded, **When** the user enters a content height in mm, **Then** that height is stored and used for scaling booklet content.
2. **Given** a PDF is loaded, **When** the user sets gap to `0`, **Then** paired pages are laid out with no separation between their facing edges.
3. **Given** gap is positive, **When** the user views preview or generates, **Then** paired pages are separated by that gap distance.
4. **Given** gap is negative, **When** the user views preview or generates, **Then** paired pages overlap by the absolute gap amount.

---

### User Story 3 - Live Booklet Preview (Priority: P1)

The user sees a preview of **one representative A4 landscape sheet** (similar in role to the Markers overlay preview): changes to height and gap update that sheet view in real time so they can judge scale, spacing, crosses, and outer bleed before generating.

**Why this priority**: Booklet layout is hard to judge without immediate visual feedback.

**Independent Test**: Adjust height/gap → preview reflects new scale/spacing without requiring Generate.

**Acceptance Scenarios**:

1. **Given** a PDF is loaded and height/gap are set, **When** the preview is shown, **Then** the user sees **one A4 landscape sheet** with paired pages scaled to content height and spaced by the gap.
2. **Given** the sheet preview is visible, **When** the user changes height or gap, **Then** that sheet preview updates promptly to match the new values.
3. **Given** no PDF is loaded, **When** the user views the preview area, **Then** an empty/waiting state is shown (no false booklet layout).

---

### User Story 4 - Generate Duplex Booklet PDF on A4 Landscape (Priority: P1)

The user generates a PDF whose sheets are **A4 in landscape orientation**. Source pages are **reordered** so the result can be printed **front and back** as a booklet. Content is **shrunk to fit** the user-specified content height (booklet height). The system adds **cutting crosses** at the corners for trim guidance and **extends border pixels** at the booklet edges so slight print misalignment does not reveal white strips.

**Why this priority**: The deliverable document is the core value of the Booklet tab.

**Independent Test**: Load N pages → set height/gap → Generate → open result: A4 landscape sheets, booklet reading order when duplex-printed, height/gap honored, crosses present, edge fill present (no bare white fringe on slight shift).

**Acceptance Scenarios**:

1. **Given** a loaded PDF and valid height/gap, **When** the user generates, **Then** each output sheet is A4 landscape size.
2. **Given** enough source pages for a booklet, **When** the user prints the result duplex with **short-edge flip** and folds/stacks as a booklet, **Then** pages read in the correct sequential order.
3. **Given** a content height in mm, **When** Generate runs, **Then** placed page content is scaled so its height matches that content height on the sheet (within normal layout tolerance).
4. **Given** Generate completes, **When** the user inspects sheet corners of the content area, **Then** cutting crosses are visible at the corners for guidance.
5. **Given** Generate completes, **When** the user inspects content borders, **Then** outer edges show 5 mm bleed fill and gap-facing edges do not bleed into the gap.
6. **Given** Generate succeeds, **When** the file is ready, **Then** it opens for review in a new browser tab (consistent with Markers generate behavior).

---

### User Story 5 - Booklet Tab Isolation from Markers (Priority: P2)

Booklet controls, preview, and Generate live under the existing **Booklet** tab and do not replace or break the Markers workflow.

**Why this priority**: The app already has a Booklet tab placeholder; this feature fills it without regressing Markers.

**Independent Test**: Use Markers features, switch to Booklet and generate a booklet, switch back — Markers still works.

**Acceptance Scenarios**:

1. **Given** the user is on Markers, **When** they switch to Booklet, **Then** they see Booklet upload/height/gap/preview/Generate (not the Markers overlay tools as the primary flow).
2. **Given** Booklet settings are set, **When** the user returns to Markers, **Then** Markers state and Generate remain available as before.

---

### Edge Cases

- Source page count not a multiple of 4 (typical booklet sheet math): system pads with blank pages as needed so imposition remains valid.
- Very small content height: content may become hard to read but Generate still applies the requested height (within a practical minimum if the product defines one later).
- Very large content height that cannot fit on A4 landscape sheet height (including crosses/outer bleed): system **clamps** layout to fit and shows a **visible warning**; Generate remains allowed.
- Gap so large that two pages plus gap (and outer bleeds) exceed A4 landscape width: system **clamps** and shows a **visible warning**; Generate remains allowed.
- Single-page or two-page source: still produces a valid minimal booklet PDF (with padding if required).
- Replacing the source PDF resets or recomputes preview for the new page set; height/gap values may be retained for the session unless cleared.
- Non-PDF or corrupt file: user receives a clear failure message; Generate stays unavailable.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Booklet tab MUST allow the user to load exactly one source PDF for the booklet workflow.
- **FR-002**: The system MUST treat each source PDF page as one booklet content page (1:1; no assumption of pre-imposed double pages on a single PDF page).
- **FR-003**: The user MUST be able to set final **content height** in millimeters.
- **FR-004**: The user MUST be able to set **inter-page gap** in millimeters where `0` = touching, negative = overlap, positive = separation.
- **FR-005**: The Booklet tab MUST show a live preview of **one A4 landscape sheet** that updates when height or gap changes (without requiring Generate).
- **FR-006**: Generate MUST produce output pages that are **A4 landscape**.
- **FR-007**: Generate MUST impose/reorder source pages for **front-and-back booklet printing** so that, when printed duplex with **short-edge flip** and assembled as a booklet, page order is correct.
- **FR-008**: Generate MUST scale page content to the user-specified content height (booklet content height).
- **FR-009**: Generate MUST honor the configured inter-page gap when placing paired pages on a sheet.
- **FR-010**: Generate MUST draw **cutting crosses** at the corners of the booklet content area for trim guidance.
- **FR-011**: Generate MUST **extend edge pixels** outward by **5 mm** on the **outer** content edges (bleed-style) to reduce white edges under slight print misalignment. Bleed MUST **not** be applied on the **gap-facing** (inner) sides of paired pages, so neighboring bleeds do not overlap in the gap.
- **FR-016**: If height and/or gap would not fit on an A4 landscape sheet (accounting for outer bleed and crosses), the system MUST **clamp** values to a feasible layout, show a **visible warning**, and still allow Generate.
- **FR-012**: Generate MUST be disabled or blocked with a clear message until a source PDF is loaded and layout settings are usable.
- **FR-013**: On successful Generate, the result MUST open in a new browser tab for review.
- **FR-014**: Booklet workflow MUST be available from the existing Booklet tab without removing Markers functionality.
- **FR-015**: If source page count is not compatible with booklet sheet grouping, the system MUST pad with blank pages as needed for a valid imposition.

### Key Entities

- **Source Booklet PDF**: User-uploaded document; one content page per PDF page.
- **Content Height**: Millimeter height of booklet content after scaling onto the landscape sheet.
- **Inter-Page Gap**: Millimeter spacing between the two content pages placed on a sheet (signed: overlap / touch / separate).
- **Booklet Sheet**: One A4 landscape output page carrying two imposed content pages (plus crosses and edge extension).
- **Booklet Preview**: Interactive view of one A4 landscape sheet reflecting height, gap, and layout aids before Generate.
- **Final Booklet PDF**: Generated duplex-ready booklet document.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In 100% of Generate runs with a valid loaded PDF and height/gap, every output page measures A4 landscape dimensions (within normal PDF size tolerance).
- **SC-002**: For a test document of 8 content pages (after any required padding), duplex booklet assembly with **short-edge flip** yields correct sequential reading order in 100% of validation runs.
- **SC-003**: Changing content height updates the preview within 1 second of perceived delay for typical documents (tens of pages) on a modern desktop browser.
- **SC-004**: Changing gap updates preview spacing consistently with Generate output (same sign/magnitude behavior) in 100% of paired checks.
- **SC-005**: In 100% of inspected Generate outputs, cutting crosses are present at the four corners of the content trim area.
- **SC-006**: In 100% of inspected Generate outputs, **outer** content borders show extended edge fill reaching **5 mm** beyond the trim/content edge; **gap-facing** edges have no bleed band into the gap.
- **SC-008**: When the user enters height/gap that cannot fit, 100% of validation runs show a visible warning and still produce a Generate result that fits on A4 landscape.
- **SC-007**: At least 8 of 10 first-time testers can load a PDF, set height and gap, and produce a printable booklet PDF on the first successful attempt using on-screen controls only.

## Assumptions

- Imposition is **saddle-stitch style**: two content pages per A4 landscape sheet, ordered for duplex printing and folding into a booklet.
- Duplex printing uses **short-edge flip** for A4 landscape 2-up sheets; in-app print guidance MAY state this explicitly.
- Source PDFs are already single-page-per-sheet content (user responsibility); the app does not split pre-imposed spreads.
- Blank padding pages are added when page count is not a multiple of 4.
- Edge extension bleed distance is **5 mm** on outer edges only; **no bleed on gap-facing sides**.
- Oversized height/gap settings are **clamped** with a **visible warning**; Generate is not blocked.
- Cutting crosses sit at the corners of the trim/content rectangle defined by the scaled pages and gap.
- Preview shows **one sheet** (not a scrollable full-booklet gallery) and mirrors Generate’s height/gap/outer-bleed rules closely enough for layout decisions; it does not need to simulate duplex flip mechanics.
- Markers tab features remain unchanged; Booklet has its own upload and settings.
- Session defaults: sensible starting height/gap (e.g. gap `0`, height within A4 landscape limits) until the user changes them.
- Booklet Generate does not apply Markers cut regions or Markers printer-compensation controls unless explicitly combined in a future feature.

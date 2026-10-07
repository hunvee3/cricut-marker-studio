# Feature Specification: Final PDF Offset, Rotate, and Skew (Even/Odd Pages)

**Feature Branch**: `004-offset-rotate-skew`

**Created**: 2026-10-06

**Status**: Draft

**Input**: User description: "offset, rotate and skew: this tool is used to create pnp project printed on a home printer which can have miss alignment issues. New options: - for both pair and odds pages of the final pdf we can stablish: - offsetX in mm ( negative moves the page left, positive moves it right) - offsetY in mm ( negative moves the page up, positive moves it down) - rotation in angles ( center pivot is at the top center) - skew in mm (keep the top border in place, skew the bottom, negative is left, positive is right. this is not viewable in the preview as it affects the final generated pdf."

## Clarifications

### Session 2026-10-06

- Q: When offset, rotation, or skew moves the page content, should the final PDF page size stay the same (content may shift partly off the printable area), or should the page grow so all transformed content stays inside? → A: Keep page size fixed; transform content inside the existing page; any exceeding content is cut off
- Q: For a positive rotation value, should the page content rotate clockwise or counter-clockwise around the top-center pivot? → A: Positive degrees rotate content counter-clockwise
- Q: When offset, rotation, and skew are all non-zero on the same page group, in which order should they be applied to the composed page content? → A: Offset → rotation → skew
- Q: Should offset and skew allow fractional millimeters (for example 0.5), or only whole-millimeter values? → A: Allow fractional mm (and fractional degrees)

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Set Offset for Odd and Even Final Pages (Priority: P1)

A user preparing a print-and-play document knows their home printer shifts odd and even sides differently. They set horizontal and vertical offsets in millimeters separately for odd pages and for even pages. When they generate the final PDF, those pages’ content is shifted accordingly (negative X left, positive X right; negative Y up, positive Y down). The in-app overlay preview does not show these offsets.

**Why this priority**: Offset is the most common printer misalignment fix and delivers clear value alone.

**Independent Test**: Set non-zero offsetX/offsetY for odd and/or even pages → Generate → measure page content position in the final PDF; confirm preview still shows only overlay/alignment (no printer offsets).

**Acceptance Scenarios**:

1. **Given** all printer-compensation values are zero (default), **When** the user generates, **Then** final page placement matches current pre-feature behavior (no added shift).
2. **Given** the user sets odd-page offsetX to a positive millimeter value, **When** they generate a multi-page PDF, **Then** content on odd-numbered final pages is shifted right by that amount, and even pages are unaffected by the odd offset.
3. **Given** the user sets even-page offsetY to a negative millimeter value, **When** they generate, **Then** content on even-numbered final pages is shifted up by that amount.
4. **Given** non-zero offsets are configured, **When** the user views the overlay preview, **Then** the preview does not apply those printer offsets.

---

### User Story 2 - Rotate Odd and Even Final Pages from Top Center (Priority: P1)

The user sets a rotation (in degrees) separately for odd and even pages. Rotation pivots about the **top center** of the page. Generate applies rotation to the final PDF pages; the overlay preview does not show it.

**Why this priority**: Small angular misalignment is a frequent duplex/home-printer issue; rotation is core compensation alongside offset.

**Independent Test**: Set a small non-zero rotation for odd pages only → Generate → confirm odd pages are rotated about top center and even pages are not; preview unchanged.

**Acceptance Scenarios**:

1. **Given** rotation is zero for both page groups, **When** the user generates, **Then** pages are not rotated by this feature.
2. **Given** a non-zero odd-page rotation, **When** the user generates, **Then** odd final pages are rotated about the top-center pivot by that angle (positive = counter-clockwise), and even pages use the even-page rotation setting (default zero).
3. **Given** rotation is set, **When** the user uses the overlay preview, **Then** preview content is not rotated by the printer-compensation rotation.

---

### User Story 3 - Skew Odd and Even Final Pages (Top Fixed) (Priority: P1)

The user sets skew in millimeters separately for odd and even pages. Skew keeps the **top border fixed** and moves the bottom: negative skew shifts the bottom left; positive skew shifts the bottom right. Generate applies skew to the final PDF; preview does not show it.

**Why this priority**: Skew corrects parallelogram-style print distortion; specified as a peer control with offset and rotation.

**Independent Test**: Set positive skew for even pages → Generate → top edge of even-page content stays in place while the bottom shifts right; odd pages follow odd skew; preview unaffected.

**Acceptance Scenarios**:

1. **Given** skew is zero, **When** the user generates, **Then** no printer skew is applied.
2. **Given** negative odd-page skew in mm, **When** the user generates, **Then** on odd pages the top stays put and the bottom shifts left by the configured amount (within the page transform meaning of the feature).
3. **Given** skew is configured, **When** the user views the overlay preview, **Then** the preview does not show printer skew.

---

### User Story 4 - Configure Odd and Even Controls Independently (Priority: P2)

The configuration UI exposes the four controls (offsetX, offsetY, rotation, skew) for **odd pages** and again for **even pages**. Changing one group does not alter the other. Values persist for the session until the user changes them (defaults remain zero).

**Why this priority**: Separates duplex-side calibration; builds on the transform behaviors above.

**Independent Test**: Set distinct values on odd vs even → Generate → each page number class matches its own settings.

**Acceptance Scenarios**:

1. **Given** odd and even settings differ, **When** the user generates a document with at least two pages, **Then** page 1 (odd) uses odd settings and page 2 (even) uses even settings.
2. **Given** the user changes only even-page controls, **When** they generate, **Then** odd-page transforms remain as previously set (or default zero if never changed).

---

### Edge Cases

- Single-page final PDF: only odd-page settings apply; even-page settings have no effect until a second page exists.
- Extreme values (very large offset/rotation/skew): content may move partly or fully outside the original page bounds; **page size stays fixed** and **exceeding content is cut off** (clipped). Generate is not blocked (user responsibility), unless a practical UI range is later defined.
- Zero or empty/default inputs: treated as no transform for that control.
- Interaction with existing overlay features (marker crop, alignment delta, cut regions): printer compensation applies to the **final generated pages** after overlay composition; it does not replace marker alignment in the preview.
- Page numbering: page 1 is odd, page 2 is even, and so on (1-based position in the final PDF).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The configuration MUST provide printer-compensation controls for **odd** final pages and separately for **even** final pages.
- **FR-002**: For each page group (odd and even), the user MUST be able to set **offsetX** in millimeters where negative moves content left and positive moves content right.
- **FR-003**: For each page group, the user MUST be able to set **offsetY** in millimeters where negative moves content up and positive moves content down.
- **FR-004**: For each page group, the user MUST be able to set **rotation** in degrees about a pivot at the **top center** of the page. Positive values MUST rotate content **counter-clockwise**; negative values MUST rotate **clockwise**.
- **FR-005**: For each page group, the user MUST be able to set **skew** in millimeters such that the **top border stays in place** and the bottom shifts left (negative) or right (positive).
- **FR-006**: When generating the final PDF, the system MUST apply the odd-page settings to odd-numbered pages and the even-page settings to even-numbered pages.
- **FR-007**: The overlay preview MUST NOT display or simulate these printer-compensation transforms; they affect only the generated final PDF.
- **FR-008**: Default values for all eight numeric controls (four per page group) MUST be zero (no compensation).
- **FR-009**: Printer compensation MUST apply to the composed final page content (after existing overlay/crop/alignment/cut behavior), not as a substitute for the preview marker nudge.
- **FR-010**: The system MUST allow odd and even settings to differ without forcing them to stay linked.
- **FR-011**: Printer compensation MUST keep each final page’s size unchanged; content is transformed within that page, and any content that exceeds the page bounds MUST be cut off (not expand the page).
- **FR-012**: When more than one of offset, rotation, and skew is non-zero for a page group, the system MUST apply them in this order: **offset, then rotation (top-center pivot), then skew (top fixed)**.
- **FR-013**: Offset and skew MUST accept fractional millimeter values; rotation MUST accept fractional degree values (not limited to whole numbers).

### Key Entities

- **Odd Page Transform**: The set of offsetX, offsetY, rotation, and skew applied to odd-numbered final pages.
- **Even Page Transform**: The same four controls applied to even-numbered final pages.
- **Final Generated PDF**: The downloadable/openable result of Generate, whose pages receive these transforms.
- **Overlay Preview**: The in-app alignment/cut surface; out of scope for visualizing these transforms.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In 100% of Generate runs with only odd-page offsetX set to a known non-zero mm value, odd pages in the final PDF show a horizontal shift consistent with that value (within typical print-measurement tolerance of 0.5 mm), and even pages do not use the odd offsetX.
- **SC-006**: In 100% of Generate runs with large offsets that push content past the page edge, the final page dimensions match the pre-transform page size and content outside those bounds is absent (cut off), not preserved on a larger page.
- **SC-002**: In 100% of tested Generate runs with a non-zero even-page rotation, even pages are rotated about the top-center pivot and odd pages are not affected by the even rotation setting.
- **SC-003**: In 100% of tested Generate runs with non-zero skew, the top of the transformed content remains fixed while the bottom shifts in the configured direction/sign.
- **SC-004**: In 100% of validation runs, the overlay preview appearance is unchanged when printer-compensation values change (no live preview of offset/rotate/skew).
- **SC-005**: At least 8 of 10 first-time testers can set distinct odd/even offsets and produce a final PDF that reflects those settings on the first successful Generate after reading on-screen labels.

## Assumptions

- “Pair and odds” means **even** and **odd** pages of the final PDF (1-based: 1,3,5… odd; 2,4,6… even).
- Rotation unit is **degrees** (“angles” interpreted as degrees); positive = counter-clockwise about top center.
- Offset and skew use **millimeters** (including fractional values); rotation uses **fractional degrees**; conversion to the document’s internal units happens at generate time.
- Combined transforms use a fixed order: offset → rotation → skew; users typically use small corrections.
- Page media size never grows for compensation; overflow is clipped.
- These controls compensate for **home printer** duplex/registration error for PnP projects; they are not a general page designer.
- Existing features (upload, overlay preview, arrow-key marker alignment, crop, cut regions, Generate → new tab) remain; this feature adds final-page compensation only.
- No requirement to persist settings across browser sessions in v1 (session defaults to zero unless the product already persists similar settings).
- Individual per-page overrides beyond the odd/even split are out of scope.
- Visual preview of printer compensation is explicitly out of scope for this feature.

# Feature Specification: Duplex Mark Registration Calibration

**Feature Branch**: `007-duplex-mark-calibration`

**Created**: 2026-10-08

**Status**: Superseded by 009-manual-calibration-sheet (automatic scan analysis removed)

**Input**: User description: "Registration-mark detection and coordinate-calibration for duplex printer alignment (from prior analysis). User prints a calibration sheet (front/back), scans both sides, software detects known marks, converts pixel positions into a shared physical (millimeter) coordinate system—not raw pixel comparison—fits how each side was printed, and loads compensation so front and back overlap. Constraints from product discussion: flatbed scans (not handheld photos); printer top-left is reliably aligned (use sheet top-left as origin); front is the baseline; only the back (even pages) is compensated; results are an approximation because printers vary sheet-to-sheet. Integrates with the existing printer compensation section (odd/even controls used at Generate)."

## Clarifications

### Session 2026-10-08 (carried forward / refined)

- Q: How should measured deviation map to odd/even compensation? → A: Front is the baseline (odd offset/rotation set to 0); only even/back is compensated so marks overlap front
- Q: Capture method? → A: Flatbed (or equivalent) scans of each side—not handheld phone photos as the design baseline
- Q: Coordinate reference? → A: Shared physical millimeter coordinates from the sheet (top-left origin); do not compare raw scan pixel coordinates across sides
- Q: Extreme values? → A: Clamp to practical max, warn, allow apply of capped proposal
- Q: Flip style? → A: User selects long-edge or short-edge before print; analysis normalizes back orientation using that choice
- Q: Page size? → A: Match the project’s final page size
- Q: Side identity on upload? → A: Labeled Front and Back slots (authoritative)

### Session 2026-10-08 (clarify)

- Q: How many registration marks should the calibration sheet use in v1? → A: 9 marks in a 3×3 grid
- Q: When applying the back correction, should rotation use the sheet top-left as the pivot, or keep today’s top-center pivot? → A: Use top-left as the rotation pivot for calibration-driven even-page rotation
- Q: How bad can the mark fit be before analysis refuses to propose compensation? → A: Fail if RMS residual > 1.0 mm, or fewer than 7 of 9 marks detected
- Q: If the scans show meaningful scale or shear (not just offset and rotation), what should v1 do? → A: Offset + rotation only; fail closed when residuals stay above 1.0 mm RMS
- Q: What clamp limits should apply to proposed even-page offset and rotation before Apply? → A: ±10 mm offset, ±3° rotation

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Print a Marked Calibration Sheet (Priority: P1)

A user opens printer compensation and starts calibration. They choose long-edge or short-edge flip, then print a duplex calibration sheet at the project page size. The sheet carries a **3×3 grid of nine** high-contrast registration marks at known millimeter positions. Front and back share the same physical mark design; the product identifies marks by layout, not by reading printed text.

**Why this priority**: Without a known mark sheet, physical-coordinate calibration cannot start.

**Independent Test**: Start calibration → select flip → print/open PDF → confirm multi-mark duplex sheet at project size and next-step scan instructions.

**Acceptance Scenarios**:

1. **Given** the user is in printer compensation, **When** they start calibration, **Then** a guided flow is available without leaving that section.
2. **Given** flip style is not chosen, **When** they try to print, **Then** the flow requires long-edge or short-edge selection first.
3. **Given** flip and page size are known, **When** they print the calibration sheet, **Then** they receive a two-sided sheet with a **3×3 (nine-mark)** grid at documented positions in millimeters from the sheet top-left.
4. **Given** the sheet is printed, **When** the flow continues, **Then** the user is instructed to **scan** (flatbed) the front and back and upload the scans.

---

### User Story 2 - Upload Front and Back Scans (Priority: P1)

The user scans each side of the printed sheet and uploads the images into labeled Front and Back slots. The product accepts common image formats and treats slot labels as authoritative.

**Why this priority**: Scans are the measurement input; analysis cannot run without both sides.

**Independent Test**: Fill both slots with valid images / reject incomplete or unsupported files without requiring a successful analysis.

**Acceptance Scenarios**:

1. **Given** both Front and Back slots have valid images, **When** the user continues, **Then** analysis may proceed.
2. **Given** only one slot is filled, **When** the user tries to analyze, **Then** progress is blocked with a clear explanation.
3. **Given** an unsupported file type, **When** uploaded, **Then** that slot is rejected with a message and the other slot is preserved if already valid.
4. **Given** sides are swapped in the slots, **When** analysis runs, **Then** labels still define front/back (user responsibility).

---

### User Story 3 - Measure in Physical Coordinates and Propose Back Compensation (Priority: P1)

The system detects registration marks on each scan, places them in a **shared physical coordinate system** (millimeters, sheet top-left origin), and normalizes the back scan for the chosen flip so corresponding marks refer to the same physical corners. It does **not** compare raw pixel coordinates between the two images.

It estimates how the front and back were printed relative to the intended mark layout, treats **front as the baseline**, and computes a correction for the **back** so corresponding marks would overlap. That correction is expressed as updates to the existing **even-page** compensation controls (offset and rotation about the **sheet top-left**); **odd-page** offset/rotation are set to baseline (zero). Skew remains manual. The user sees proposed values, residual quality (how well the correction fits the marks), an approximation notice, and must confirm Apply. Cancel leaves compensation unchanged.

**Why this priority**: This is the core value—automatic duplex registration into Generate’s compensation.

**Independent Test**: Synthetic or controlled scans with a known back-only shift → analysis proposes even compensation ≈ inverse of that shift, odd ≈ 0, and Apply updates compensation used at Generate.

**Acceptance Scenarios**:

1. **Given** valid scans with detectable marks, **When** analysis runs, **Then** mark positions are interpreted in physical millimeters (shared sheet frame), not by directly differencing raw pixel grids of the two files.
2. **Given** analysis succeeds, **When** results are shown, **Then** odd/front offset and rotation are proposed as baseline (0) and even/back offset and rotation reflect the correction needed for mark overlap.
3. **Given** proposed values, **When** the user Applies, **Then** compensation controls update accordingly and Generate will use them; skew is unchanged.
4. **Given** proposed values, **When** the user Cancels, **Then** compensation is unchanged.
5. **Given** analysis succeeds, **When** results are shown, **Then** the user sees that calibration is an approximation and printers may vary between sheets, plus an indication of fit quality (e.g. residual error summary).
6. **Given** measured correction exceeds ±10 mm offset or ±3° rotation, **When** results are shown, **Then** values are clamped to those limits, the user is warned, and Apply of the capped proposal remains allowed.
7. **Given** fewer than 7 of 9 marks are found, or RMS residual after the offset+rotation model exceeds 1.0 mm, **When** analysis finishes, **Then** no compensation is proposed or applied and the user gets a clear retry message.

---

### User Story 4 - Re-run Calibration (Priority: P2)

The user can run calibration again later (new scans). Applying a new result replaces prior calibration-driven odd/even offset and rotation. Fields remain manually editable after Apply.

**Why this priority**: Supports printer/paper/flip changes without locking the UI.

**Independent Test**: Apply once → recalibrate with different scans → Apply again → controls reflect the latest apply; manual edits still work.

**Acceptance Scenarios**:

1. **Given** prior calibration was applied, **When** a new calibration is applied, **Then** odd/even offset and rotation update to the new proposal.
2. **Given** values were applied, **When** the user edits a compensation field, **Then** that edit is used at Generate.

---

### Edge Cases

- Wrong slot labeling: analysis trusts labels; user must swap and re-run.
- Cropped scans missing edge marks, low contrast, or deskew that clipped corners: fail closed with guidance to re-scan the full sheet with all marks visible.
- Scanner bed margins around the paper: physical frame must use the **sheet** top-left (and scale from known page/mark geometry), not the image canvas corner alone.
- Flip mismatch (user selected long-edge but tumbled short-edge): pairing will be wrong; analysis may fail on residuals or produce bad proposals—user must select the flip they actually used.
- Sheet-to-sheet feed variation: one calibration may not perfectly correct the next print; product frames this as approximation.
- Partial mark set: fewer than **7 of 9** detected marks → fail closed (no guesswork).
- Poor model fit: RMS residual after offset+rotation (top-left) exceeds **1.0 mm** → fail closed.
- Extreme proposals: clamp even offset to ±10 mm and rotation to ±3°, warn, allow capped apply.
- Abandon mid-flow: no compensation change until Apply.
- Skew: never auto-set by calibration in this feature.
- Even-page rotation from this model uses **top-left** pivot at Generate (not top-center).
- Scale or shear beyond what offset+rotation can absorb: fail closed when RMS residual > 1.0 mm (no silent partial correction).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Printer compensation MUST offer a calibration entry that starts a guided print → scan → analyze → apply flow.
- **FR-002**: The system MUST provide a printable duplex calibration sheet at the project’s final page size containing a **3×3 grid of nine registration marks**, each with a known intended position in millimeters from the sheet top-left.
- **FR-016**: Before print, the user MUST select long-edge or short-edge flip; print layout and analysis MUST use that choice to normalize back-side orientation and mark correspondence.
- **FR-003**: The user MUST upload Front and Back scans into labeled slots.
- **FR-004**: Both slots MUST be required before analysis; slot labels MUST define front (odd) vs back (even).
- **FR-005**: Analysis MUST detect marks on both scans and express their positions in a **shared physical coordinate system** (millimeters). It MUST NOT compute deviation by comparing raw pixel coordinates of the two images as if they shared a pixel grid.
- **FR-017**: Physical coordinates MUST use the **sheet top-left as origin** (consistent with printer top-left registration), with scale established from known page size and/or known distances between marks—not nominal scanner DPI alone when better references exist.
- **FR-018**: After flip normalization, corresponding marks on front and back MUST refer to the same physical sheet locations for comparison.
- **FR-019**: Analysis MUST estimate printing transforms for the sides from intended vs measured mark positions, treat **front as baseline**, and derive a **back-side correction** so corresponding marks would overlap (conceptually aligning back to front in the shared frame).
- **FR-006**: The proposed compensation MUST set **odd/front offset and rotation to 0** and set **even/back offset and rotation** from that back-side correction. Even-page **rotation MUST use the sheet top-left as pivot** (not top-center). Skew MUST remain unchanged.
- **FR-022**: v1 MUST model and apply only **offset and rotation** (top-left). It MUST NOT auto-apply scale or shear/skew from calibration. If distortion beyond offset+rotation leaves RMS residual above **1.0 mm**, analysis MUST fail closed per FR-020.
- **FR-021**: When Generate applies even-page printer-compensation rotation originating from this calibration model, it MUST rotate about the **top-left** of the page so applied degrees match the measured sheet frame.
- **FR-020**: Analysis MUST report fit quality using residual error across marks (at least RMS and/or max error). Analysis MUST fail closed (no proposal) if fewer than **7 of 9** marks are detected on either required side, or if RMS residual after the offset+rotation (top-left) model exceeds **1.0 mm**.
- **FR-007**: Apply MUST require explicit user confirmation.
- **FR-008**: Apply MUST write odd/even offset and rotation as proposed; skew unchanged.
- **FR-009**: Generate MUST consume applied compensation like manually entered values.
- **FR-010**: Cancel/dismiss without Apply MUST leave compensation unchanged.
- **FR-011**: Unreliable detection or fit MUST NOT apply partial or invented values.
- **FR-012**: UI MUST state results are an approximation and sheet-to-sheet variation may remain.
- **FR-013**: Users MUST be able to edit compensation after Apply.
- **FR-014**: Re-running calibration and Applying MUST replace prior calibration-driven offset/rotation.
- **FR-015**: Out-of-range proposals MUST be clamped to **±10 mm** for even offset X/Y and **±3°** for even rotation, with a warning; capped Apply remains allowed.

### Key Entities

- **Registration Mark**: A high-contrast target with a stable identity and intended (x, y) in millimeters from sheet top-left.
- **Calibration Sheet**: Duplex PDF/page pair at project size carrying the mark set; flip style affects back orientation for duplex.
- **Flip Style**: Long-edge or short-edge; used for print and for normalizing back scans.
- **Scan Upload Pair**: Front and Back images from flatbed scans in labeled slots.
- **Physical Mark Observation**: Detected mark center in shared sheet-millimeter coordinates after orientation normalization.
- **Side Print Transform**: Estimated mapping from intended mark positions to measured positions for one side.
- **Back Correction**: Transform (expressed for the product as even-page offset/rotation) that aligns back to the front baseline.
- **Fit Quality**: Residual error metrics after fitting/correction; unusable when RMS > 1.0 mm or detected marks < 7 of 9.
- **Printer Compensation Settings**: Existing odd/even offset, rotation, skew; calibration writes odd/even offset and rotation only.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A first-time user can finish in-app steps (excluding print/scan wait) in under 10 minutes.
- **SC-002**: On clear full-sheet scans of a correctly printed mark sheet, at least 90% of analysis runs detect at least 7 of 9 marks per side with RMS residual ≤ 1.0 mm and produce a proposal without a second attempt.
- **SC-003**: On a controlled set where back content is shifted/rotated by a known amount relative to front in sheet millimeters, proposed even compensation recovers that inverse within **0.5 mm** translation and **0.3°** rotation (before clamp) in at least 90% of trials.
- **SC-004**: After Apply on such a controlled set, a verification duplex print shows improved front/back mark overlap versus zero compensation in at least 80% of trials (qualitative “close enough” for print-and-play).
- **SC-005**: Cancel never changes compensation; Apply is explicit (unintended no-op rate under 5% for users who meant to apply).
- **SC-006**: When analysis succeeds, users can see residual/fit feedback before Apply in 100% of successful runs.

## Assumptions

- Extends the existing printer compensation section; calibration **loads** odd/even offset and rotation only. Scale/shear auto-correction is out of scope for v1; such distortion fails closed via the 1.0 mm RMS residual rule when offset+rotation cannot absorb it.
- Even-page rotation pivot for this calibration model is **top-left**, updating the earlier top-center convention from `004-offset-rotate-skew` for even-page compensation so measurement and Generate agree. Odd-page rotation remains unused by calibration (stays 0 unless the user edits manually); product should treat odd-page rotation pivot consistently as top-left as well when both are non-zero.
- Design baseline is **flatbed scanning**; phone photos are out of scope for reliability targets.
- Printer top-left registration is stable enough that sheet top-left is a meaningful origin for mark coordinates.
- Front artwork/side is the alignment baseline; only back/even is auto-corrected.
- Calibration is a **one-shot profile** for the session (reuse until the user recalibrates)—not per-sheet closed-loop correction of every print.
- Mark layout for v1 is exactly a **3×3 grid (nine marks)**.
- Sheet-to-sheet printer variation means perfect repeatability is not required.
- Analysis runs locally in the app; no external calibration service required.
- Prior exploratory work under `006-printer-calibration` is superseded by this specification for product behavior going forward.

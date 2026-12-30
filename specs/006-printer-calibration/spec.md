# Feature Specification: Printer Calibration

**Feature Branch**: `006-printer-calibration`

**Created**: 2026-10-08

**Status**: Superseded by 009-manual-calibration-sheet (automatic scan analysis removed)

**Input**: User description: "printer calibration — new option on compensation section: user can print a calibration page (front and back), then scan the calibration page sides and uploads them; the system compares and analyzes the position/rotation differences and loads the right configuration on the compensation, to ensure that for that deviation the printer will align front and back correctly. This is an approximation as the printer will vary its error but the idea is to get close."

## Clarifications

### Session 2026-10-08

- Q: When the analysis measures how the back differs from the front, how should those differences be turned into odd/even compensation values? → A: Front is the baseline (odd offset/rotation set to 0); only even/back is compensated from mark-to-mark back-vs-front delta (not vs page borders) so front/back marks overlap
- Q: *(Session update)* Confirm relative front-baseline model? → A: Yes — compare paired marks after flip remapping; ideal layout used only for mm scale from mark spacing
- Q: If measured deviation is larger than the practical compensation range, what should happen when the user tries to apply results? → A: Clamp to the max allowed range, warn that values were capped, and allow apply of the capped proposal
- Q: Which paper flip style should the calibration page assume for duplex (front then back)? → A: User selects long-edge or short-edge flip before printing the calibration page; analysis uses that choice
- Q: What paper size should the calibration page use? → A: Always match the project’s final page size
- Q: How should the app know which uploaded image is the front and which is the back? → A: User must place images into labeled Front and Back upload slots; analysis uses that labeling

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Print a Duplex Calibration Page (Priority: P1)

A user who wants to correct front/back misalignment opens the existing printer compensation section and starts printer calibration. Before printing, they choose whether they will duplex with a **long-edge** or **short-edge** flip. They then print a dedicated calibration page that has a front side and a back side with clear registration marks laid out for that flip style. After duplex printing (or printing front then flipping for the back using the chosen edge), the marks support measuring each side versus the ideal page.

**Why this priority**: Without a printable calibration artifact, the user cannot capture printer-specific deviation; this is the entry point of the whole flow.

**Independent Test**: Open compensation → start calibration → print calibration page → confirm a two-sided calibration sheet with identifiable marks is produced and the flow indicates what to do next (scan/upload).

**Acceptance Scenarios**:

1. **Given** the user is in the printer compensation section, **When** they choose the printer calibration option, **Then** they can start a guided calibration flow without leaving the compensation context.
2. **Given** the user is about to print the calibration page, **When** they have not yet chosen a flip style, **Then** they must select long-edge or short-edge flip before printing.
3. **Given** the user selected a flip style and requests a calibration page, **When** they print it, **Then** they receive a page at the project’s final page size with a distinct front and back whose mark layout matches that flip style for measuring each side versus the ideal page.
4. **Given** the calibration page has been printed, **When** the flow continues, **Then** the user is instructed to scan or photograph both sides and upload them next.

---

### User Story 2 - Upload Scanned Front and Back (Priority: P1)

After printing, the user scans or photographs the front and back of the calibration page and uploads both images into labeled **Front** and **Back** slots. The system accepts common image formats and always treats the Front-slot image as the front (odd) side and the Back-slot image as the back (even) side.

**Why this priority**: Uploads are required input for analysis; the feature cannot compute compensation without both sides.

**Independent Test**: Upload valid front and back images (or reject incomplete/invalid uploads) without needing the analysis step to succeed yet.

**Acceptance Scenarios**:

1. **Given** the user is at the upload step, **When** they place valid images in both the Front and Back slots, **Then** the system accepts the pair and proceeds toward analysis.
2. **Given** only one labeled slot is filled, **When** the user tries to continue to analysis, **Then** the system blocks progress and explains that both Front and Back are required.
3. **Given** an unreadable or unsupported file, **When** the user uploads it to a slot, **Then** the system rejects that file with a clear message and allows retry without clearing the other slot if it was already valid.
4. **Given** the user puts the physical back photo in the Front slot (and vice versa), **When** analysis runs, **Then** the system still uses the slot labels as front/back (user responsibility); no unordered auto-swap.

---

### User Story 3 - Analyze Deviation and Load Compensation (Priority: P1)

Once both sides are uploaded, the system treats **front marks as the baseline**, pairs back marks to the same physical corners (using the selected flip style), and estimates how far the back marks sit from the front marks—without using page borders as the target. It proposes **odd/front offset and rotation at 0** and **even/back** set to the inverse of that relative delta so Generate shifts the back to overlap the front. The product presents this as an approximation that gets close, not a perfect guarantee of every future print.

**Why this priority**: Auto-filling compensation is the core value of the feature—reducing manual trial-and-error for duplex alignment.

**Independent Test**: Provide a known pair of calibration images with measurable offset/rotation → run analysis → confirm proposed values appear in compensation and applying them updates the compensation controls used at generate time.

**Acceptance Scenarios**:

1. **Given** valid front and back calibration images, **When** the user runs analysis, **Then** the system reports estimated position and/or rotation for each side versus the ideal page and proposes absolute odd and even compensation values.
2. **Given** analysis has produced proposed values, **When** the user applies them, **Then** both odd and even offset/rotation compensation controls are overwritten with those absolute values for use when generating the final PDF.
3. **Given** proposed values are shown, **When** the user declines apply or cancels, **Then** existing compensation settings remain unchanged.
4. **Given** analysis completes, **When** results are shown, **Then** the user is informed that calibration is an approximation and printer behavior may still vary slightly between jobs.
5. **Given** measured deviation exceeds the practical compensation range, **When** results are shown, **Then** proposed values are clamped to the allowed maximums, the user is warned that capping occurred, and they may still apply the capped proposal.

---

### User Story 4 - Re-run or Refine Calibration (Priority: P2)

A user who already has compensation values (manual or from a prior calibration) can run calibration again. Applying a new result replaces the previous auto-loaded values for the controls that calibration sets, unless the user cancels. The user may still manually edit compensation afterward.

**Why this priority**: Re-calibration supports changing printers, paper, or duplex method without a separate “reset” product; secondary to the first successful pass.

**Independent Test**: Apply one calibration result, run a second calibration with different images, apply again → compensation reflects the latest applied result; manual edits remain possible after apply.

**Acceptance Scenarios**:

1. **Given** compensation already has non-zero values, **When** the user completes calibration and applies new results, **Then** the affected compensation controls update to the new proposed values.
2. **Given** calibration values were applied, **When** the user manually changes a compensation control afterward, **Then** that manual change takes effect for generate (calibration does not lock the fields).

---

### Edge Cases

- User puts sides in the wrong labeled slots: analysis uses the slot labels as-is; wrong labeling can produce incorrect compensation—user must correct the slots and re-run.
- Blurry, cropped, skewed-by-camera, or poorly lit photos: analysis fails or reports low confidence; user can re-upload without clearing the whole compensation section.
- Marks not found or only partially visible: analysis does not apply values; user sees a clear failure and guidance to re-scan the full page with marks visible.
- Single-sided print of a duplex calibration page: analysis should fail or warn that both printed sides are required.
- Extreme measured deviation beyond practical compensation ranges: system clamps proposed values to the allowed maximums, warns that capping occurred, and still allows the user to apply the capped proposal (no silent uncapped apply).
- User abandons the flow mid-way: partial uploads do not change compensation until the user explicitly applies results.
- Interaction with existing manual offset/rotation/skew: on apply, calibration overwrites odd and even offset/rotation with absolute per-side values; skew remains unchanged (manual only).
- Absolute per-side placement: both sides are measured against the ideal page; applying does not leave odd at zero while only correcting even.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The printer compensation section MUST offer a printer calibration option that starts a guided flow for measuring front/back print deviation.
- **FR-002**: The system MUST provide a printable duplex calibration page at the **project’s final page size**, with identifiable front and back registration marks suitable for measuring each side’s position and rotation versus the ideal page.
- **FR-016**: Before printing the calibration page, the user MUST select **long-edge** or **short-edge** flip; the printed mark layout and later analysis MUST use that selection.
- **FR-003**: The user MUST upload images into distinct labeled **Front** and **Back** slots representing the front and back of the printed calibration page.
- **FR-004**: The system MUST require both Front and Back slots to be filled before running analysis, and MUST treat slot labels as authoritative for which side is odd (front) versus even (back).
- **FR-005**: The system MUST detect registration marks on both uploads and estimate how the back marks deviate from the front marks for the same physical sheet corners (after flip remapping)—not by comparing marks to page borders.
- **FR-006**: After a successful analysis, the system MUST propose compensation with **odd/front as baseline** (offset/rotation 0) and **even/back** set to the inverse of the measured back-vs-front mark delta so front and back marks overlap.
- **FR-007**: The user MUST explicitly confirm apply before proposed calibration values overwrite existing compensation settings.
- **FR-008**: Applying calibration MUST set odd offset/rotation to the proposed baseline (0) and overwrite even offset/rotation with the proposed back values; skew MUST remain unchanged by calibration.
- **FR-009**: After apply, generate MUST use the updated compensation values the same way as if the user had entered them manually.
- **FR-010**: The system MUST allow the user to cancel or dismiss the calibration flow without changing compensation settings if apply was not confirmed.
- **FR-011**: When analysis cannot determine reliable marks or measurements, the system MUST fail gracefully with a user-understandable message and MUST NOT apply partial or guesswork values.
- **FR-012**: The calibration experience MUST communicate that results are an approximation intended to get close to correct front/back alignment, not a guarantee of perfect alignment on every subsequent print.
- **FR-013**: The user MUST remain able to manually edit any compensation control after calibration values are applied.
- **FR-014**: The user MUST be able to re-run calibration and apply a new result, replacing previously applied calibration-driven values for the affected controls.
- **FR-015**: When a measured offset or rotation exceeds the practical compensation range for that control, the system MUST clamp the proposed value to the allowed maximum, MUST warn the user that capping occurred, and MUST still allow apply of the capped proposal.

### Key Entities

- **Calibration Page**: A printable duplex sheet at the project’s final page size with front and back registration marks used to capture printer deviation; layout depends on the user-selected long-edge or short-edge flip.
- **Flip Style**: Long-edge or short-edge duplex flip chosen before print; shared by print layout and analysis.
- **Calibration Upload Pair**: Images placed in labeled Front and Back slots for a printed calibration page; slot labels define side identity for analysis.
- **Measured Deviation**: Per-side estimated position and rotation of front and back marks versus the ideal page placement (front maps to odd, back to even).
- **Proposed Compensation**: Absolute suggested offset and rotation values for both odd and even compensation controls derived from each side’s measured deviation.
- **Printer Compensation Settings**: The existing odd/even offset, rotation, and skew controls that generate uses; on apply, calibration overwrites the position/rotation subset for both sides.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A first-time user can complete print → upload both sides → analyze → apply compensation in under 10 minutes (excluding physical print and scan time waiting at the printer/scanner).
- **SC-002**: When given clear, well-lit uploads of a correctly printed calibration page, at least 90% of analysis attempts successfully produce proposed position and/or rotation values without requiring a second attempt for mark detection.
- **SC-003**: After applying calibration from a controlled test set with known duplex misalignment, subsequent duplex prints of a verification pattern show visibly improved front/back registration compared to uncompensated prints for the same printer setup (target: majority of residual error reduced—users report alignment is “close enough” for print-and-play use in at least 80% of such trials).
- **SC-004**: Fewer than 5% of users who complete apply accidentally leave compensation unchanged when they intended to apply (apply confirmation is clear; cancel does not silently apply).
- **SC-005**: Users who abandon mid-flow (no apply) have a 0% rate of unintended compensation changes attributable to calibration.

## Assumptions

- Printer calibration is an addition to the existing printer compensation section (odd/even offset, rotation, skew), not a separate product area.
- “Front and back” map to the same odd/even page-side model already used for duplex compensation.
- The calibration page size always matches the project’s final page size; users print it on the same printer and duplex method (auto duplex or manual flip) they will use for the real project, using the long-edge or short-edge flip they selected in the calibration flow.
- If the project has no established final page size yet, calibration cannot start until page size is known (same size the generate step would use).
- Users may capture sides with a flatbed scanner or a phone camera; the calibration page marks are designed to remain detectable under typical home-capture conditions.
- Calibration estimates absolute per-side offset and rotation (both odd and even) versus the ideal page; skew stays manual for the initial feature.
- Results are session-usable like other compensation settings (persist for the working session until changed); long-term multi-printer profiles are out of scope unless already supported elsewhere.
- Perfect repeatability is not required; the feature succeeds if it consistently gets alignment close enough for print-and-play projects.
- Analysis runs locally in the product experience the user already uses to configure compensation (no requirement for an external calibration service in the initial scope).

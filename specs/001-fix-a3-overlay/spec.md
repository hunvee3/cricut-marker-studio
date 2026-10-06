# Fix A3 Marker PDF Overlay Positioning Issue

**Purpose**: Correct the positioning issue when overlaying marker PDF pages that are larger than A4 (e.g., A3) onto the main A4 PDF.

**Created**: 2026-10-06

## User Scenarios & Testing

### Scenario 1: A3 Marker Page on A4 Main Document
A user has a marker PDF with A3-sized pages and wants to overlay them on an A4 main document. The system should:
- Detect that the marker page exceeds A4 dimensions
- Automatically resize the marker page to A4 proportionally
- Measure from the top-left corner of the A4 page as the origin point
- Overlay the resized marker page correctly positioned over the main PDF

### Scenario 2: Normal A4 Marker Page (No Change Required)
When both marker and main PDF pages are A4 sized:
- The system should detect no resize is needed
- Overlay directly without any transformation
- Maintain correct positioning from top-left corner

### Acceptance Criteria
- [ ] A3 marker pages overlay correctly on A4 main documents without displacement
- [ ] The resize operation maintains aspect ratio of the original content
- [ ] Positioning origin is consistently measured from the top-left corner
- [ ] Normal A4 pages continue to work without any changes or errors
- [ ] No distortion or quality loss when resizing occurs

## Functional Requirements

### FR-001: Page Size Detection
The system must detect the actual dimensions of each marker PDF page before attempting overlay operations.

**Acceptance Criteria**:
- Measure page width and height in points/mm from the PDF metadata
- Compare against A4 standard size (210mm x 297mm or 595.28 pt x 841.89 pt)
- Flag pages that exceed A4 dimensions

### FR-002: Crop Operation with Top-Left Origin
Before overlay, crop any page larger than A4 to fit within A4 dimensions by removing excess content from bottom-right.

**Acceptance Criteria**:
- Calculate crop ratio based on the larger dimension's scaling factor (ensuring both width and height fit within A4)
- Apply proportional crop maintaining aspect ratio
- Crop area removes excess from bottom-right only, keeping top-left as origin (0,0)
- Preserve all content within the cropped A4 boundaries
- Maintain original resolution and quality (no downsampling needed)

### FR-003: Overlay Positioning with Correct Origin
After resizing, overlay the marker page onto the main PDF.

**Acceptance Criteria**:
- Set the coordinate origin to (0, 0) at top-left of A4
- Apply the transformed/unscaled image to this origin point
- Ensure alignment matches visual expectations
- Maintain correct layer stacking order

### FR-004: Conditional Resize Logic
Only apply resize when necessary.

**Acceptance Criteria**:
- If marker page width ≤ A4 width AND height ≤ A4 height, skip resize
- If either dimension exceeds A4, perform resize operation
- Log which pages required resizing and which didn't

## Success Criteria

1. **Functional Correctness**: All A3 marker pages overlay correctly on A4 main documents without visual displacement or misalignment.

2. **User Experience**: Users can seamlessly overlay marker pages regardless of original size without manual intervention.

3. **Performance**: Resize operation completes within acceptable time (e.g., < 5 seconds for standard resolution PDFs).

4. **Compatibility**: The fix works with various PDF formats and does not break existing A4-to-A4 overlay functionality.

5. **Quality Preservation**: Resized pages maintain sufficient quality for annotation/marker purposes without noticeable degradation.

## Key Entities

### Entity: Page
- Properties: width, height, page_number, source_pdf
- Methods: detect_size(), needs_resize(), get_scaled_dimensions()

### Entity: OverlayOperation
- Properties: main_pdf_path, marker_pdf_path, origin_point
- Methods: resize_if_needed(), position_with_origin(), apply_overlay()

## Clarifications

### Session 2026-10-06

- Q: How should we handle quality preservation when resizing A3 pages to A4? → A: Crop operation from top-left to bottom-right, maintaining content as-is (User response)
- Q: What happens when both dimensions of the marker page exceed A4? → A: Crop ratio determined by the larger dimension's scaling factor (Option C)

## Assumptions

1. A4 dimensions are standardized (210mm x 297mm / 595.28 pt x 841.89 pt)
2. pdf-lib and pdfjs-dist are the PDF manipulation libraries being used
3. Crop operation removes excess from bottom-right only, keeping top-left as origin (0,0)
4. No downsampling or resizing - only cropping to maintain original resolution
5. Users expect top-left origin positioning for overlay operations
6. When both dimensions exceed A4, crop ratio is determined by the larger dimension's scaling factor

## Notes

- This fix addresses a regression where A3 marker pages were incorrectly positioned when overlaid on A4 documents
- The root cause was measuring from bottom-left instead of top-left corner
- Solution involves adding a crop step (not resize) before overlay for oversized pages
- Crop maintains aspect ratio by using the larger dimension's scaling factor as the limiting factor
# Data Model: Fix A3 Marker PDF Overlay Positioning Issue

**Feature**: Fix A3 Marker PDF Overlay Positioning Issue  
**Date**: 2026-10-06  
**Branch**: 001-fix-a3-overlay  
**Spec**: [spec.md](../001-fix-a3-overlay/spec.md)  
**Research**: [research.md](../001-fix-a3-overlay/research.md)

---

## Entities

### Page

**Description**: Represents a PDF page with its dimensions and crop status.

| Property | Type | Constraints | Description |
|----------|------|-------------|-------------|
| width | number (points) | > 0 | Page width in PDF points |
| height | number (points) | > 0 | Page height in PDF points |
| pageNumber | number | ≥ 1 | Zero-based page index in PDF |
| sourcePDF | string | non-empty | Path/reference to source PDF file |
| isOversized | boolean | - | true if page exceeds A4 dimensions |
| cropFactor | number (0 < x ≤ 1) | - | Scaling factor applied during crop (1.0 = no crop) |
| originX | number (points) | 0 | X coordinate of top-left corner after crop (always 0) |
| originY | number (points) | 0 | Y coordinate of top-left corner after crop (always 0) |

**Validation Rules**:
- `width` and `height` must be positive numbers
- `cropFactor` must be ≤ 1.0 for cropping operations
- If `isOversized = true`, then `cropFactor < 1.0`
- `originX` and `originY` are always (0, 0) after crop

**State Transitions**:
```
Created → Analyzed → NeedsCrop OR NoCrop → Cropped → ReadyForOverlay
```

### OverlayOperation

**Description**: Represents a complete overlay operation combining main PDF with marker page.

| Property | Type | Constraints | Description |
|----------|------|-------------|-------------|
| mainPDFPath | string | non-empty, valid file | Path to main A4 PDF document |
| markerPDFPath | string | non-empty, valid file | Path to marker PDF file |
| markerPageNumber | number | ≥ 1 | Page index in marker PDF being overlaid |
| originPoint | object | {x: 0, y: 0} | Origin point for overlay positioning |
| cropFactor | number (0 < x ≤ 1) | - | Factor used for oversized marker pages |
| status | enum | "pending" \| "cropped" \| "overlaid" | Current operation state |
| timestamp | date | - | When operation was performed |

**Validation Rules**:
- Both PDF paths must exist and be readable
- Marker page number must be valid index within marker PDF
- Origin point must be (0, 0) for top-left positioning

**State Transitions**:
```
Pending → Cropped (if oversized) → Overlaid
Pending → Overlaid (if not oversized) → Success OR Failed
```

---

## Relationships

### OverlayOperation → Page (Many-to-One)

An `OverlayOperation` references multiple `Page` entities:
- One page from `mainPDFPath` (typically A4 size)
- One page from `markerPDFPath` (may be cropped)

**Cardinality**: 1 OverlayOperation contains 2 Pages

---

## Data Flow

### Input Data

```typescript
interface InputData {
  mainPDF: {
    path: string;          // Path to main A4 PDF
    dimensions: {          // Expected A4 dimensions
      width: number;       // Typically 595.28 pt
      height: number;      // Typically 841.89 pt
    };
  };
  markerPDF: {
    path: string;         // Path to marker PDF (may contain A3+ pages)
    pageCount: number;    // Total pages in marker PDF
  };
}
```

### Processing Flow

```typescript
// Step 1: Detect oversized pages
for each page in markerPDF.pages:
  if page.width > A4.width OR page.height > A4.height:
    page.isOversized = true
    page.cropFactor = calculateCropRatio(page, A4)

// Step 2: Crop oversized pages
for each page where page.isOversized:
  page.croppedWidth = page.width * page.cropFactor
  page.croppedHeight = page.height * page.cropFactor
  page.originX = 0
  page.originY = 0

// Step 3: Perform overlay
overlayOperation = new OverlayOperation({
  mainPDFPath: input.mainPDF.path,
  markerPDFPath: input.markerPDF.path,
  originPoint: { x: 0, y: 0 },
  cropFactor: page.cropFactor
})

result = await overlayOperation.execute()
```

### Output Data

```typescript
interface OverlayResult {
  success: boolean;
  mainPdfPath: string;
  outputPdfPath: string;
  pagesProcessed: number[];           // Array of processed marker page numbers
  cropsApplied: number[];             // Crop factors applied (1.0 = no crop)
  errors?: Error[];                   // Any errors encountered
}
```

---

## Edge Cases

### Case 1: Exactly A4-Sized Page

**Input**: Marker page dimensions = A4 dimensions (595.28 pt × 841.89 pt)  
**Behavior**: `cropFactor = 1.0`, no cropping applied, direct overlay  
**Validation**: Passes all checks without modification

### Case 2: Slightly Oversized Page

**Input**: Marker page dimensions slightly exceed A4 (e.g., A3+ narrow margin)  
**Behavior**: Minimal crop factor (~0.96), small area removed from bottom-right  
**Quality Impact**: Negligible, maintains content integrity

### Case 3: Very Large Page (e.g., Custom larger than A3)

**Input**: Marker page significantly exceeds A4 dimensions  
**Behavior**: Larger crop factor applied (e.g., 0.75), substantial area removed  
**Quality Impact**: Content remains sharp within crop bounds; peripheral content lost

### Case 4: Corrupted PDF Metadata

**Input**: PDF file with missing or incorrect dimension metadata  
**Behavior**: Attempt graceful degradation - report error, skip page, or use fallback dimensions  
**Validation**: Fail gracefully without corrupting main document

---

## Validation Rules Summary

1. **Dimension Detection**: Page width and height must be valid positive numbers
2. **A4 Threshold Check**: A4 = 595.28 pt × 841.89 pt (or 210mm × 297mm)
3. **Crop Factor Calculation**: 
   - For oversized pages: `cropFactor = min(A4.width/page.width, A4.height/page.height)`
   - For normal pages: `cropFactor = 1.0`
4. **Origin Positioning**: Always (0, 0) after crop operation for top-left origin
5. **Quality Preservation**: No downsampling; only geometric cropping

---

## Assumptions

1. PDF libraries provide dimension metadata in points (standard PDF unit)
2. Page dimensions are rectangular (PDF pages are always rectangles)
3. Cropping is lossless within the retained area
4. Aspect ratio is maintained by using larger dimension as limiting factor
5. Main PDF is always A4 size (as per specification)

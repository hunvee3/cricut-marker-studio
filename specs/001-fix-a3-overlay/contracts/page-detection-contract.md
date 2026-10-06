# Page Detection Contract

**Feature**: Fix A3 Marker PDF Overlay Positioning Issue  
**Date**: 2026-10-06  
**Branch**: 001-fix-a3-overlay  

---

## Overview

This contract defines the interface for detecting PDF page dimensions and determining if cropping is needed.

---

## Input Contract

### Function Signature

```javascript
/**
 * Detects if a PDF page exceeds A4 dimensions
 * @param {Buffer} pdfBytes - The PDF file content as Buffer
 * @param {number} pageIndex - Zero-based index of the page to inspect
 * @returns {Promise<Object>} Page detection result
 */
function detectOversizedPage(pdfBytes, pageIndex): Promise<PageDetectionResult>
```

### Input Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| pdfBytes | Buffer | Yes | PDF file content as binary data (Buffer) |
| pageIndex | number | Yes | Zero-based page index to analyze |

### Input Validation Rules

1. `pdfBytes` must be a valid Buffer with length > 0
2. `pageIndex` must be a non-negative integer
3. Both parameters must not be null/undefined

---

## Output Contract

### Success Response

```typescript
interface PageDetectionResult {
  width: number;              // Page width in PDF points
  height: number;             // Page height in PDF points
  pageNumber: number;         // Zero-based page index
  isOversized: boolean;       // true if exceeds A4 dimensions
  cropFactor: number;         // Scaling factor (1.0 = no crop needed)
  originX: number;            // X coordinate after crop (always 0)
  originY: number;            // Y coordinate after crop (always 0)
}
```

### Field Descriptions

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| width | number | Page width in points | > 0, matches PDF metadata |
| height | number | Page height in points | > 0, matches PDF metadata |
| pageNumber | number | Zero-based page index | ≥ 0, same as input parameter |
| isOversized | boolean | Whether page exceeds A4 | true if width OR height > A4 dimensions |
| cropFactor | number | Scaling factor for crop | 0 < x ≤ 1.0 |
| originX | number | Origin X after crop | Always 0 (top-left origin) |
| originY | number | Origin Y after crop | Always 0 (top-left origin) |

### A4 Reference Dimensions

```typescript
const A4_WIDTH_POINTS = 595.28;   // Equivalent to 210mm
const A4_HEIGHT_POINTS = 841.89;  // Equivalent to 297mm
```

**Note**: These are the standard PDF point dimensions for A4 size.

---

## Calculation Logic

### Oversized Detection

A page is considered oversized if:

```javascript
if (width > A4_WIDTH_POINTS || height > A4_HEIGHT_POINTS) {
  isOversized = true;
} else {
  isOversized = false;
}
```

### Crop Factor Calculation

For oversized pages, crop factor uses the larger dimension's ratio as limiting factor:

```javascript
const widthRatio = A4_WIDTH_POINTS / width;
const heightRatio = A4_HEIGHT_POINTS / height;
cropFactor = Math.min(widthRatio, heightRatio);
```

**Rationale**: This ensures both width and height fit within A4 after cropping.

### Origin Positioning

After crop operation:

```javascript
originX = 0;
originY = 0;
```

This establishes the top-left corner as the origin point for overlay operations.

---

## Error Contract

### Error Cases

| Error Type | Condition | Response Format |
|------------|-----------|-----------------|
| `INVALID_PAGE_INDEX` | pageIndex out of range | `{ error: "INVALID_PAGE_INDEX", message: "...", pageIndex: <number>, pageCount: <number> }` |
| `CORRUPTED_PDF` | Invalid PDF structure | `{ error: "CORRUPTED_PDF", message: "...", bytesAnalyzed: <number> }` |
| `MISSING_DIMENSIONS` | Page dimensions not found in metadata | `{ error: "MISSING_DIMENSIONS", message: "...", pageIndex: <number> }` |

### Error Response Format

```typescript
interface DetectionError {
  error: string;              // Error type identifier
  message: string;            // Human-readable description
  [key: string]: any;         // Additional context (optional)
}
```

---

## Example Usage

### Input

```javascript
const pdfBytes = fs.readFileSync('marker-a3.pdf');
const pageIndex = 0;
```

### Expected Output (for A3 page)

```typescript
{
  width: 841.89,         // A3 width in points
  height: 1190.55,       // A3 height in points
  pageNumber: 0,
  isOversized: true,
  cropFactor: 0.71,      // ~595.28 / 841.89 (width ratio limiting)
  originX: 0,
  originY: 0
}
```

### Expected Output (for A4 page)

```typescript
{
  width: 595.28,         // Exact A4 width
  height: 841.89,        // Exact A4 height
  pageNumber: 0,
  isOversized: false,
  cropFactor: 1.0,       // No cropping needed
  originX: 0,
  originY: 0
}
```

---

## Performance Contract

| Metric | Target |
|--------|--------|
| Detection time (A3 page) | < 100ms |
| Detection time (A4 page) | < 100ms |
| Memory usage | < 5MB per operation |

---

## Compatibility Notes

- Compatible with pdf-lib library API
- Assumes standard PDF point coordinate system
- Works with all common PDF readers/writers
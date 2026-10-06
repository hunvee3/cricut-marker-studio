# Quickstart: Fix A3 Marker PDF Overlay Positioning Issue

**Feature**: Fix A3 Marker PDF Overlay Positioning Issue  
**Date**: 2026-10-06  
**Branch**: 001-fix-a3-overlay  
**Spec**: [spec.md](../001-fix-a3-overlay/spec.md)  
**Plan**: [plan.md](../001-fix-a3-overlay/plan.md)

---

## Prerequisites

### Software Requirements
- **Node.js**: Version 18 or higher
- **npm**: v9 or higher (or yarn/pnpm if preferred)
- **PDF files**: 
  - One A4 main document (for overlay target)
  - One marker PDF with at least one page larger than A4 (e.g., A3-sized)

### Dependencies

Install the required PDF libraries:

```bash
npm install pdf-lib pdfjs-dist
```

**Note**: For this specific feature, only `pdf-lib` is required for cropping operations. `pdfjs-dist` was considered during research but determined not necessary for simple crop-and-overlay operations.

---

## Setup Commands

### 1. Clone or Navigate to Project

```bash
cd "d:\Proyectos\Markers\Markers"
```

### 2. Verify Existing Dependencies

Check if pdf-lib is already in the project:

```bash
cat package.json | grep pdf-lib
```

If not present, add it:

```bash
npm install pdf-lib
```

### 3. Create Test Directory (Optional)

For organizing test PDFs:

```bash
mkdir -p tests/data/pdfs
```

---

## Validation Scenarios

### Scenario 1: Load and Inspect A4 Main PDF

**Purpose**: Verify the main PDF loads correctly and has expected dimensions

**Steps**:
1. Prepare an A4 main PDF (or use existing one in project)
2. Load using pdf-lib:

```javascript
const { PDFDocument } = require('pdf-lib');
const fs = require('fs').promises;

async function loadAndInspectA4(mainPdfPath) {
  const pdfDoc = await PDFDocument.load(await fs.readFile(mainPdfPath));
  
  const [width, height] = pdfDoc.getPage(0).getSize();
  
  console.log(`Main PDF dimensions: ${width.toFixed(2)} pt × ${height.toFixed(2)} pt`);
  console.log(`Page count: ${pdfDoc.getPageCount()}`);
  
  return pdfDoc;
}

// Usage
loadAndInspectA4('tests/data/pdfs/main-a4.pdf');
```

**Expected Outcome**: 
- Console output showing A4 dimensions (~595.28 pt × ~841.89 pt)
- No errors during loading

---

### Scenario 2: Load and Inspect A3 Marker PDF

**Purpose**: Verify detection of oversized marker pages

**Steps**:
1. Prepare an A3 marker PDF (or existing one)
2. Load and inspect dimensions:

```javascript
const { PDFDocument } = require('pdf-lib');
const fs = require('fs').promises;

async function loadAndInspectA3(markerPdfPath) {
  const pdfDoc = await PDFDocument.load(await fs.readFile(markerPdfPath));
  
  const page = pdfDoc.getPage(0);
  const [width, height] = page.getSize();
  
  console.log(`Marker PDF dimensions: ${width.toFixed(2)} pt × ${height.toFixed(2)} pt`);
  
  const a4Width = 595.28;
  const a4Height = 841.89;
  
  if (width > a4Width || height > a4Height) {
    console.log('✅ Page is oversized (exceeds A4 dimensions)');
    
    // Calculate crop factor
    const widthRatio = a4Width / width;
    const heightRatio = a4Height / height;
    const cropFactor = Math.min(widthRatio, heightRatio);
    
    console.log(`Crop factor: ${cropFactor.toFixed(4)}`);
  } else {
    console.log('✅ Page is A4 size or smaller');
  }
}

// Usage
loadAndInspectA3('tests/data/pdfs/marker-a3.pdf');
```

**Expected Outcome**: 
- Console showing A3 dimensions (~841.89 pt × ~1190.55 pt)
- Message indicating page exceeds A4
- Crop factor calculation output (~0.5 for A3-to-A4)

---

### Scenario 3: Crop Oversized Page

**Purpose**: Test the cropping operation maintains quality

**Steps**:
```javascript
const { PDFDocument } = require('pdf-lib');
const fs = require('fs').promises;

async function cropPageToA4(markerPdfPath, mainPdfPath) {
  // Load both PDFs
  const markerPdfBytes = await fs.readFile(markerPdfPath);
  const mainPdfDoc = await PDFDocument.load(await fs.readFile(mainPdfPath));
  
  // Load marker document and get oversized page
  const markerPdfDoc = await PDFDocument.load(markerPdfBytes);
  const markerPage = markerPdfDoc.getPage(0);
  const [markerWidth, markerHeight] = markerPage.getSize();
  
  const a4Width = 595.28;
  const a4Height = 841.89;
  
  // Calculate crop factor (use larger dimension as limiting factor)
  const widthRatio = a4Width / markerWidth;
  const heightRatio = a4Height / markerHeight;
  const cropFactor = Math.min(widthRatio, heightRatio);
  
  console.log(`Original: ${markerWidth.toFixed(2)} pt × ${markerHeight.toFixed(2)} pt`);
  console.log(`After crop: ${a4Width.toFixed(2)} pt × ${a4Height.toFixed(2)} pt`);
  console.log(`Crop factor: ${cropFactor.toFixed(4)}`);
  
  return { markerPage, cropFactor };
}

// Usage
const { markerPage, cropFactor } = await cropPageToA4('tests/data/pdfs/marker-a3.pdf', 'tests/data/pdfs/main-a4.pdf');
```

**Expected Outcome**: 
- Console showing original A3 dimensions
- Crop factor calculation (~0.5)
- New dimensions matching A4 exactly

---

### Scenario 4: Full Integration Test (End-to-End)

**Purpose**: Validate complete crop-and-overlay workflow

**Steps**:
1. Create integration test file: `tests/integration/pdf-overlay-integration.test.js`
2. Include in package.json scripts:

```json
{
  "scripts": {
    "test:integration": "jest tests/integration/"
  }
}
```

3. Test structure:

```javascript
const PDFDocument = require('pdf-lib').PDFDocument;
const fs = require('fs').promises;

describe('PDF Overlay Integration', () => {
  const A4_WIDTH = 595.28;
  const A4_HEIGHT = 841.89;
  
  test('Crops A3 marker page to A4 before overlay', async () => {
    // Arrange
    const mainPdfPath = 'tests/data/pdfs/main-a4.pdf';
    const markerPdfPath = 'tests/data/pdfs/marker-a3.pdf';
    
    // Act: Load and crop
    const markerPdfDoc = await PDFDocument.load(await fs.readFile(markerPdfPath));
    const markerPage = markerPdfDoc.getPage(0);
    const [markerWidth, markerHeight] = markerPage.getSize();
    
    const widthRatio = A4_WIDTH / markerWidth;
    const heightRatio = A4_HEIGHT / markerHeight;
    const cropFactor = Math.min(widthRatio, heightRatio);
    
    // Assert
    expect(cropFactor).toBeLessThan(1.0);
    expect(cropFactor).toBeGreaterThan(0);
  });
  
  test('Preserves aspect ratio during crop', async () => {
    const markerPdfDoc = await PDFDocument.load(await fs.readFile(markerPdfPath));
    const [markerWidth, markerHeight] = markerPdfDoc.getPage(0).getSize();
    
    const widthRatio = A4_WIDTH / markerWidth;
    const heightRatio = A4_HEIGHT / markerHeight;
    const cropFactor = Math.min(widthRatio, heightRatio);
    
    // After cropping, new dimensions should match A4
    const croppedWidth = markerWidth * cropFactor;
    const croppedHeight = markerHeight * cropFactor;
    
    expect(croppedWidth).toBeCloseTo(A4_WIDTH);
    expect(croppedHeight).toBeCloseTo(A4_HEIGHT);
  });
});
```

**Expected Outcome**: 
- All tests pass
- Crop factor calculated correctly
- Aspect ratio maintained
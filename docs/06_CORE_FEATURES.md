# Core Features Documentation

## 🎯 Feature Overview

This document provides a comprehensive catalog of all features implemented in the Cricut Markers application, along with their technical implementation details and status.

---

## ✅ Implemented Features

### 1. PDF Upload & Management

#### Main PDF Upload

**Description**: Users can upload a primary PDF document that will serve as the base layer for merging operations.

**User Interface**:
- File upload button with cloud icon (Material-UI styled)
- Input label for accessibility: "Upload PDF:"
- Hidden file input triggered by button click
- Grid layout for responsive design

**Technical Implementation**:
```typescript
// Component: MainSettings → UploadInput → UploadButton
const handlePDFChanged = (event: React.ChangeEvent<HTMLInputElement>) => {
  const files = event.target.files
  if (files && files.length > 0) {
    setPdf({ file: files[0], url: URL.createObjectURL(files[0]) })
  }
}
```

**State Management**:
- Atom: `mainPDFAtom`
- Type: `{ file: File, url: string }`
- Access: Read/write via `useMainPDFAtom()` hook

**Features**:
- ✅ Single file selection
- ✅ Object URL creation for browser access
- ✅ File object preserved in atom
- ⚠️ No validation of PDF format
- ⚠️ No file size limits enforced

---

#### Marker/Stamp PDF Upload

**Description**: Users can upload a secondary PDF containing markers, watermarks, or stamp overlays to be merged with the main document.

**User Interface**:
- Identical UI to Main PDF upload for consistency
- Input label: "Upload Markers PDF:"
- Cloud upload icon

**Technical Implementation**:
```typescript
// Component: MarkerSettings → UploadInput → UploadButton
const handlePDFChanged = (event: React.ChangeEvent<HTMLInputElement>) => {
  const files = event.target.files
  if (files && files.length > 0) {
    setPdf({ file: files[0], url: URL.createObjectURL(files[0]) })
  }
}
```

**State Management**:
- Atom: `markerPDFAtom`
- Type: `{ file: File, url: string }`
- Access: Read/write via `useMarkerPDFAtom()` hook

**Features**:
- ✅ Single file selection
- ✅ Object URL creation for browser access
- ✅ File object preserved in atom
- ⚠️ No validation of PDF format
- ⚠️ No file size limits enforced

---

### 2. PDF Preview & Display

#### Interactive Overlay Preview (alignment)

**Description**: In-app preview of **page 1** of the main PDF with the **full** first marker page overlaid. Used for alignment before Generate. Arrow keys nudge the marker by **1 PDF point** and update `offsetAtom`. Does **not** apply Generate-time crop.

**User Interface**:
- Focusable composite stage (`OverlayPreview`)
- Click to focus, then ← → ↑ ↓ to move marker
- Shows current delta in points
- Waiting state until both PDFs are uploaded

**Technical Implementation**:
```typescript
// Helpers: renderPdfPage.ts + OverlayPreview.tsx
// pdf.js renders page 1 once; marker position uses CSS + offsetAtom (no re-render per nudge)
```

**Features**:
- ✅ Fast first-page composite without running Generate
- ✅ Full marker page in preview (crop only at Generate)
- ✅ 1 pt arrow-key delta via `offsetAtom`
- ✅ Focus-gated keyboard handling
- ✅ Optional **Enable cut**: drag rectangles (red translucent guides); Generate punches clear holes in marker paint

#### Enable Cut Regions

**Description**: When **Enable cut** is on, users drag rectangles on the overlay preview. At Generate, marker content inside those rectangles is omitted via pdf-lib even-odd clipping so the main page shows through (clear holes, not white fills). Cuts are WYSIWYG with the current alignment delta. **Clear all** empties regions; replacing either PDF clears them. Toggle off keeps the stored regions but skips drawing/application.

**Technical Implementation**:
```typescript
// Atoms: enableCutAtom, cutRegionsAtom
// Helpers: cssRectToPdfCutRect.ts, pdfCutRectToCssBox.ts, generateMarkers.ts (clipEvenOdd)
```

#### Printer Compensation (odd/even)

**Description**: Final-PDF-only controls for home-printer duplex misalignment. Separate **odd** and **even** page groups each have offsetX/Y (mm), rotation (degrees, +CCW about top center), and skew (mm, top fixed). Applied after overlay composition; page size stays fixed and overflow is clipped. Not shown in the overlay preview. Distinct from marker `offsetAtom` nudge.

**Technical Implementation**:
```typescript
// Atom: printerTransformAtom
// Helpers: mmToPdfPoints.ts, pageTransformMatrix.ts, applyPrinterCompensation.ts
// generateMarkers.ts post-pass after crop/delta/cuts
```

#### Final PDF Viewer (new tab)

**Description**: After Generate, the merged PDF opens in a **new browser tab** (`window.open`). The in-app pane stays on `OverlayPreview`. Legacy `PDFPreview` iframe is unused for alignment.

---

### 3. Settings Organization

#### Accordion-based Interface

**Description**: Main Settings and Marker Settings are organized in collapsible accordion sections for clean UI organization.

**Technical Implementation**:
```typescript
// Component: Settings → Accordion components
<Accordion defaultExpanded>  // Main Settings (always visible)
<AccordionSummary expandIcon={<ArrowDropDownIcon />} aria-controls="panel1-content" id="panel1-header">
  <Typography variant="h5" component="span">Main Settings</Typography>
</AccordionSummary>
...
</Accordion>

<Accordion>  // Marker Settings (collapsible)
<AccordionSummary expandIcon={<ArrowDropDownIcon />} aria-controls="panel2-content" id="panel2-header">
  <Typography variant="h5" component="span">Marker Settings</Typography>
</AccordionSummary>
...
</Accordion>
```

**Features**:
- ✅ Main settings always visible (`defaultExpanded`)
- ✅ Marker settings collapsible for space efficiency
- ✅ Material-UI accordion styling
- ✅ Accessibility support (ARIA attributes)

---

### 4. PDF Generation & Merging

#### Generate Button

**Description**: Primary action button that initiates the PDF merging process when both documents are uploaded.

**User Interface**:
- Material-UI contained button with primary color
- Conditional rendering:
  - "Generate" (enabled) when not processing
  - "Generating..." (disabled) during merge operation
- Grid layout for centered positioning

**Technical Implementation**:
```typescript
// Component: Settings → Generate Button
const [loading, setLoading] = useState(false)

const handleGenerate = async () => {
  setLoading(true)
  const outputUrl = await generateMarkers(mainPdf, markerPdf)
  setOutputPDF(outputUrl)
  setLoading(false)
  alert('Generation complete!')
}

// Render logic
{loading ? (
  <Button variant="contained" color="primary" disabled sx={{ mt: 2 }}>
    Generating...
  </Button>
) : (
  <Button 
    variant="contained" 
    color="primary" 
    onClick={handleGenerate}
    sx={{ mt: 2 }}
  >
    Generate
  </Button>
)}
```

**Features**:
- ✅ Loading state management
- ✅ Disabled button during processing
- ✅ Success alert notification
- ⚠️ Alert used instead of proper toast/notification system

---

### 5. PDF Merging Algorithm

#### Client-side PDF Overlay

**Description**: Core business logic that merges marker PDF onto main document using pdf-lib. Before overlay, oversized marker pages are **cropped** (not scaled) to a region matching the destination main page size, anchored at the marker’s visual **top-left**. Draw position is then offset by the interactive preview **alignment delta** (`offsetAtom`). The result opens in a **new browser tab**.

**Technical Implementation**:
```typescript
// Helpers: computeTopLeftCropBox.ts, prepareMarkerPageForOverlay.ts, generateMarkers.ts
for (let i = 0; i < mainPages.length; i++) {
  const markerIndex = Math.min(i, markerPages.length - 1)
  const prepared = await prepareMarkerPageForOverlay(mainPdfDoc, markerPages[markerIndex], mainPages[i])
  mainPages[i].drawPage(prepared.embeddedPage, {
    x: prepared.x + delta.x, y: prepared.y + delta.y,
    width: prepared.width, height: prepared.height,
  })
}
// blob URL → outputPDFAtom + window.open(blobUrl, '_blank')
```

**Features**:
- ✅ Crops oversized marker pages to main page width/height from visual top-left (PDF bottom-left box math)
- ✅ Skips crop when marker already fits (same-size / smaller) — no scale-to-fit
- ✅ Applies alignment delta from interactive overlay preview
- ✅ Optional cut regions: even-odd clip around `drawPage` for clear holes when Enable cut is on
- ✅ Pairs marker page `i` with main page `i`; extra main pages reuse last marker page
- ✅ Preserves original main page dimensions
- ✅ Silent crop (no crop warning UI)
- ✅ Final PDF opens in a new browser tab after Generate

---

### 6. Content Bounding Box Detection

#### Visible Content Scanner

**Description**: Analyzes PDF pages to detect and locate visible content (non-white pixels) using pdf.js rendering engine.

**Technical Implementation**:
```typescript
// Helper: detectVisibleContentBoundingBoxes.ts
export async function detectVisibleContentBoundingBoxes(buffer: ArrayBuffer): Promise<(...)[]> {
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise
  const boxes = []

  for (let i = 1; i <= pdf.numPages; i++) {
    // Render page to canvas at 2x resolution
    const page = await pdf.getPage(i)
    const viewport = page.getViewport({ scale: 2 })
    const canvas = document.createElement("canvas")
    canvas.width = viewport.width
    canvas.height = viewport.height
    
    // Render
    const renderContext = { canvasContext: context, viewport } as RenderParameters
    await page.render(renderContext).promise
    
    // Scan pixel data for non-white pixels
    const imageData = context?.getImageData(0, 0, canvas.width, canvas.height)
    // ... scan every pixel, track bounding box
  }

  return boxes
}
```

**Features**:
- ✅ Scans each page individually
- ✅ Detects non-white content (text/images)
- ✅ Converts canvas coordinates to PDF points (72 DPI)
- ✅ Returns null for blank pages
- ⚠️ Computationally intensive (renders all pages)
- ⚠️ May be used but results not currently utilized

---

## 📊 Feature Status Summary

| Feature | Implementation | Production Ready | Notes |
|---------|---------------|------------------|-------|
| Main PDF Upload | ✅ Complete | ✅ Yes | No validation/size limits |
| Marker PDF Upload | ✅ Complete | ✅ Yes | No validation/size limits |
| Overlay Preview (interactive) | ✅ Complete | ✅ Yes | Page-1 composite + arrow delta |
| Enable cut regions | ✅ Complete | ✅ Yes | Red guides; clear holes at Generate |
| Printer compensation | ✅ Complete | ✅ Yes | Odd/even offset/rotate/skew on final PDF |
| Final PDF (new tab) | ✅ Complete | ✅ Yes | Opens after Generate |
| Accordion Settings | ✅ Complete | ✅ Yes | Good accessibility |
| Generate Button | ✅ Complete | ✅ Yes | Loading states work |
| PDF Merging | ✅ Complete | ✅ Yes | Crop-before-overlay for oversized markers; multi-page pairing |
| Content Detection | ⚠️ Defined only | ❌ Unused | Bounding boxes not utilized |
| Rotation Feature | ⚠️ Defined only | ❌ Not impl. | Atom exists but unused |
| Offset Positioning | ⚠️ Defined only | ❌ Not impl. | Atom exists but unused |

---

## 🔄 User Flow Diagram

```mermaid
flowchart TD
    A[Start] --> B{Has main PDF?}
    B -- No --> C[Upload Main PDF]
    B -- Yes --> D
    
    C --> D{Ready to proceed?}
    D -- No --> C
    
    D -- Yes --> E{Has marker PDF?}
    E -- No --> F[Upload Marker PDF]
    E -- Yes --> G
    
    F --> G{Ready to merge?}
    G -- No --> F
    
    G -- Yes --> H[Click Generate]
    
    H --> I{Both PDFs Loaded?}
    I -- No --> J[Error: Upload both PDFs first]
    J --> I
    I -- Yes --> K[Processing PDFs...]
    
    K --> L[Merge marker onto main]
    L --> M[Save merged PDF]
    M --> N[Update output atom]
    N --> O[Show success alert]
    O --> P[Display merged preview]
    P --> Q{Download needed?}
    Q -- Yes --> R[Download via browser]
    Q -- No --> S[Done - can close tab]
    
    K -.->|User cancels | H
```

---

## 📋 Feature Categories

### UI Components
1. **UploadButton** - Atomic file upload trigger
2. **UploadInput** - Molecule combining label + upload button
3. **OverlayPreview** - Interactive page-1 main+marker composite + arrow-key delta
4. **PDFPreview** - Legacy iframe (unused for alignment; final review is new tab)
5. **Accordion** - Settings section containers
6. **Button** - Generate action with loading states

### State Management
1. **mainPDFAtom** - Primary document storage
2. **markerPDFAtom** - Overlay/stamp storage
3. **outputPDFAtom** - Merged result blob URL
4. **offsetAtom** - Alignment delta in PDF points

### Helper Functions
1. **loadPdf** - Load and analyze PDF files
2. **detectVisibleContentBoundingBoxes** - Content detection algorithm
3. **computeTopLeftCropBox** - Top-left crop box math for oversized markers
4. **prepareMarkerPageForOverlay** - Embed full or cropped marker page for draw
5. **renderPdfPage** - pdf.js page→canvas for overlay preview
6. **resetAlignmentDelta** - Zero `{x,y}` when files change
7. **generateMarkers** - Crop + draw with delta; return blob URL for new-tab viewer

---

## 🎯 Feature Usage Examples

### Complete Upload & Merge Workflow

```typescript
// User workflow sequence:

// 1. Upload main PDF
<UploadInput
  buttonText={'Upload'}
  inputLabel={'Upload PDF:'}
  onChange={handleMainPDFChanged}
/>

const handleMainPDFChanged = (event) => {
  const file = event.target.files[0]
  if (file) {
    setMainPDF({ 
      file, 
      url: URL.createObjectURL(file) 
    })
  }
}

// 2. Upload marker PDF
<UploadInput
  buttonText={'Upload'}
  inputLabel={'Upload Markers PDF:'}
  onChange={handleMarkerPDFChanged}
/>

const handleMarkerPDFChanged = (event) => {
  const file = event.target.files[0]
  if (file) {
    setMarkerPDF({ 
      file, 
      url: URL.createObjectURL(file) 
    })
  }
}

// 3. Click Generate
<Button onClick={handleGenerate}>Generate</Button>

const handleGenerate = async () => {
  setLoading(true)
  const result = await generateMarkers(mainPdf, markerPdf)
  setOutputPDF(result)
  setLoading(false)
}

// 4. View result
<PDFPreview pdfUrl={outputPDFAtom || mainPDFAtom?.url} />
```

---

## 📊 Feature Metrics

### Implementation Statistics

| Category | Count | Components/Functions |
|----------|-------|----------------------|
| UI Components | 5 | UploadButton, UploadInput, PDFPreview, Accordion×2, Button×2 |
| State Atoms | 3 (active) / 5 (total) | mainPDFAtom, markerPDFAtom, outputPDFAtom (+ rotation, offset unused) |
| Helper Functions | 7 | loadPdf, detectVisibleContentBoundingBoxes, generateMarkers, computeTopLeftCropBox, prepareMarkerPageForOverlay, renderPdfPage, resetAlignmentDelta |

### Lines of Code by Feature

```mermaid
pie title Lines of Code per Feature Category
    "Upload Components" : 180
    "PDF Preview" : 15
    "Settings Container" : 65
    "PDF Generation" : 30
    "Content Detection" : 75
```

---

## 🚧 Future Features (Not Yet Implemented)

Based on existing atoms and architecture:

### Planned Enhancements

1. **Rotation Support**
   - Use `rotationAtom` to rotate marker PDF before merging
   - Add rotation input control in MarkerSettings
   - Apply rotation transformation during embedding

2. **Position Offset Control**
   - Use `offsetAtom` to offset marker position (x, y coordinates)
   - Add positioning input controls
   - Pass offset to `drawPage()` call

3. **Multi-page Marker Selection**
   - Allow selecting which marker page(s) to embed
   - Add page selector UI in MarkerSettings
   - Support embedding multiple pages from marker PDF

4. **Error Handling Improvements**
   - Replace alert() with toast notifications
   - Display specific error messages for PDF loading failures
   - Show progress indicator during large file processing

5. **File Validation**
   - Validate PDF file type before upload (accept only .pdf)
   - Enforce maximum file size (e.g., 10MB limit)
   - Show file size in upload UI

6. **Multi-page Main PDF Support**
   - Add page selector for main document
   - Allow merging onto specific pages only
   - Visual indication of merged page count

---

## 🧪 Feature Testing Checklist

### Upload Features
- [ ] Can upload main PDF successfully
- [ ] Can upload marker PDF successfully
- [ ] Object URLs created correctly
- [ ] File objects preserved in atoms
- [ ] UI shows upload confirmation

### Preview Features
- [ ] Empty state displays "No PDF uploaded"
- [ ] Merged PDF displays correctly in iframe
- [ ] Main PDF displays as fallback when no output
- [ ] Responsive width works across screen sizes

### Generation Features
- [ ] Generate button disabled during processing
- [ ] Loading text shows during merge
- [ ] Success alert appears after completion
- [ ] Output atom updated with new URL
- [ ] Preview updates to show merged result

### Error Handling
- [ ] Error thrown if only one PDF uploaded (current behavior)
- [ ] Error handling for PDF loading failures (needs improvement)
- [ ] Object URLs revoked on component unmount (not currently done)

---

*Last updated: October 2026*  
*Project: Cricut Markers v0.0.0*

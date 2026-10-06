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

#### Merged PDF Preview

**Description**: Displays the result of the PDF merging operation in an iframe with responsive width and fixed height.

**User Interface**:
- Iframe element for browser-native PDF rendering
- Responsive width (100% of container)
- Fixed height (600px)
- Accessibility title: "PDF Preview"

**Technical Implementation**:
```typescript
// Component: PDFPreview
const PDFPreview = ({ pdfUrl }: { pdfUrl?: string }) => {
  if (!pdfUrl) {
    return <div>No PDF uploaded</div>
  }

  return (
    <iframe src={pdfUrl} width="100%" height="600" title="PDF Preview" />
  )
}
```

**Data Source**: Reads from `outputPDFAtom` (merged result URL) or falls back to `mainPDFAtom.url` if output not yet generated.

**Features**:
- ✅ Browser-native PDF rendering
- ✅ Responsive width adaptation
- ✅ Empty state handling ("No PDF uploaded")
- ❌ No page navigation controls
- ❌ No zoom functionality
- ❌ Fixed height (may need scrolling for multi-page PDFs)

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

**Description**: Core business logic that merges marker PDF onto main document using pdf-lib and pdf.js libraries.

**Technical Implementation**:
```typescript
// Helper: generateMarkers.ts
const generateMarkers = async (mainPdf?: MainPDF, markerPdf?: MarkerPDF) => {
  if (mainPdf == null || markerPdf == null) {
    throw new Error('Please select both main PDF and marker PDF files.')
  }

  const [mainPdfDoc] = await loadPdf(mainPdf.file)
  const [markerPdfDoc] = await loadPdf(markerPdf.file)

  // Embed marker page into main document
  const embeddedPage = await mainPdfDoc.embedPdf(markerPdfDoc, [0])

  // Draw embedded page over each main PDF page
  const pages = mainPdfDoc.getPages()
  pages.forEach((page) => {
    page.drawPage(embeddedPage, {
      x: 0, y: 0, width: embeddedPage.width, height: embeddedPage.height,
    })
  })

  // Save and create URL for download
  const pdfBytes = await mainPdfDoc.save() as BlobPart
  const blob = new Blob([pdfBytes])
  return URL.createObjectURL(blob)
}
```

**Features**:
- ✅ Embeds marker page from first position `[0]`
- ✅ Overlays on all pages of main document
- ✅ Preserves original page dimensions
- ✅ Saves merged PDF as downloadable blob
- ⚠️ Assumes single marker page (hardcoded to index 0)
- ❌ No error handling for mismatched page counts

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
| PDF Preview (iframe) | ✅ Complete | ✅ Yes | Fixed height, no controls |
| Accordion Settings | ✅ Complete | ✅ Yes | Good accessibility |
| Generate Button | ✅ Complete | ✅ Yes | Loading states work |
| PDF Merging | ✅ Complete | ⚠️ Partial | Assumes single marker page |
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
3. **PDFPreview** - PDF display in iframe
4. **Accordion** - Settings section containers
5. **Button** - Generate action with loading states

### State Management
1. **mainPDFAtom** - Primary document storage
2. **markerPDFAtom** - Overlay/stamp storage
3. **outputPDFAtom** - Merged result storage

### Helper Functions
1. **loadPdf** - Load and analyze PDF files
2. **detectVisibleContentBoundingBoxes** - Content detection algorithm
3. **generateMarkers** - Core merging logic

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
| Helper Functions | 3 | loadPdf, detectVisibleContentBoundingBoxes, generateMarkers |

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

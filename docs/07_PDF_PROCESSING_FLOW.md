# PDF Processing Flow Documentation

## 🔄 Complete PDF Processing Pipeline

This document details the complete flow of how PDFs are processed, analyzed, merged, and output in the Cricut Markers application.

---

## 🎯 Processing Overview

The application follows a three-stage processing pipeline:

```mermaid
flowchart LR
    subgraph Stage 1 ["1. Upload & Load"]
        A[User uploads main PDF] --> J[mainPDFAtom]
        B[User uploads marker PDF] --> K[markerPDFAtom]
    end
    
    subgraph Stage 2 ["2. Processing"]
        J --> L[generateMarkers Helper]
        K --> L
        L --> M[detectVisibleContentBoundingBoxes]
        L --> N[loadPdf with pdf-lib]
        L --> O[embedPdf operation]
        L --> P[drawPage operations]
        L --> Q[save PDF]
    end
    
    subgraph Stage 3 ["3. Output"]
        Q --> R[createObjectURL]
        R --> S[outputPDFAtom]
        S --> T[PDFPreview iframe displays result]
    end
```

---

## 📥 Stage 1: Upload & Load

### User Actions
1. User uploads main PDF via MainSettings component
2. User uploads marker PDF via MarkerSettings component

### Technical Implementation

#### File Upload → Object URL Creation

```typescript
// In MainSettings.handlePDFChanged()
const handlePDFChanged = (event: React.ChangeEvent<HTMLInputElement>) => {
  const files = event.target.files
  if (files && files.length > 0) {
    setPdf({ 
      file: files[0],                    // Preserve original File object
      url: URL.createObjectURL(files[0]) // Create browser-accessible URL
    })
  }
}
```

**Key Points**:
- Original `File` object stored in atom (preserves metadata, size)
- Object URL created via `URL.createObjectURL()` for instant browser access
- No file reading/conversion at this stage - files stay as-is

### State Stored

| Atom | Data Structure | Contents |
|------|----------------|----------|
| mainPDFAtom | `{ file: File; url: string }` | Main PDF file + object URL |
| markerPDFAtom | `{ file: File; url: string }` | Marker PDF file + object URL |

---

## 🔬 Stage 2: Processing Detail

### Entry Point: generateMarkers()

```typescript
// src/helpers/generateMarkers.ts
import type { MainPDF } from '../store/atoms/mainPDFAtom'
import type { MarkerPDF } from '../store/atoms/markerPDFAtom'
import loadPdf from './loadPdf'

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
      x: 0,
      y: 0,
      width: embeddedPage.width,
      height: embeddedPage.height,
    })
  })

  const pdfBytes = await mainPdfDoc.save() as BlobPart
  const blob = new Blob([pdfBytes])
  return URL.createObjectURL(blob)
}
```

---

### Sub-Process: loadPdf()

**File**: `src/helpers/loadPdf.ts`

```typescript
const loadPdf = async (file: File): Promise<
  [
    PDFDocument,
    ({ minX; minY; maxX; maxY } | null)[]
  ]
> => {
  try {
    // Convert file to ArrayBuffer for both libraries
    const buffer = await file.arrayBuffer()
    const bufferForPdfjs = buffer.slice(0)   // Same reference
    const bufferForPdfLib = buffer.slice(0)  // Same reference

    // Detect visible content using PDF.js
    const contentBoxes = await detectVisibleContentBoundingBoxes(
      bufferForPdfjs
    )
    
    // Load for manipulation using pdf-lib
    const pdfDoc = await PDFDocument.load(bufferForPdfLib)
    
    return [pdfDoc, contentBoxes]
  } catch (error) {
    console.error('Error loading pdf')
    console.error(error)
    return Promise.reject(error)
  }
}
```

**Key Operations**:
1. **ArrayBuffer Conversion**: File → ArrayBuffer via `file.arrayBuffer()`
2. **Dual Buffer Usage**: Same ArrayBuffer used by both PDF.js (rendering) and pdf-lib (manipulation)
3. **Content Detection**: Calls bounding box detection algorithm
4. **Document Loading**: Loads into pdf-lib for merging operations

**Returns**: `[PDFDocument, contentBoxesArray]`

---

### Sub-Process: detectVisibleContentBoundingBoxes()

**File**: `src/helpers/detectVisibleContentBoundingBoxes.ts`

```typescript
import * as pdfjsLib from "pdfjs-dist"
import type { RenderParameters } from "pdfjs-dist/types/src/display/api"

// Detect visible pixels from rendering
export async function detectVisibleContentBoundingBoxes(buffer: ArrayBuffer) {
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise
  const boxes: any[] = []

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i)
    
    // Get viewport at 2x resolution for accurate pixel detection
    const viewport = page.getViewport({ scale: 2 })
    
    // Create canvas element
    const canvas = document.createElement("canvas")
    canvas.width = viewport.width
    canvas.height = viewport.height
    
    // Get 2D context
    const context = canvas.getContext("2d")

    // Render configuration
    const renderContext = {
      canvasContext: context,
      viewport: viewport,
    } as RenderParameters

    // Render page to canvas
    await page.render(renderContext).promise

    // Get image data from rendered canvas
    const imageData = context?.getImageData(0, 0, canvas.width, canvas.height)
    
    if (!imageData) {
      boxes.push(null) // Blank page or error
      continue
    }
    
    const { data, width, height } = imageData
    
    // Initialize bounding box tracking
    let minX = width, minY = height, maxX = 0, maxY = 0
    let hasContent = false

    // Scan every pixel in the canvas
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4 // RGBA index
        
        const r = data[idx]
        const g = data[idx + 1]
        const b = data[idx + 2]
        const a = data[idx + 3]

        // Check if pixel is non-white and has alpha
        const isNotWhite = (r + g + b < 750) && a > 0

        if (isNotWhite) {
          hasContent = true
          minX = Math.min(minX, x)
          maxX = Math.max(maxX, x)
          minY = Math.min(minY, y)
          maxY = Math.max(maxY, y)
        }
      }
    }

    if (!hasContent) {
      boxes.push(null) // Completely blank page
      continue
    }

    // Convert canvas coordinates back to PDF points
    // Canvas used scale: 2, so divide by 2
    // Also need to invert Y axis (canvas origin at top vs PDF bottom-left)
    const scale = 1 / 2
    
    boxes.push({
      minX: minX * scale,
      minY: (height - maxY) * scale, // Invert Y
      maxX: maxX * scale,
      maxY: (height - minY) * scale, // Invert Y
    })
  }

  return boxes
}
```

**Algorithm Breakdown**:

1. **PDF.js Initialization**
   - Load PDF document from ArrayBuffer using pdfjsLib
   - Access all pages via `pdf.numPages`

2. **Per-Page Processing**
   ```mermaid
   flowchart TD
       A[Get Page N] --> B[Get viewport at scale:2]
       B --> C[Create canvas element]
       C --> D[Set canvas dimensions]
       D --> E[Get 2D context]
       
       E --> F{Render page to canvas}
       F -- Success --> G[Get image data]
       F -- Fail --> H[Push null, continue]
       
       G --> I{Has non-white pixels?}
       I -- Yes --> J[Track bounding box]
       I -- No --> H
       
       J --> K[Convert to PDF points]
       K --> L[Push bounding box]
   
   ```

3. **Pixel Scanning**
   - Loop through every pixel in canvas (width × height)
   - Check RGBA values: non-white AND has alpha > 0
   - Update min/max X and Y coordinates for each page

4. **Coordinate Conversion**
   ```mermaid
   graph LR
       A[Canvas Coordinates] --> B{Scale factor}
       B --> C{Y Axis Inversion}
       
       subgraph Canvas Coordinate System
           O1[0,0 at top-left]
       end
       
       subgraph PDF Point System
           O2[0,0 at bottom-left<br/>72 DPI]
       end
   ```
   
   - X coordinates: multiply by scale (1/2)
   - Y coordinates: invert and apply scale `(height - y) * scale`

**Returns**: `Array<{ minX; minY; maxX; maxY } | null>`

**Output Format**:
```typescript
[
  { minX: 72.5, minY: 100.3, maxX: 450.2, maxY: 600.0 }, // Page 1 bounding box
  null,                                                   // Page 2 (blank)
  { minX: 50.0, minY: 0.0, maxX: 500.0, maxY: 300.0 }    // Page 3 bounding box
]
```

**Important Notes**:
- Bounding boxes in PDF points (72 DPI)
- Null indicates blank page with no detectable content
- Detection relies on rendering entire page to canvas (computationally expensive)
- Results currently calculated but not actively used in merge operation

---

## 🔄 Stage 2b: Alternative Processing Path (Not Currently Used)

The current implementation uses pdf-lib's `embedPdf()` and `drawPage()` directly without utilizing the bounding box detection results. However, here's how it could be used:

```typescript
// Potential future usage with bounding boxes
const pages = mainPdfDoc.getPages()
pages.forEach((page) => {
  const boundingBox = contentBoxes[i] // Get from loadPdf result
  
  if (boundingBox) {
    page.drawPage(embeddedPage, {
      x: boundingBox.minX,
      y: boundingBox.minY,
      width: embeddedPage.width,
      height: embeddedPage.height,
    })
  }
})
```

Currently uses hardcoded `{ x: 0, y: 0 }` positioning.

---

## 📦 Stage 3: Output Generation

### Save & Create Object URL

**File**: `src/helpers/generateMarkers.ts` (continued)

```typescript
const pdfBytes = await mainPdfDoc.save() as BlobPart
const blob = new Blob([pdfBytes])
return URL.createObjectURL(blob)
```

**Operations**:
1. **Save PDF**: Converts manipulated PDFDocument to BlobPart (binary data)
2. **Create Blob**: Wraps binary data in Blob for browser compatibility
3. **Create Object URL**: Generates browser-accessible URL from blob

**Returns**: `string` - Object URL for merged PDF

---

### State Update: outputPDFAtom

**Component**: Settings.handleGenerate()

```typescript
const handleGenerate = async () => {
  setLoading(true)
  const outputUrl = await generateMarkers(mainPdf, markerPdf)
  setOutputPDF(outputUrl)  // Write to atom
  setLoading(false)
  alert('Generation complete!')
}
```

**Atom Updated**:
- `outputPDFAtom` changes from `` (empty) → `{merged-pdf-object-url}`

---

### Display: PDFPreview Component

**Component**: App.tsx → PDFPreview

```typescript
function App() {
  const [pdf] = useMainPDFAtom()
  const [output] = useOutputPDFAtom()
  
  return (
    <Grid container spacing={2} justifyContent="center">
      <Grid size={6}>
        <Settings/>
      </Grid>
      <Grid size={6}>
        <PDFPreview pdfUrl={output || pdf?.url} />
      </Grid>
    </Grid>
  )
}
```

**Data Flow**:
- Primary: `output` from outputPDFAtom (if exists)
- Fallback: `pdf?.url` from mainPDFAtom (original main document)

---

## 📊 Processing Timeline

```mermaid
sequenceDiagram
    participant User as User
    participant MainSettings as Main Settings
    participant MarkerSettings as Marker Settings
    participant mainPDFAtom as mainPDFAtom
    participant markerPDFAtom as markerPDFAtom
    participant App as App Component
    participant PDFPreview as PDFPreview
    
    Note over User,mainPDFAtom: Step 1: Upload Main PDF
    User->>MainSettings: Select main.pdf
    MainSettings->>mainPDFAtom: Update atom
    MainSettings-->>User: Show upload success
    
    Note over User,markerPDFAtom: Step 2: Upload Marker PDF
    User->>MarkerSettings: Select marker.pdf
    MarkerSettings->>markerPDFAtom: Update atom
    MarkerSettings-->>User: Show upload success
    
    Note over App,outputPDFAtom: Step 3: Click Generate
    User->>App: Click Generate button
    
    Note over App,mainPDFAtom: Step 4: Read atoms (read-only)
    App->>mainPDFAtom: useMainPDFAtom()
    App->>markerPDFAtom: useMarkerPDFAtom()
    
    Note over generateMarkers: Step 5: Call generateMarkers()
    App->>generateMarkers: mainPdf + markerPdf
    
    Note over generateMarkers,loadPdf: Step 6: Load both PDFs
    generateMarkers->>loadPdf(mainPdf.file)
    loadPdf-->>generateMarkers: [PDFDocument, boxes[]]
    generateMarkers->>loadPdf(markerPdf.file)
    loadPdf-->>generateMarkers: [PDFDocument, boxes[]]
    
    Note over generateMarkers: Step 7: Embed marker page
    generateMarkers->>embedPdf: embedPdf(markerDoc, [0])
    embedPdf-->>generateMarkers: embeddedPage
    
    Note over generateMarkers: Step 8: Draw on each main page
    generateMarkers->>drawPage(page, options)
    
    Note over generateMarkers: Step 9: Save merged PDF
    generateMarkers->>save: save()
    save-->>generateMarkers: BlobPart
    
    Note over generateMarkers: Step 10: Create object URL
    generateMarkers->>createObjectURL(blob)
    createObjectURL-->>generateMarkers: outputUrl
    
    Note over App,outputPDFAtom: Step 11: Update output atom
    App->>outputPDFAtom: setOutputURL(outputUrl)
    
    Note over User,App: Step 12: Display result
    App->>PDFPreview: Pass updated url
    PDFPreview->>iframe: Render merged PDF
    PDFPreview-->>User: Show merged result
    
    Note over User,Settings: Step 13: Alert success
    App-->>User: Alert "Generation complete!"
```

---

## 🔄 Data Flow Diagram

```mermaid
flowchart TD
    subgraph UploadPhase ["📥 Upload Phase"]
        A1[User selects main.pdf] --> A2[handlePDFChanged]
        A2 --> A3[URL.createObjectURL]
        A3 --> A4<mainPDFAtom>
        
        B1[User selects marker.pdf] --> B2[handlePDFChanged]
        B2 --> B3[URL.createObjectURL]
        B3 --> B4<markerPDFAtom>
    end
    
    subgraph ProcessingPhase ["🔬 Processing Phase"]
        A4 --> C1[generateMarkers mainPdf.file]
        B4 --> C1
        
        C1 --> D1[loadPdf helper]
        D1 --> E1[detectVisibleContentBoundingBoxes]
        D1 --> F1[pdf-lib PDFDocument.load]
        
        F1 --> G1[embedPdf operation]
        G1 --> H1[drawPage loop]
        H1 --> I1[pdf-lib save]
        
        E1 -.->|bounding boxes unused| J1[current implementation uses x=0,y=0]
    end
    
    subgraph OutputPhase ["📤 Output Phase"]
        I1 --> K1[URL.createObjectURL blob]
        K1 --> L1<outputPDFAtom>
        
        L1 --> M1<PDFPreview iframe src>
        M1 --> N1[User views merged PDF]
    end
    
    style UploadPhase fill:#e3f2fd
    style ProcessingPhase fill:#fff3e0
    style OutputPhase fill:#e8f5e9
```

---

## 🔍 Key Technical Decisions

### 1. ArrayBuffer Sharing Between Libraries

```typescript
const buffer = await file.arrayBuffer()
const bufferForPdfjs = buffer.slice(0)   // Same reference
const bufferForPdfLib = buffer.slice(0)  // Same reference
```

**Why**: 
- PDF.js and pdf-lib both need raw binary data
- ArrayBuffer is immutable, so slices are safe references to same underlying data
- Avoids duplicate memory allocation

**Alternative** (less efficient):
```typescript
// Would double memory usage:
const bufferForPdfjs = await new Blob([buffer]).arrayBuffer()
const bufferForPdfLib = await new Blob([buffer]).arrayBuffer()
```

---

### 2. Hardcoded Positioning

Current implementation:
```typescript
page.drawPage(embeddedPage, { x: 0, y: 0, width: ..., height: ... })
```

**Limitation**: Always overlays from (0, 0) with full dimensions
- Marker page covers entire main document page
- No offset or rotation currently supported (atoms defined but unused)

---

### 3. Single Marker Page Embedding

```typescript
const embeddedPage = await mainPdfDoc.embedPdf(markerPdfDoc, [0])
```

**Assumption**: Always uses first marker page `[0]`
- If marker PDF has multiple pages, only first is used
- User must ensure marker PDF contains complete overlay content

---

## 📈 Performance Considerations

### Bounding Box Detection Cost

**Algorithm Complexity**: O(n × w × h) where:
- n = number of pages
- w = page width in pixels (at 2x scale)
- h = page height in pixels (at 2x scale)

**Example Calculation** for A4 at 96 DPI rendered at 2x scale:
```
Canvas size: 1654 x 2339 pixels
Pages × (width × height) operations
= n × 3,867,306 pixel checks
```

For a 10-page document: ~38 million pixel checks

**Optimization Opportunities**:
1. Use PDF.js's built-in text extraction instead of canvas rendering
2. Only render pages with expected content (skip known blank pages)
3. Implement multi-threading for page processing

---

### Memory Usage

| Operation | Estimated Memory | Notes |
|-----------|------------------|-------|
| ArrayBuffer per file | File size × 1 byte | Binary data storage |
| Canvas per page | width × height × 4 bytes (RGBA) | ~30MB for A4@2x |
| All pages rendered | canvas_size × num_pages | Memory accumulates if not freed |
| Final PDF blob | ≈ original file size + overhead | Compressed binary data |

**Cleanup Recommendation**:
```typescript
// Reuse same canvas across pages instead of creating new one
let canvas: HTMLCanvasElement
let context: CanvasRenderingContext2D

for (const page of pages) {
  // Initialize once
  if (!canvas) {
    const viewport = page.getViewport({ scale: 2 })
    canvas = document.createElement("canvas")
    canvas.width = viewport.width
    canvas.height = viewport.height
    context = canvas.getContext("2d")!
  }
  
  await page.render({...}).promise
  // ... process
}
```

---

*Last updated: October 2026*  
*Project: Cricut Markers v0.0.0*

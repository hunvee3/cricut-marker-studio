# Application Architecture

## 🏛️ Architectural Overview

This section documents the architectural decisions, design patterns, and structure of the Cricut Markers application.

---

## 🎯 Architectural Pattern: Atomic Design + Separation of Concerns

The application follows a clean architecture inspired by **Atomic Design** methodology, combined with modern React best practices:

### Component Organization

```mermaid
graph TD
    A[App] --> B[Settings Organism]
    
    B --> C[MainSettings Organism]
    B --> D[MarkerSettings Organism]
    
    C --> E[UploadInput Molecule]
    D --> E
    
    E --> F[UploadButton Atom]
    
    B --> G[Generate Button Atom]
```

### Architecture Layers

```mermaid
layerGraph
    layer Application Layer ["App.tsx<br/>main.tsx<br/>index.html"]
    layer Presentation Layer ["Components<br/>(atoms, molecules, organisms)"]
    layer State Layer ["Store<br/>(Jotai atoms)"]
    layer Logic Layer ["Helpers<br/>(PDF operations)"]
```

---

## 🗂️ Component Architecture

### Atomic Components (`atoms/`)
**Purpose**: Fundamental UI building blocks that cannot be divided further.

#### UploadButton Component
```typescript
// src/components/atoms/UploadButton.tsx
import { styled } from '@mui/material/styles'
import Button from '@mui/material/Button'
import CloudUploadIcon from '@mui/icons-material/CloudUpload'

const VisuallyHiddenInput = styled('input')({...})

export default function UploadButton({ text, onChange }: UploadButtonProps) {
  // Implementation...
}
```

**Characteristics**:
- Single responsibility (file upload trigger)
- Highly reusable
- Styled with MUI's `styled()` API
- Contains hidden file input for accessibility

**Props**:
| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `text` | string | ✅ | Button text label |
| `onChange` | function | ❌ | File change handler |

---

### Molecular Components (`molecules/`)
**Purpose**: Combinations of atoms that perform specific tasks.

#### UploadInput Component
```typescript
// src/components/molecules/UploadInput.tsx
import { Grid, InputLabel } from '@mui/material'
import UploadButton from '../atoms/UploadButton'

type UploadInputProps = {
  buttonText: string
  inputLabel: string
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void
}

const UploadInput = ({ buttonText, inputLabel, onChange }: UploadInputProps) => {
  return (
    <Grid container spacing={1} alignItems="center">
      <InputLabel>{inputLabel}</InputLabel>
      <UploadButton text={buttonText} onChange={onChange}/>
    </Grid>
  )
}
```

**Characteristics**:
- Combines label + button in responsive Grid layout
- Provides both semantic structure and visual alignment
- Passes props down to atomic components

**Props**:
| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `buttonText` | string | ✅ | Text shown on upload button |
| `inputLabel` | string | ✅ | Label text for accessibility |
| `onChange` | function | ❌ | Change event handler (optional) |

#### PDFPreview Component
```typescript
// src/components/molecules/PDFPreview.tsx
const PDFPreview = ({ pdfUrl }: { pdfUrl?: string }) => {
  if (!pdfUrl) {
    return <div>No PDF uploaded</div>
  }

  return (
    <iframe src={pdfUrl} width="100%" height="600" title="PDF Preview" />
  )
}
```

**Characteristics**:
- Renders PDF in iframe for native browser rendering
- Responsive width, fixed height
- Shows placeholder when no PDF loaded
- Uses object URL from Jotai atom

**Props**:
| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `pdfUrl` | string | ❌ | Object URL of PDF (optional) |

---

### Organism Components (`organisms/`)
**Purpose**: Complex components that coordinate multiple molecules and atoms.

#### MainSettings Component
```typescript
// src/components/organisms/MainSettings.tsx
import UploadInput from '../molecules/UploadInput'
import { useMainPDFAtom } from '../../store/atoms/mainPDFAtom'

const MainSettings = () => {
  const [, setPdf] = useMainPDFAtom()
  
  const handlePDFChanged = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (files && files.length > 0) {
      setPdf({ file: files[0], url: URL.createObjectURL(files[0]) })
    }
  }
  
  return (
    <>
      <UploadInput
        buttonText={'Upload'}
        inputLabel={'Upload PDF:'}
        onChange={handlePDFChanged}
      />
    </>
  )
}
```

**Characteristics**:
- Manages main PDF state via Jotai atom
- Uses callback pattern for state updates
- Provides upload interface for main document

---

#### MarkerSettings Component
```typescript
// src/components/organisms/MarkerSettings.tsx
import UploadInput from '../molecules/UploadInput'
import { useMarkerPDFAtom } from '../../store/atoms/markerPDFAtom'

const MarkerSettings = () => {
  const [, setPdf] = useMarkerPDFAtom()
  
  const handlePDFChanged = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (files && files.length > 0) {
      setPdf({ file: files[0], url: URL.createObjectURL(files[0]) })
    }
  }
  
  return (
    <UploadInput
      buttonText={'Upload'}
      inputLabel={'Upload Markers PDF:'}
      onChange={handlePDFChanged}
    />
  )
}
```

**Characteristics**:
- Manages marker PDF state via Jotai atom
- Similar structure to MainSettings
- Uploads the overlay/stamp PDF

---

#### Settings Component
```typescript
// src/components/organisms/Settings.tsx
import { useState } from 'react'
import { useMainPDFAtom, useMarkerPDFAtom } from '../../store/atoms/mainPDFAtom'
import generateMarkers from '../../helpers/generateMarkers'
import { useOutputPDFAtom } from '../../store/atoms/outputPDFAtom'

const Settings = () => {
  const [mainPdf] = useMainPDFAtom()
  const [markerPdf] = useMarkerPDFAtom()
  const [, setOutputPDF] = useOutputPDFAtom()
  const [loading, setLoading] = useState(false)
  
  const handleGenerate = async () => {
    setLoading(true)
    const outputUrl = await generateMarkers(mainPdf, markerPdf)
    setOutputPDF(outputUrl)
    setLoading(false)
    alert('Generation complete!')
  }
  
  // Returns accordion layout with settings sections...
}
```

**Characteristics**:
- Coordinates both upload forms
- Manages generation process state (loading)
- Calls helper function to merge PDFs
- Updates output atom when done
- Shows disabled button during generation

**State Management**:
- Reads from `mainPDFAtom` and `markerPDFAtom`
- Writes to `outputPDFAtom`
- Uses local `loading` state for UI feedback

---

## 🔄 Application Flow Architecture

### Main Component Flow

```mermaid
flowchart TD
    A[App.tsx] --> B[Grid Layout]
    
    B --> C[Settings Column<br/>60% width]
    B --> D[PDFPreview Column<br/>40% width]
    
    C --> E[Main Settings Accordion]
    C --> F[Marker Settings Accordion]
    C --> G[Generate Button]
    
    E --> H[UploadButton + handlePDFChanged]
    F --> I[UploadButton + handlePDFChanged]
    G --> J[generateMarkers<br/>Helper Function]
    
    D --> K[PDFPreview Component]
    K --> L[outputPDFAtom<br/>or mainPDFAtom]
```

---

## 🧠 State Management Architecture

### Store Structure

```mermaid
flowchart LR
    subgraph "Store Layer"
        A[mainPDFAtom]
        B[markerPDFAtom]
        C[outputPDFAtom]
        D[rotationAtom - unused]
        E[offsetAtom - unused]
    end
    
    subgraph "Usage Flow"
        F[MainSettings.reads mainPDFAtom]
        G[MarkerSettings.reads markerPDFAtom]
        H[Settings.write outputPDFAtom]
        I[PDFPreview.reads outputPDFAtom]
    end
```

### Atom Types

| Atom | Type | Read/Written By | Description |
|------|------|-----------------|-------------|
| mainPDFAtom | `{ file: File, url: string }` | MainSettings reads/writes | Main document data |
| markerPDFAtom | `{ file: File, url: string }` | MarkerSettings reads/writes | Overlay/stamp data |
| outputPDFAtom | `string` | Settings writes, PDFPreview reads | Merged result URL |
| rotationAtom | `number` | - | Defined but unused |
| offsetAtom | `{ x, y }` | - | Defined but unused |

### State Access Pattern

```typescript
// Read-only access
const [pdf] = useMainPDFAtom() // Destructure only value

// Read-write access
const [, setPdf] = useMainPDFAtom() // Ignore value, update only

// Both read and write
const [pdf, setPdf] = useMainPDFAtom()
```

---

## 📦 Business Logic Architecture

### Helper Function Organization

```mermaid
graph TD
    A[loadPdf] --> B[detectVisibleContentBoundingBoxes]
    A --> C[PDFDocument.load]
    
    D[generateMarkers] --> E[loadPdf main + marker]
    E --> F[embedPage]
    F --> G[drawPage loop]
    G --> H[save]
    H --> I[createObjectURL]
```

### Function Responsibilities

#### loadPdf() - PDF Loader & Analyzer
**Location**: `src/helpers/loadPdf.ts`

**Responsibilities**:
1. Convert File → ArrayBuffer
2. Detect visible content bounding boxes (PDF.js)
3. Load for PDF manipulation (pdf-lib)
4. Return both document and detection results

**Returns**: `[PDFDocument, contentBoxes[]]`

```typescript
const loadPdf = async (file: File): Promise<
  [
    PDFDocument,
    ({ minX; minY; maxX; maxY } | null)[]
  ]
> => {
  const buffer = await file.arrayBuffer()
  const pdfDoc = await PDFDocument.load(buffer)
  return [pdfDoc, contentBoxes]
}
```

---

#### detectVisibleContentBoundingBoxes() - Bounding Box Detector
**Location**: `src/helpers/detectVisibleContentBoundingBoxes.ts`

**Responsibilities**:
1. Open PDF with PDF.js
2. Render each page to canvas at 2x scale
3. Scan pixel data for non-white pixels
4. Calculate bounding box in PDF points (72 DPI)
5. Return array of bounding boxes or null for empty pages

**Algorithm**:
```typescript
// For each page:
1. Render to canvas (scale: 2)
2. Get image data
3. Scan every pixel:
   - Check if not white AND has alpha
   - Track min/max x/y coordinates
4. Convert canvas coords to PDF points
5. Return bounding box or null
```

**Returns**: `Array<{ minX; minY; maxX; maxY } | null>`

---

#### generateMarkers() - PDF Merger
**Location**: `src/helpers/generateMarkers.ts`

**Responsibilities**:
1. Validate both PDFs are uploaded
2. Load main PDF document
3. Load marker PDF document
4. Embed marker page into main PDF
5. Draw embedded page over each main page
6. Save merged PDF
7. Create object URL for preview/download

**Returns**: Object URL string (blob URL)

```typescript
const generateMarkers = async (mainPdf, markerPdf) => {
  const [mainPdfDoc] = await loadPdf(mainPdf.file)
  const [markerPdfDoc] = await loadPdf(markerPdf.file)
  
  const embeddedPage = await mainPdfDoc.embedPdf(markerPdfDoc, [0])
  
  const pages = mainPdfDoc.getPages()
  pages.forEach((page) => {
    page.drawPage(embeddedPage, { x: 0, y: 0, width: ..., height: ... })
  })
  
  const pdfBytes = await mainPdfDoc.save() as BlobPart
  return URL.createObjectURL(new Blob([pdfBytes]))
}
```

---

## 🔗 Data Flow Architecture

### Upload Flow

```mermaid
sequenceDiagram
    participant User
    participant MainSettings
    participant mainPDFAtom
    participant MarkerSettings
    participant markerPDFAtom
    
    User->>MainSettings: Click "Upload" button
    MainSettings->>User: Opens file dialog
    User->>MainSettings: Selects PDF file
    MainSettings->>mainPDFAtom: Updates with file + object URL
    MainSettings-->>User: Shows upload confirmation
    
    Note over User,markerPDFAtom: Same process for Marker Settings
```

---

### Generation Flow

```mermaid
sequenceDiagram
    participant User
    participant Settings
    participant mainPDFAtom
    participant markerPDFAtom
    participant generateMarkers
    participant outputPDFAtom
    participant PDFPreview
    
    User->>Settings: Click "Generate" button
    Settings->>mainPDFAtom: Read mainPdf
    Settings->>markerPDFAtom: Read markerPdf
    Settings->>generateMarkers: Call with both PDFs
    generateMarkers->>loadPdf: Load main PDF
    loadPdf-->>generateMarkers: Return main doc + boxes
    generateMarkers->>loadPdf: Load marker PDF
    loadPdf-->>generateMarkers: Return marker doc + boxes
    generateMarkers->>embedPage: Embed marker page
    embedPage-->>generateMarkers: Returns embedded page
    generateMarkers->>drawPage: Draw over each main page
    drawPage-->>generateMarkers: Updates each page
    generateMarkers->>savePDF: Save merged PDF
    savePDF-->>generateMarkers: Returns BlobPart
    generateMarkers->>createObjectURL: Create URL from blob
    generateMarkers-->>Settings: Returns output URL
    Settings->>outputPDFAtom: Update with new URL
    Settings-->>User: Updates UI
    PDFPreview->>PDFPreview: Displays merged PDF
```

---

## 📐 Component Hierarchy Diagram

```mermaid
mindmap
  root((App))
    Settings[Settings Organism]
      MainSettings[MainSettings<br/>Organism]
        UploadInput[UploadInput<br/>Molecule]
          UploadButton[UploadButton<br/>Atom]
          InputLabel[inputLabel]
      MarkerSettings[MarkerSettings<br/>Organism]
        UploadInput[UploadInput<br/>Molecule]
          UploadButton[UploadButton<br/>Atom]
          InputLabel[inputLabel]
      GenerateButton[Generate Button<br/>Atom]
    PDFPreview[PDFPreview<br/>Molecule]
      iframe[iframe element]
```

---

## 🔌 Architecture Patterns Used

### 1. Atomic State Management (Jotai)
- **Pattern**: Atoms represent isolated state values
- **Benefits**: No prop drilling, predictable updates
- **Implementation**: 
  ```typescript
  const atom = atom<T>(defaultValue)
  const [value] = useAtom(atom) // read-only
  const [, setValue] = useAtom(atom) // write-only
  ```

### 2. Compound Components (Molecules + Atoms)
- **Pattern**: Small components composed into larger ones
- **Benefits**: Reusability, separation of concerns
- **Implementation**: 
  - Atom: UploadButton
  - Molecule: UploadInput (atom + label)
  - Organism: MainSettings (molecule + atom hook)

### 3. Controlled Components
- **Pattern**: State managed via atoms instead of local state
- **Benefits**: Centralized state, better debugging
- **Implementation**: 
  ```typescript
  const [, setPdf] = useMainPDFAtom()
  // Instead of: const [pdf, setPdf] = useState(pdf)
  ```

### 4. Async/await with Loading States
- **Pattern**: Promise-based async operations with UI feedback
- **Benefits**: Non-blocking operations, user feedback
- **Implementation**: 
  ```typescript
  const [loading, setLoading] = useState(false)
  const handleGenerate = async () => {
    setLoading(true)
    const result = await generateMarkers(...)
    setLoading(false)
  }
  ```

---

## 🎯 Design Principles

### Single Responsibility Principle (SRP)
- Each component has one clear purpose
- `UploadButton`: Trigger file selection
- `UploadInput`: Combine label + upload button
- `MainSettings`: Handle main PDF state
- `loadPdf`: Load and analyze PDF
- `generateMarkers`: Merge PDFs

### DRY (Don't Repeat Yourself)
- Shared `UploadInput` component used in both settings
- Helper functions encapsulate PDF logic
- Common types defined at atom level

### Separation of Concerns
- UI: Components in `components/`
- State: Atoms in `store/atoms/`
- Logic: Helpers in `helpers/`
- Config: Separate TypeScript config files

---

## 📊 Technology Integration Points

```mermaid
graph LR
    subgraph "UI Layer"
        A[React Components] --> B[MUI Styled Components]
        B --> C[Jotai Hooks]
    end
    
    subgraph "State Layer"
        D[mainPDFAtom]
        E[markerPDFAtom]
        F[outputPDFAtom]
    end
    
    subgraph "Logic Layer"
        G[loadPdf Helper]
        H[generateMarkers Helper]
    end
    
    C --> D & E
    A --> B
    G & H --> F
```

---

## 🔒 Security Architecture Considerations

### Current State
- ✅ Client-side only processing (no server exposure)
- ⚠️ No file type validation (relies on user)
- ⚠️ No PDF size limits enforced
- ⚠️ Object URLs created for uploaded files

### Recommendations
1. Add MIME type validation before processing
2. Implement file size limits
3. Clear object URLs on component unmount
4. Consider sandbox iframe for PDF preview

---

## 📈 Scalability Considerations

### Current Architecture Strengths
- Easy to add new atoms (just create new file)
- Helper functions can be expanded independently
- Molecules reusable across multiple organisms

### Potential Growth Areas
1. **Multi-page support**: Extend `generateMarkers` with page selection UI
2. **Settings atoms**: Implement `rotationAtom`, `offsetAtom` when needed
3. **Advanced PDF operations**: Add watermarking, cropping helpers

---

*Last updated: October 2026*  
*Project: Cricut Markers v0.0.0*

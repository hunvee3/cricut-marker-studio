# Component Structure Reference

## 📑 Component Hierarchy Overview

This document provides a comprehensive reference of all components in the Cricut Markers application, organized by their role in the component architecture.

---

## 🗂️ Component Organization Pattern

The project uses the **Atomic Design** methodology for component organization:

```
components/
├── atoms/           # Fundamental UI building blocks
├── molecules/       # Compositions of atoms with specific behavior
└── organisms/       # Complex components that coordinate multiple parts
```

---

## 🔬 Atoms (Atomic Components)

### Definition
Atoms are the smallest reusable UI elements that cannot be broken down further. They represent individual, single-purpose components.

---

### UploadButton Component

**File**: `src/components/atoms/UploadButton.tsx`

```typescript
import { styled } from '@mui/material/styles'
import Button from '@mui/material/Button'
import CloudUploadIcon from '@mui/icons-material/CloudUpload'

const VisuallyHiddenInput = styled('input')({
  clip: 'rect(0 0 0 0)',
  clipPath: 'inset(50%)',
  height: 1,
  overflow: 'hidden',
  position: 'absolute',
  bottom: 0,
  left: 0,
  whiteSpace: 'nowrap',
  width: 1,
})

type UploadButtonProps = {
  text: string
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void
}

export default function UploadButton({ text, onChange }: UploadButtonProps) {
  return (
    <Button
      component="label"
      role={undefined}
      variant="contained"
      tabIndex={-1}
      startIcon={<CloudUploadIcon />}
    >
      {text}
      <VisuallyHiddenInput
        type="file"
        onChange={onChange}
        multiple
      />
    </Button>
  )
}
```

### Purpose
- Provides a styled file upload button with cloud icon
- Uses hidden file input for accessibility while maintaining custom styling
- Accepts text label and optional change handler

### Implementation Details
| Aspect | Detail |
|--------|--------|
| **MUI Component** | Button (contained variant) |
| **Icon** | CloudUploadIcon from @mui/icons-material |
| **Styled Input** | Custom styled input element for hidden file selector |
| **Props Interface** | `text` (string, required), `onChange` (function, optional) |

### Accessibility Notes
- Uses `component="label"` to associate button with hidden input
- Hidden input uses accessibility attributes (clip, position absolute)
- Cloud icon provides visual affordance for file upload action

### Usage Example
```typescript
<UploadButton 
  text="Upload" 
  onChange={handleFileChange} 
/>
```

---

## 🔗 Molecules (Molecular Components)

### Definition
Molecules are compositions of atoms that perform specific tasks or represent more complex UI elements with cohesive behavior.

---

### UploadInput Component

**File**: `src/components/molecules/UploadInput.tsx`

```typescript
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

export default UploadInput
```

### Purpose
- Combines an input label with upload button in a responsive grid layout
- Provides semantic HTML structure with accessibility labels
- Reusable across different file upload scenarios

### Props Reference

| Prop | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `buttonText` | string | ✅ | - | Text displayed on the upload button |
| `inputLabel` | string | ✅ | - | Label text for accessibility and screen readers |
| `onChange` | function | ❌ | undefined | Handler for file selection changes (optional) |

### Grid Layout Details
- Uses MUI Grid with `container spacing={1}`
- Vertical flexbox layout with `alignItems="center"`
- Creates 2-column grid (label left, button right)

### Usage Examples

```typescript
// Main PDF upload
<UploadInput
  buttonText={'Upload'}
  inputLabel={'Upload PDF:'}
  onChange={handleMainPDFChanged}
/>

// Marker PDF upload
<UploadInput
  buttonText={'Upload'}
  inputLabel={'Upload Markers PDF:'}
  onChange={handleMarkerPDFChanged}
/>
```

---

### PDFPreview Component

**File**: `src/components/molecules/PDFPreview.tsx`

```typescript
const PDFPreview = ({ pdfUrl }: { pdfUrl?: string }) => {
  if (!pdfUrl) {
    return <div>No PDF uploaded</div>
  }

  return (
    <iframe src={pdfUrl} width="100%" height="600" title="PDF Preview" />
  )
}

export default PDFPreview
```

### Purpose
- Renders a PDF document in an iframe for browser-native display
- Shows placeholder when no PDF is loaded
- Provides responsive preview area

### Props Reference

| Prop | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `pdfUrl` | string | ❌ | undefined | Object URL of the PDF to display (optional) |

### Rendering Behavior
- **Empty state**: Shows "No PDF uploaded" text when `pdfUrl` is falsy
- **Loaded state**: Renders iframe with full width and 600px height
- **Iframe attributes**: 
  - `width="100%"`: Responsive to container width
  - `height="600"`: Fixed preview height (could be dynamic)
  - `title="PDF Preview"`: Accessibility title for screen readers

### Limitations & Considerations
- iframe uses object URL from Jotai atom
- No page navigation or zoom controls
- Fixed height may need adjustment for multi-page PDFs
- Browser's native PDF rendering (can be customized with PDF.js)

---

## 🧠 Organisms (Organism Components)

### Definition
Organisms are complex components that coordinate multiple atoms and molecules to perform high-level tasks. They typically represent major sections or features of the application.

---

### MainSettings Component

**File**: `src/components/organisms/MainSettings.tsx`

```typescript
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

export default MainSettings
```

### Purpose
- Manages the main PDF document upload and state
- Provides interface for selecting the primary document
- Updates the `mainPDFAtom` with file and object URL

### State Management Pattern
- Uses Jotai's `useMainPDFAtom()` hook to access atom
- Destructures only setter: `const [, setPdf] = useMainPDFAtom()`
- Ignores current value (focuses on updates only)

### File Handling Flow
```mermaid
flowchart TD
    A[User clicks Upload] --> B[Opens file dialog]
    B --> C[User selects PDF]
    C --> D[handlePDFChanged called]
    D --> E{Files exist?}
    E -- Yes --> F[Get first file]
    F --> G[Create object URL]
    G --> H[Update atom with {file, url}]
    H --> I[Success - upload complete]
    E -- No --> J[No action taken]
```

### Implementation Details
- Uses `URL.createObjectURL()` to create blob URL for file access
- Validates that files array exists and has elements
- Creates new object URL each time (should be cleaned up in production)

---

### MarkerSettings Component

**File**: `src/components/organisms/MarkerSettings.tsx`

```typescript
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

export default MarkerSettings
```

### Purpose
- Manages the marker/stamp PDF document upload and state
- Provides interface for selecting the overlay PDF
- Updates the `markerPDFAtom` with file and object URL

### Comparison with MainSettings
| Aspect | MainSettings | MarkerSettings |
|--------|--------------|----------------|
| **Atom** | mainPDFAtom | markerPDFAtom |
| **Label** | "Upload PDF:" | "Upload Markers PDF:" |
| **Purpose** | Primary document | Overlay/stamp document |

---

### Settings Component (Main Container)

**File**: `src/components/organisms/Settings.tsx`

```typescript
import { useState } from 'react'
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown'
import { useMainPDFAtom } from '../../store/atoms/mainPDFAtom'
import { useMarkerPDFAtom } from '../../store/atoms/markerPDFAtom'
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
  
  return (
    <>
      {/* Main Settings Accordion */}
      <Accordion defaultExpanded>...</Accordion>
      
      {/* Marker Settings Accordion */}
      <Accordion>...</Accordion>
      
      {/* Generate Button */}
      <Grid container spacing={2} size={12} justifyContent="center">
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
      </Grid>
    </>
  )
}

export default Settings
```

### Purpose
- Main container for all settings sections
- Coordinates both PDF upload forms via accordions
- Manages PDF generation process
- Handles loading states and user feedback

### Component Structure
```mermaid
mindmap
  root(Settings)
    Accordion_1[Main Settings<br/>defaultExpanded]
      MainSettings_Organism
        UploadInput_Molecule
          UploadButton_Atom
    Accordion_2[Marker Settings<br/>collapsed]
      MarkerSettings_Organism
        UploadInput_Molecule
          UploadButton_Atom
    Generate_Button[Generate Button]
      Loading_State{Conditional}
        If loading: "Generating..." disabled
        Else: "Generate" enabled
```

### State Management

#### Atoms Used (Read)
| Atom | Access Pattern | Purpose |
|------|----------------|---------|
| mainPDFAtom | `const [mainPdf] = useMainPDFAtom()` | Read main PDF data |
| markerPDFAtom | `const [markerPdf] = useMarkerPDFAtom()` | Read marker PDF data |

#### Atoms Used (Write)
| Atom | Access Pattern | Purpose |
|------|----------------|---------|
| outputPDFAtom | `const [, setOutputPDF] = useOutputPDFAtom()` | Write merged PDF URL |

### Loading State Management
- Uses local `useState` for loading flag
- Shows disabled "Generating..." button while processing
- Resets to enabled "Generate" button on completion
- Displays alert message upon success

### Accordion Behavior
| Accordion | Initial State | Purpose |
|-----------|---------------|---------|
| Main Settings | `defaultExpanded` | Always visible |
| Marker Settings | Collapsed | Can be toggled |

---

## 🏗️ Complete Component Tree

```mermaid
graph TD
    A[App.tsx] --> B[Paper Container<br/>MUI Paper]
    
    B --> C[Grid Layout<br/>MUI Grid container]
    
    C --> D[size=6 Column]
    D --> E[Settings Organism]
    
    E --> F[Accordion 1<br/>Main Settings]
    F --> G[MainSettings Organism]
    G --> H[UploadInput Molecule]
    H --> I[InputLabel]
    H --> J[UploadButton Atom]
    
    E --> K[Accordion 2<br/>Marker Settings]
    K --> L[MarkerSettings Organism]
    L --> M[UploadInput Molecule]
    M --> N[InputLabel]
    M --> O[UploadButton Atom]
    
    E --> P[Grid Container<br/>Generate Button]
    P --> Q[Button Atom<br/>Conditional rendering]
    
    C --> R[size=6 Column]
    R --> S[PDFPreview Molecule]
    S --> T[iframe Element]
```

---

## 📊 Component Statistics

| Category | Count | Components |
|----------|-------|------------|
| **Atoms** | 1 | UploadButton |
| **Molecules** | 2 | UploadInput, PDFPreview |
| **Organisms** | 3 | MainSettings, MarkerSettings, Settings |
| **Total** | 6 | All components |

---

## 🔄 Component Communication Flow

### Props Flow (Top-Down)
```mermaid
graph LR
    A[App] --> B[Paper + Grid]
    B --> C[Settings Organism]
    C --> D[UploadInput Molecule]
    D --> E[UploadButton Atom]
    
    F[Store Atoms] -.->|State Hooks|. C
```

### State Updates (Bottom-Up)
```mermaid
graph LR
    A[User: Upload PDF] --> B[handlePDFChanged]
    B --> C[setPdf atom setter]
    C --> D[mainPDFAtom updated]
    
    E[User: Click Generate] --> F[handleGenerate async]
    F --> G[generateMarkers helper]
    G --> H[setOutputPDF atom setter]
    H --> I[outputPDFAtom updated]
```

---

## 🎨 Material-UI Integration by Component

### UploadButton
| MUI Component | Styling | Icons |
|---------------|---------|-------|
| Button (contained) | styled with custom input | CloudUploadIcon |

### UploadInput
| MUI Component | Layout | Semantic |
|---------------|---------|----------|
| Grid container | 2-column flex | InputLabel |

### MainSettings / MarkerSettings
| MUI Component | Usage |
|---------------|--------|
| (none) | Pure state hooks + UploadInput molecule |

### Settings
| MUI Component | Usage |
|---------------|--------|
| Accordion | Section containers |
| Button | Generate button with variants |
| Grid | Layout for button alignment |

---

## 🔧 Component Customization Guidelines

### Adding New Atoms
1. Create file in `src/components/atoms/`
2. Use MUI's `styled()` API for theming support
3. Keep single responsibility principle
4. Export as default function component

### Adding New Molecules
1. Create file in `src/components/molecules/`
2. Combine multiple atoms or elements
3. Define clear props interface with TypeScript types
4. Use Grid for responsive layouts

### Adding New Organisms
1. Create file in `src/components/organisms/`
2. Coordinate existing molecules/atoms
3. Integrate Jotai atom hooks as needed
4. Handle complex state/loading states locally

---

## 📝 Best Practices Followed

✅ **Single Responsibility** - Each component has one clear purpose  
✅ **Type Safety** - All props defined with TypeScript interfaces  
✅ **Reusability** - Atoms and molecules reused across organisms  
✅ **Composability** - Organisms compose lower-level components  
✅ **Naming Convention** - Clear names indicating role (Atom/Molecule/Organism)  
✅ **State Separation** - UI state in atoms, business logic in helpers  

---

*Last updated: October 2026*  
*Project: Cricut Markers v0.0.0*

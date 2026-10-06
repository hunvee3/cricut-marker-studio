# External Libraries Reference

## 📦 Complete Library Documentation

This section documents all external libraries used in the Cricut Markers project, including their purposes and usage patterns.

---

## 🎨 React & Ecosystem

### react

**Version**: `^19.1.1`  
**Purpose**: UI framework with virtual DOM and component system

**Usage in Project**:
```typescript
// src/main.tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// src/App.tsx - Functional components with hooks
function App() {
  const [pdf] = useMainPDFAtom()
  const [output] = useOutputPDFAtom()
  
  return (
    <Paper style={...}>
      {/* Component composition */}
    </Paper>
  )
}
```

**Key Concepts Used**:
- Functional components (no class components)
- React hooks: `useState`, `useAtom`
- StrictMode for development warnings
- JSX/TSX syntax

---

### react-dom

**Version**: `^19.1.1`  
**Purpose**: DOM rendering and lifecycle management

**Usage in Project**:
```typescript
// Only imported implicitly via react in modern React 18+
// Explicit createRoot used in main.tsx
import { createRoot } from 'react-dom/client'

createRoot(document.getElementById('root')!).render(...)
```

---

## 🎨 Material-UI (MUI) Ecosystem

### @mui/material

**Version**: `^7.3.4`  
**Purpose**: Professional React component library with Material Design aesthetics

**Components Used**:
| Component | File Locations | Purpose |
|-----------|----------------|---------|
| Paper | App.tsx | Main container with elevation |
| Grid | Multiple files | Responsive grid layout system |
| Accordion | Settings.tsx | Collapsible sections |
| AccordionSummary | Settings.tsx | Accordion headers |
| AccordionDetails | Settings.tsx | Accordion content panels |
| Button | Settings.tsx, UploadButton.tsx | Interactive buttons |
| Typography | Settings.tsx | Styled text elements |
| InputLabel | UploadInput.tsx | Form field labels |

**Styling**: Uses MUI's `styled()` API for custom components:

```typescript
// UploadButton.tsx
import { styled } from '@mui/material/styles'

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
```

**Features**:
- Consistent design system (Material Design)
- Built-in accessibility (ARIA support)
- Theming capabilities
- Responsive breakpoints

---

### @mui/icons-material

**Version**: `^7.3.4`  
**Purpose**: Icon library for Material-UI components

**Icons Used**:
| Icon | Component | Usage |
|------|-----------|-------|
| CloudUploadIcon | UploadButton.tsx | File upload visual indicator |
| ArrowDropDownIcon | Settings.tsx | Accordion expand icon |

**Usage Pattern**:
```typescript
import CloudUploadIcon from '@mui/icons-material/CloudUpload'
// ...
<Button startIcon={<CloudUploadIcon />} />

import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown'
// ...
<AccordionSummary expandIcon={<ArrowDropDownIcon />} />
```

---

### @emotion/react

**Version**: `^11.14.0`  
**Purpose**: CSS-in-JS styling engine for MUI

**Role**: Underlying emotion library that powers MUI's theming and styled components

**Usage**: Implicit - imported through MUI components

```typescript
// Emotion automatically applied when using @mui/material
const StyledButton = styled(Button)({...})
```

---

### @emotion/styled

**Version**: `^11.14.1`  
**Purpose**: Utility for creating styled components with emotion

**Usage**: Same as above - imported via MUI's styled API

```typescript
import { styled } from '@mui/material/styles' // Uses @emotion/styled
const MyComponent = styled(Component)({...})
```

---

## 🧠 State Management Libraries

### jotai

**Version**: `^2.15.0`  
**Purpose**: Atomic state management for React applications

**Core Concepts**:
- **Atoms**: Isolated units of state
- **Hooks**: `useAtom()` for reading/writing atoms
- **Store**: Centralized state container

**Usage in Project**:

```typescript
// Define atom
import { atom } from 'jotai'

const mainPDFAtom = atom<MainPDF>()

// Export custom hook
export const useMainPDFAtom = () => useAtom(mainPDFAtom)

// Use in components
import { useMainPDFAtom } from '../store/atoms/mainPDFAtom'

function MainSettings() {
  const [, setPdf] = useMainPDFAtom()
  
  // ...
}
```

**Benefits**:
- No prop drilling needed
- Predictable state updates
- Time-travel debugging support
- Simple API surface

---

## 📄 PDF Processing Libraries

### pdf-lib

**Version**: `^1.17.1`  
**Purpose**: Client-side PDF manipulation library

**Usage in Project**:

```typescript
// src/helpers/loadPdf.ts
import { PDFDocument } from 'pdf-lib'

const loadPdf = async (file: File) => {
  const buffer = await file.arrayBuffer()
  
  // Load PDF document
  const pdfDoc = await PDFDocument.load(buffer)
  
  // Embed another PDF page
  const embeddedPage = await pdfDoc.embedPdf(markerPdfDoc, [0])
  
  // Draw over pages
  const pages = mainPdfDoc.getPages()
  pages.forEach((page) => {
    page.drawPage(embeddedPage, {...})
  })
  
  // Save and return
  const pdfBytes = await mainPdfDoc.save() as BlobPart
  return URL.createObjectURL(new Blob([pdfBytes]))
}
```

**Key Features**:
- Load PDFs from ArrayBuffer/Blob
- Embed other PDF documents
- Draw pages over existing content
- Modify page contents (text, images)
- Save modified PDFs
- No server required (client-side only)

**Reference Documentation**: 
- [pdf-lib.js.org](https://pdf-lib.js.org/)

---

### pdfjs-dist

**Version**: `^5.4.296`  
**Purpose**: High-quality PDF rendering and manipulation library (forked from Mozilla's PDF.js)

**Usage in Project**:

```typescript
// Configure worker source
import 'pdfjs-dist/build/pdf.worker.min.mjs'
import * as pdfjsLib from 'pdfjs-dist'

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString()

// src/helpers/detectVisibleContentBoundingBoxes.ts
export async function detectVisibleContentBoundingBoxes(buffer: ArrayBuffer) {
  // Load PDF using pdf.js
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise
  
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i)
    const viewport = page.getViewport({ scale: 2 })
    
    // Render to canvas
    const canvas = document.createElement("canvas")
    canvas.width = viewport.width
    canvas.height = viewport.height
    
    const context = canvas.getContext("2d")
    const renderContext = {
      canvasContext: context,
      viewport: viewport,
    } as RenderParameters
    
    await page.render(renderContext).promise
    
    // Get rendered image and analyze...
  }
}
```

**Key Features**:
- Load PDF documents from ArrayBuffer/Data URL
- Render pages to HTML canvases
- Extract text content (via getText method)
- Detect page structure and content
- Get viewport dimensions at any scale
- Zoom, pan controls

**Worker Configuration**:
```typescript
// Always configure worker source before using pdf.js
pdfjsLib.GlobalWorkerOptions.workerSrc = 'path/to/worker.min.mjs'
```

---

## 🧪 Development Tools

### ESLint

**Version**: `^9.36.0`  
**Purpose**: JavaScript/TypeScript linter for detecting problems in code

**Configuration**: `eslint.config.js` (ESLint v9 flat config format)

**Plugins Used**:
| Plugin | Purpose |
|--------|---------|
| @eslint/js | ESLint's official plugin with base rules |
| eslint-plugin-react-hooks | Enforce React hooks rules |
| eslint-plugin-react-refresh | HMR-specific linting rules |
| typescript-eslint | TypeScript-aware linting rules |

**Usage**:
```bash
npm run lint  # Runs eslint on source files
```

**ESLint v9 Features**:
- Flat config (no `.eslintrc` file)
- Import-based configuration
- Built-in TypeScript support
- Improved performance

---

### typescript-eslint

**Version**: `^8.45.0`  
**Purpose**: ESLint plugin that enables TypeScript-aware linting rules

**Integration**: Works with eslint-plugin-react-hooks and other plugins to provide comprehensive type checking in linting

---

## 🎯 Configuration Tools

### @vitejs/plugin-react

**Version**: `^5.0.4`  
**Purpose**: Vite plugin for React Fast Refresh and JSX transformation

**Configuration**:

```typescript
// vite.config.ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
})
```

**Features**:
- Babel-based Fast Refresh for React components
- JSX syntax transformation
- Error boundaries support
- Automatic code splitting

---

### vite

**Version**: `^7.1.7`  
**Purpose**: Next-generation frontend build tool with HMR and rollup backend

**Scripts in package.json**:
```json
{
  "scripts": {
    "dev": "vite",                    // Start dev server with HMR
    "build": "tsc -b && vite build",  // Build for production
    "preview": "vite preview"         // Preview production build
  }
}
```

**Features**:
- Ultra-fast hot module replacement (HMR)
- ESBuild-based bundling
- Tree-shaking for smaller bundles
- Native ESM support
- Plugin ecosystem

---

## 📊 Library Usage Summary

### By Category

| Category | Libraries | Primary Purpose |
|----------|-----------|-----------------|
| UI Framework | react, react-dom | Component system & DOM rendering |
| Component Library | @mui/material | Styled components & layout |
| Icons | @mui/icons-material | Material Design icons |
| Styling Engine | @emotion/react, @emotion/styled | CSS-in-JS theming |
| State Management | jotai | Reactive state management |
| PDF Manipulation | pdf-lib | Merge & modify PDFs |
| PDF Rendering | pdfjs-dist | Render & analyze PDFs |
| Linting | eslint, typescript-eslint | Code quality enforcement |
| Build Tool | vite, @vitejs/plugin-react | Development & production builds |

---

### Dependency Tree Visualization

```mermaid
graph TD
    subgraph "Frontend Runtime"
        A[React 19.1.1] --> B[react-dom]
        C[Jotai 2.15.0]
    end
    
    subgraph "UI Components"
        D[MUI v7.3.4] --> E[@emotion/react]
        D --> F[@emotion/styled]
        D --> G[@mui/icons-material]
    end
    
    subgraph "PDF Processing"
        H[pdf-lib 1.17.1]
        I[pdfjs-dist 5.4.296]
    end
    
    subgraph "Build & Dev Tools"
        J[Vite 7.1.7] --> K[@vitejs/plugin-react]
        L[ESLint 9.36.0] --> M[typescript-eslint]
    end
    
    C -.->|hooks used in| A
```

---

## 🔍 Library Integration Points

### React + Jotai Combination

**Pattern**: Use React hooks with Jotai atoms for state:

```typescript
// React provides component lifecycle & DOM
import { StrictMode, createRoot } from 'react-dom/client'

// Jotai provides reactive state
import { atom, useAtom } from 'jotai'
const myAtom = atom<number>(0)

// Combined usage in components
function MyComponent() {
  const [value] = useAtom(myAtom)
  return <div>{value}</div>
}
```

---

### MUI + Emotion Combination

**Pattern**: MUI uses Emotion under the hood for theming:

```typescript
// Import styled from MUI (which uses emotion)
import { styled } from '@mui/material/styles'

const MyButton = styled(Button)(({ theme }) => ({
  backgroundColor: theme.palette.primary.main,
}))
```

**Why Separate Dependencies?**:
- `@emotion/react`: Runtime for emotion styling
- `@emotion/styled`: Styled API utilities (imported via MUI)
- Both needed for full theming capabilities

---

### Vite + React Plugin Combination

**Pattern**: Vite provides build tooling, React plugin adds JSX support:

```typescript
// vite.config.ts
export default defineConfig({
  plugins: [react()], // Enables Fast Refresh & JSX
})
```

**What the Plugin Provides**:
- Babel transpilation (or SWC if configured)
- JSX/TSX syntax transformation
- React component optimization
- Automatic code splitting

---

## 📝 Code Quality Tools

### ESLint Integration with TypeScript

**Pattern**: ESLint + TypeScript-eslint provides dual checking:

```typescript
// TypeScript catches type errors
const myAtom = atom<MainPDF>()  // Type checked at compile time

// ESLint catches runtime issues
function MyComponent() {
  const [pdf] = useMainPDFAtom()  // ESLint checks destructuring, etc.
}
```

**Combined Benefits**:
- TypeScript: Static type checking (compile-time)
- ESLint: Code style & common bugs (runtime prevention)
- Together: Comprehensive code quality coverage

---

## 🚀 Build Tool: Vite Architecture

### How Vite Works in This Project

```mermaid
flowchart LR
    A[Source Files<br/>ts/js] --> B[ESBuild/TS]
    B --> C[TypeCheck]
    C --> D[Vite Rollup]
    D --> E[dist folder]
    
    style A fill:#e3f2fd
    style B fill:#fff3e0
    style C fill:#f3e5f5
    style D fill:#e8f5e9
    style E fill:#eceff1
```

### Development Workflow

```bash
# 1. Start dev server
npm run dev

# Opens at http://localhost:5173 with HMR enabled
# Changes auto-reload with Fast Refresh
```

### Production Build

```bash
# 2. Run production build
npm run build

# Outputs to dist/ folder:
# - Optimized JS bundles
# - CSS files
# - Asset files (images, fonts)
```

---

## 🎯 Library Dependencies Matrix

| Library | Depends On | Used By |
|---------|-----------|---------|
| react | - | All components |
| react-dom | react | DOM rendering |
| @mui/material | @emotion/react, @emotion/styled | UI components |
| jotai | - | State hooks in components |
| pdf-lib | - | PDF merging in helpers |
| pdfjs-dist | pdf.worker.min.mjs (worker) | Content detection |
| vite | @vitejs/plugin-react | Build & dev server |
| eslint | typescript-eslint, plugins | Code linting |

---

## 📦 Download & Installation

### All Libraries Already Installed

All libraries are already in `package.json` and installed in `node_modules/`:

```json
{
  "dependencies": {
    "@emotion/react": "^11.14.0",
    "@emotion/styled": "^11.14.1",
    "@mui/icons-material": "^7.3.4",
    "@mui/material": "^7.3.4",
    "jotai": "^2.15.0",
    "pdf-lib": "^1.17.1",
    "pdfjs-dist": "^5.4.296",
    "react": "^19.1.1",
    "react-dom": "^19.1.1"
  },
  "devDependencies": {
    "@eslint/js": "^9.36.0",
    "@types/node": "^24.6.0",
    "@types/react": "^19.1.16",
    "@types/react-dom": "^19.1.9",
    "@vitejs/plugin-react": "^5.0.4",
    "eslint": "^9.36.0",
    "eslint-plugin-react-hooks": "^5.2.0",
    "eslint-plugin-react-refresh": "^0.4.22",
    "globals": "^16.4.0",
    "typescript": "~5.9.3",
    "typescript-eslint": "^8.45.0",
    "vite": "^7.1.7"
  }
}
```

---

## 🔗 Library Documentation References

| Library | Official Docs |
|---------|---------------|
| React | [react.dev](https://react.dev/) |
| Material-UI | [mui.com](https://mui.com/components/) |
| Jotai | [jotai.org](https://jotai.org/docs) |
| PDF-Lib | [pdf-lib.js.org](https://pdf-lib.js.org/) |
| PDF.js | [mozilla.github.io/pdf.js](https://mozilla.github.io/pdf.js/) |
| Vite | [vitejs.dev](https://vitejs.dev/guide/) |
| ESLint | [eslint.org](https://eslint.org/docs) |

---

## 📚 Library Migration Paths (Future Considerations)

### If Upgrading React to v19+

Current: `react@19.1.1` - Already using latest major version

### If Migrating from pdf-lib v1 to v2

- API changes: [pdf-lib.js.org/migration](https://pdf-lib.js.org/migration)
- Breaking changes in some methods
- Requires code updates but better performance

### If Switching State Management

Current: Jotai (simple, atomic)  
Alternatives: Redux Toolkit (more complex), Zustand (similar to Jotai)

---

## 🎯 Best Practices Used

✅ **Latest Versions**: All libraries are on latest major versions  
✅ **TypeScript Types**: Type definitions installed for all packages  
✅ **Peer Dependencies**: React used as peer dep in MUI (correct approach)  
✅ **Worker Separation**: PDF.js worker bundled separately for security  

---

*Last updated: October 2026*  
*Project: Cricut Markers v0.0.0*

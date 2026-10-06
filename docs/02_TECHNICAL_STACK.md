# Technical Stack & Technology Overview

## 🛠️ Core Technologies

This section provides detailed information about all technologies used in the Cricut Markers project.

---

## 🎨 Frontend Framework: React

### Version
**React 19.1.1** - Latest modern React with concurrent features

### Usage in Project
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
```

### Key Features Used
- Functional components with hooks (`useState`, `useAtom`)
- Strict Mode for development
- JSX/TSX syntax support via Vite's React plugin
- MUI component integration

### Dependencies
```json
{
  "react": "^19.1.1",
  "react-dom": "^19.1.1"
}
```

---

## 📘 TypeScript

### Version
**TypeScript 5.9.3** - Latest stable version

### Configuration Files

#### tsconfig.json (Root)
```json
{
  "files": [],
  "references": [
    { "path": "./tsconfig.app.json" },
    { "path": "./tsconfig.node.json" }
  ]
}
```

#### tsconfig.app.json
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "verbatimModuleSyntax": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "erasableSyntaxOnly": true,
    "noFallthroughCasesInSwitch": true,
    "noUncheckedSideEffectImports": true
  },
  "include": ["src"]
}
```

#### tsconfig.node.json
```json
{
  "compilerOptions": {
    "target": "ES2023",
    "lib": ["ES2023"],
    "module": "ESNext",
    "types": ["node"],
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "verbatimModuleSyntax": true,
    "moduleDetection": "force",
    "noEmit": true,
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "erasableSyntaxOnly": true,
    "noFallthroughCasesInSwitch": true,
    "noUncheckedSideEffectImports": true
  },
  "include": ["vite.config.ts"]
}
```

### Strict Mode Settings
The project uses strict TypeScript settings:
- ✅ `strict: true` - All strict type checks enabled
- ✅ `noUnusedLocals: true` - Error on unused variables
- ✅ `noUnusedParameters: true` - Error on unused parameters
- ✅ `noUncheckedSideEffectImports: true` - Warn about side-effect imports

---

## ⚡ Vite

### Version
**Vite 7.1.7** - Ultra-fast HMR and build tooling

### Configuration (vite.config.ts)
```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
})
```

### Vite Features Used
- **Hot Module Replacement (HMR)**: Instant updates during development
- **ESBuild-based bundling**: Fast build times
- **Native ESM support**: Modern module system
- **Type checking**: TypeScript integration for config files

---

## 🎨 Material-UI (MUI)

### Version
**Material-UI 7.3.4** - Professional component library

### Dependencies
```json
{
  "@mui/material": "^7.3.4",
  "@mui/icons-material": "^7.3.4"
}
```

### Emotion Integration
MUI uses **Emotion** as its styling engine:
```json
{
  "@emotion/react": "^11.14.0",
  "@emotion/styled": "^11.14.1"
}
```

### Components Used in Project

#### Accordion
```typescript
import { Accordion, AccordionDetails, AccordionSummary } from '@mui/material'
```
- Collapsible sections for Main Settings and Marker Settings

#### Button
```typescript
import Button from '@mui/material/Button'
```
- Generate button with loading states

#### Grid
```typescript
import { Grid } from '@mui/material'
```
- Responsive grid layout system

#### Typography
```typescript
import Typography from '@mui/material/Typography'
```
- Styled text elements

#### InputLabel
```typescript
import { InputLabel } from '@mui/material'
```
- Form field labels for accessibility

#### Paper
```typescript
import { Paper } from '@mui/material'
```
- Container component with elevation

### Icons Used
```typescript
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown'
import CloudUploadIcon from '@mui/icons-material/CloudUpload'
```
- Material Design icons for visual feedback

---

## 🧠 State Management: Jotai

### Version
**Jotai 2.15.0** - Atomic state management for React

### Core Concepts

#### Atoms
The fundamental unit of state in Jotai. Each atom represents a piece of reactive state.

```typescript
// Example from the project
import { atom, useAtom } from 'jotai'

const myAtom = atom<number>(0) // Default value: 0
export const useMyAtom = () => useAtom(myAtom)
```

#### Store
The app uses a standalone store (not default React context):

```typescript
import { createStore } from "jotai"

const store = createStore()
export default store
```

### Available Atoms in Project

| Atom | File | Default Value | Type | Status |
|------|------|---------------|------|--------|
| mainPDFAtom | `mainPDFAtom.ts` | `{}` | `{ file: File, url: string }` | ✅ Active |
| markerPDFAtom | `markerPDFAtom.ts` | `{}` | `{ file: File, url: string }` | ✅ Active |
| outputPDFAtom | `outputPDFAtom.ts` | `` (empty) | `string` | ✅ Active |
| rotationAtom | `rotationAtom.ts` | 0 | `number` | ⚠️ Unused |
| offsetAtom | `offsetAtom.ts` | `{ x: 0, y: 0 }` | `{ x: number, y: number }` | ⚠️ Unused |

### Hooks Used
- `useAtom(atom)` - Subscribe to atom value
- `useStore()` - Access store instance (if needed)

---

## 📄 PDF Libraries

### PDF-Lib

#### Version
**pdf-lib 1.17.1** - PDF manipulation library

#### Purpose
- Modify existing PDFs
- Embed pages from one PDF to another
- Save merged PDFs

#### Usage in Project
```typescript
import { PDFDocument } from 'pdf-lib'

// Load and manipulate PDF
const pdfDoc = await PDFDocument.load(buffer)

// Embed another PDF page
const embeddedPage = await pdfDoc.embedPdf(markerPdfDoc)

// Draw embedded page
page.drawPage(embeddedPage, { x: 0, y: 0, width: ..., height: ... })
```

#### Key Features Used
- PDF document loading from ArrayBuffer
- Embedding PDF pages
- Drawing/embedding images and pages
- Saving modified PDFs as Blob

---

### PDF.js

#### Version
**pdfjs-dist 5.4.296** - PDF rendering library

#### Purpose
- Render PDF pages to canvas
- Detect visible content in PDFs
- Extract bounding boxes of text/images

#### Usage in Project
```typescript
import * as pdfjsLib from 'pdfjs-dist'

// Configure worker
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString()

// Get document
const pdf = await pdfjsLib.getDocument({ data: buffer }).promise
```

#### Worker Configuration (App.tsx)
```typescript
import 'pdfjs-dist/build/pdf.worker.min.mjs'
import * as pdfjsLib from 'pdfjs-dist'

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString()
```

---

## 🧪 Development Tools

### ESLint

#### Version
**ESLint 9.36.0** - Modern JavaScript/TypeScript linter

#### Configuration
```json
{
  "eslint": "^9.36.0",
  "typescript-eslint": "^8.45.0",
  "eslint-plugin-react-hooks": "^5.2.0",
  "eslint-plugin-react-refresh": "^0.4.22"
}
```

#### ESLint Plugins Used
- **react-hooks**: Enforce React hooks rules
- **react-refresh**: HMR-specific linting
- **typescript-eslint**: TypeScript-aware linting rules

---

## 📊 Technology Stack Summary

### Visualization

```mermaid
graph TB
    subgraph Frontend Layer
        A[React 19.1.1] --> B[Material-UI 7.3.4]
        A --> C[Jotai 2.15.0]
        A --> D[TypeScript 5.9.3]
    end
    
    subgraph Build Tooling
        E[Vite 7.1.7] --> F[@vitejs/plugin-react]
        E --> G[ESLint 9.36.0]
    end
    
    subgraph PDF Processing
        H[pdf-lib 1.17.1] --> I[PDF Manipulation]
        J[pdf.js 5.4.296] --> K[Rendering & Detection]
    end
    
    subgraph Styling Engine
        L[Emotion 11.14.x] --> M[@emotion/react]
        L --> N[@emotion/styled]
    end
    
    B --> L
```

---

## 🎯 Technology Decisions Rationale

### Why React?
- Modern component-based architecture
- Large ecosystem and community support
- Excellent TypeScript support
- Strong mobile/web compatibility

### Why TypeScript?
- Type safety catches bugs early
- Better IDE autocomplete
- Self-documenting codebase
- Required for complex PDF operations

### Why Vite?
- Extremely fast HMR for development
- Modern ESM-first approach
- Small bundle sizes
- Excellent TypeScript support

### Why Material-UI?
- Professional, accessible components
- Consistent design system
- Large component library
- Good theming capabilities

### Why Jotai?
- Simple atomic state management
- No boilerplate needed
- Predictable data flow
- Easy debugging

### Why PDF-Lib + PDF.js?
- Different strengths:
  - PDF-Lib: PDF manipulation and saving
  - PDF.js: Rendering and content detection
- Best of both worlds for comprehensive PDF support

---

## 🔧 Version Compatibility Matrix

| Technology | Current Version | Min Compatible | Notes |
|------------|----------------|----------------|-------|
| React | 19.1.1 | 18.x+ | Modern concurrent features |
| TypeScript | 5.9.3 | 4.9+ | Latest stable |
| Vite | 7.1.7 | 5.x+ | Modern Rollup backend |
| MUI | 7.3.4 | v5+ | Latest major version |
| Jotai | 2.15.0 | 1.11+ | Atomic design pattern |
| PDF-Lib | 1.17.1 | 1.16+ | Stable PDF manipulation |
| PDF.js | 5.4.296 | 4.x+ | Latest with improved API |

---

## 🚀 Performance Considerations

### Build Performance
- Vite's ESBuild-based bundling: ~200ms for initial build
- TypeScript incremental compilation via tsbuildinfo
- HMR updates in <1s for component changes

### Runtime Performance
- Client-side only - no server overhead
- PDF loaded once, reused across operations
- Object URLs for immediate file access
- No framework overhead from unused dependencies

---

## 📦 Bundle Optimization

### Vite Configuration (Implicit Optimizations)
- Tree-shaking for unused code
- ES module format for modern browsers
- Dynamic imports where applicable
- Worker separation for PDF.js

### TypeScript Configurations
- Separate configs for app and node code
- No emit for library mode (bundler-aware)
- Strict settings catch errors early

---

## 🔒 Security Considerations

### Client-Side Processing
All PDF processing happens in the browser:
- ✅ No sensitive data sent to server
- ✅ Files processed locally
- ⚠️ User must download files to process them
- ⚠️ Browser memory limits apply for large PDFs

---

## 📚 Additional Resources

### Official Documentation
- [React Docs](https://react.dev/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Vite Guide](https://vitejs.dev/guide/)
- [Material-UI](https://mui.com/components/)
- [Jotai](https://jotai.org/)
- [PDF-Lib Docs](https://pdf-lib.js.org/)
- [PDF.js](https://mozilla.github.io/pdf.js/)

---

## 🔄 Future Technology Considerations

### Potential Upgrades
- **React 19**: Already using latest
- **Vite 7**: Using latest stable
- **MUI v6/v7**: Current v7.x is latest major

### Could Consider Adding
- **SWC for build**: Faster than ESBuild (Vite option)
- **React Compiler**: For automatic code splitting
- **TanStack Query**: For server state (if adding backend later)

---

*Last updated: October 2026*  
*Project: Cricut Markers v0.0.0*

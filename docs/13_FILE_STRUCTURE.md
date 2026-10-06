# File Structure Documentation

## 📁 Complete Project Organization

This document provides a comprehensive map of all files and directories in the Cricut Markers project.

---

## 🗂️ Root Directory Structure

```
Markers/
├── .git/                         # Git repository data (ignored)
├── .gitignore                    # Git ignore patterns
├── README.md                     # Project overview & quick start
├── index.html                    # HTML entry point
├── package.json                  # Dependencies & scripts
├── package-lock.json            # Lock file for reproducible installs
├── src/                          # Source files
│   ├── App.tsx                   # Main application component
│   ├── main.tsx                  # Application entry point
│   ├── index.css                 # Global styles (if exists)
│   ├── store/                    # State management layer
│   │   ├── atoms/                # Individual state atoms
│   │   │   ├── mainPDFAtom.ts    # Main PDF document atom
│   │   │   ├── markerPDFAtom.ts  # Marker/stamp PDF atom
│   │   │   ├── outputPDFAtom.ts  # Merged output atom
│   │   │   ├── rotationAtom.ts   # Rotation angle (unused)
│   │   │   └── offsetAtom.ts     # Position offset (unused)
│   │   └── index.ts              # Store configuration
│   ├── components/               # React component hierarchy
│   │   ├── atoms/                # Fundamental UI building blocks
│   │   │   └── UploadButton.tsx  # File upload button component
│   │   ├── molecules/            # Composed UI elements
│   │   │   ├── UploadInput.tsx   # Label + upload button combo
│   │   │   └── PDFPreview.tsx    # PDF display in iframe
│   │   └── organisms/            # Complex feature components
│   │       ├── MainSettings.tsx  # Main PDF settings panel
│   │       ├── MarkerSettings.tsx# Marker/stamp PDF settings
│   │       └── Settings.tsx      # Main container with accordions
│   └── helpers/                  # Business logic functions
│       ├── loadPdf.ts            # Load & analyze PDF files
│       ├── generateMarkers.ts    # Merge PDF documents
│       └── detectVisibleContentBoundingBoxes.ts # Content detection
├── public/                       # Static assets (if any)
├── docs/                         # Documentation folder (this project)
│   ├── INDEX.md                  # Documentation index
│   ├── 01_README.md              # Project overview
│   ├── 02_TECHNICAL_STACK.md     # Technology documentation
│   ├── 03_APPLICATION_ARCHITECTURE.md # Architecture reference
│   ├── 04_COMPONENT_STRUCTURE.md # Component API reference
│   ├── 05_STORE_ATOM_OVERVIEW.md # State management docs
│   ├── 06_CORE_FEATURES.md       # Features catalog
│   ├── 07_PDF_PROCESSING_FLOW.md # PDF pipeline documentation
│   └── 11_DEPENDENCY_DASHBOARD.md# Dependencies reference
├── vite.config.ts               # Vite build configuration
├── tsconfig.json                # Root TypeScript config
├── tsconfig.app.json            # App source TypeScript settings
├── tsconfig.node.json           # Node/dependency TypeScript settings
└── eslint.config.js             # ESLint configuration

```

---

## 📊 File-by-File Breakdown

### Configuration Files

#### .gitignore

**Purpose**: Tells Git which files/directories to ignore

**Content**:
```
# Logs
logs
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*
pnpm-debug.log*
lerna-debug.log*

node_modules
dist
dist-ssr
*.local

# Editor directories and files
.vscode/*
!.vscode/extensions.json
.idea
.DS_Store
*.suo
*.ntvs*
*.njsproj
*.sln
*.sw?
```

---

#### README.md

**Purpose**: Quick project overview and setup instructions

**Location**: Root of project  
**Size**: ~4KB (as shown in file list)

---

#### index.html

**Purpose**: HTML template with root div for React mounting

**Content**:
```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>cricut-markers</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

---

#### package.json

**Purpose**: Project metadata, dependencies, and scripts

**Key Fields**:
| Field | Value |
|-------|-------|
| name | cricut-markers |
| private | true |
| version | 0.0.0 |
| type | module (ESM) |

**Scripts**:
```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "lint": "eslint .",
    "preview": "vite preview"
  }
}
```

---

#### package-lock.json

**Purpose**: Lock file ensuring reproducible installs across environments

**Note**: Not tracked in Git (in .gitignore)

---

### TypeScript Configuration Files

#### tsconfig.json (Root)

**Purpose**: Aggregate configuration referencing app and node configs

**Content**:
```json
{
  "files": [],
  "references": [
    { "path": "./tsconfig.app.json" },
    { "path": "./tsconfig.node.json" }
  ]
}
```

---

#### tsconfig.app.json

**Purpose**: TypeScript settings for application source code

**Location**: `/src/` target  
**Compiler Options**:
| Option | Value |
|--------|-------|
| target | ES2022 |
| lib | ["ES2022", "DOM", "DOM.Iterable"] |
| module | ESNext |
| moduleResolution | bundler |
| jsx | react-jsx |
| strict | true |
| noEmit | true (bundler mode) |

**Includes**: `["src"]`

---

#### tsconfig.node.json

**Purpose**: TypeScript settings for Node/Vite configuration files

**Compiler Options**:
| Option | Value |
|--------|-------|
| target | ES2023 |
| lib | ["ES2023"] |
| types | ["node"] |
| skipLibCheck | true |
| noEmit | true |

**Includes**: `["vite.config.ts"]`

---

### Source Code Files

#### src/main.tsx (Entry Point)

**Purpose**: Mounts React app to DOM root

**Content**:
```typescript
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

---

#### src/App.tsx (Main Component)

**Purpose**: Application layout and component composition

**Key Elements**:
- Imports PDF.js worker
- Uses Material-UI Paper as container
- Grid layout with two columns
- Settings panel (60%) + Preview (40%)

**Imports**:
```typescript
import 'pdfjs-dist/build/pdf.worker.min.mjs'
import * as pdfjsLib from 'pdfjs-dist'
import { Paper, Grid } from '@mui/material'
import PDFPreview from './components/molecules/PDFPreview'
import Settings from './components/organisms/Settings'
import { useMainPDFAtom } from './store/atoms/mainPDFAtom'
import { useOutputPDFAtom } from './store/atoms/outputPDFAtom'
```

---

#### src/store/index.ts (Store Setup)

**Purpose**: Creates Jotai store instance

**Content**:
```typescript
import { createStore } from "jotai"

const store = createStore()

export default store
```

---

### Store Atoms (State Management)

#### src/store/atoms/mainPDFAtom.ts

**Purpose**: Manages main PDF document state

**Type**: `{ file: File; url: string }`  
**Status**: ✅ Active - used in MainSettings & App

---

#### src/store/atoms/markerPDFAtom.ts

**Purpose**: Manages marker/stamp PDF state

**Type**: `{ file: File; url: string }`  
**Status**: ✅ Active - used in MarkerSettings & Settings

---

#### src/store/atoms/outputPDFAtom.ts

**Purpose**: Stores merged PDF result URL

**Type**: `string`  
**Status**: ✅ Active - read by App, written by Settings

---

#### src/store/atoms/rotationAtom.ts

**Purpose**: Intended for rotation angle settings

**Type**: `number` (default: 0)  
**Status**: ⚠️ Defined but unused

---

#### src/store/atoms/offsetAtom.ts

**Purpose**: Intended for position offset settings

**Type**: `{ x: number, y: number }` (default: {0, 0})  
**Status**: ⚠️ Defined but unused

---

### Component Atoms (`src/components/atoms/`)

#### src/components/atoms/UploadButton.tsx

**Purpose**: File upload trigger button

**Features**:
- Material-UI Button component
- CloudUploadIcon icon
- Styled hidden file input
- Accepts text & onChange props

---

### Component Molecules (`src/components/molecules/`)

#### src/components/molecules/UploadInput.tsx

**Purpose**: Combines label + upload button in grid layout

**Props**:
- `buttonText`: String (required)
- `inputLabel`: String (required)
- `onChange`: Function (optional)

---

#### src/components/molecules/PDFPreview.tsx

**Purpose**: Displays PDF in iframe

**Props**:
- `pdfUrl?: string` - Object URL of PDF to display

**Behavior**:
- Shows "No PDF uploaded" when no URL provided
- Renders iframe with 100% width, 600px height

---

### Component Organisms (`src/components/organisms/`)

#### src/components/organisms/MainSettings.tsx

**Purpose**: Manages main PDF upload & settings

**State Hook**: `useMainPDFAtom()` (read/write pattern)

**Uploads to**: `mainPDFAtom`

---

#### src/components/organisms/MarkerSettings.tsx

**Purpose**: Manages marker/stamp PDF upload & settings

**State Hook**: `useMarkerPDFAtom()` (read/write pattern)

**Uploads to**: `markerPDFAtom`

---

#### src/components/organisms/Settings.tsx

**Purpose**: Main container for all settings sections

**Features**:
- Two accordion sections (Main + Marker Settings)
- Generate button with loading state
- Calls generateMarkers helper
- Updates outputPDFAtom on completion

**State Hooks**:
- Read: `useMainPDFAtom()`, `useMarkerPDFAtom()`
- Write: `useOutputPDFAtom()`
- Local: `useState(false)` for loading flag

---

### Helper Functions (`src/helpers/`)

#### src/helpers/loadPdf.ts

**Purpose**: Load and analyze PDF files

**Input**: File (File object)  
**Returns**: `[PDFDocument, contentBoxes[]]`

**Operations**:
1. Convert file → ArrayBuffer
2. Call detectVisibleContentBoundingBoxes()
3. Load for pdf-lib manipulation
4. Return both document and boxes

---

#### src/helpers/generateMarkers.ts

**Purpose**: Merge marker PDF onto main document

**Input**: `{ mainPdf: MainPDF, markerPdf: MarkerPDF }`  
**Returns**: Object URL string

**Operations**:
1. Load both PDFs (via loadPdf helper)
2. Embed marker page [0] into main PDF
3. Draw embedded page over all main pages at (0, 0)
4. Save merged PDF as Blob
5. Create object URL from blob

---

#### src/helpers/detectVisibleContentBoundingBoxes.ts

**Purpose**: Detect visible content in each PDF page

**Input**: ArrayBuffer  
**Returns**: `Array<{ minX; minY; maxX; maxY } | null>`

**Algorithm**:
1. Open PDF with pdf.js
2. For each page:
   - Render to canvas at 2x scale
   - Scan pixel data for non-white pixels
   - Track bounding box coordinates
3. Convert canvas coords to PDF points (72 DPI)
4. Return array of bounding boxes or nulls

---

### Documentation Folder (`docs/`)

Contains all documentation files created for this project:

1. **INDEX.md** - Documentation index and navigation
2. **01_README.md** - Project overview & purpose
3. **02_TECHNICAL_STACK.md** - Technology documentation
4. **03_APPLICATION_ARCHITECTURE.md** - Architecture diagrams
5. **04_COMPONENT_STRUCTURE.md** - Component API reference
6. **05_STORE_ATOM_OVERVIEW.md** - State management guide
7. **06_CORE_FEATURES.md** - Features catalog
8. **07_PDF_PROCESSING_FLOW.md** - PDF pipeline details
9. **11_DEPENDENCY_DASHBOARD.md** - Dependencies reference
10. **12_EXTERNAL_LIBRARIES.md** - External library docs

---

### Public Folder (`public/`)

**Purpose**: Static assets like images, fonts, etc.

**Current Contents**: Empty (only vite.svg shown in .gitignore)

---

## 📊 File Size Summary

| Category | Count | Approximate Size |
|----------|-------|------------------|
| Configuration files | 4 | ~3KB |
| TypeScript configs | 3 | ~1KB |
| Source files | 8 | ~50 lines each (avg) |
| Documentation | 10+ | ~2MB total |

---

## 🔗 File Dependencies Map

```mermaid
graph TD
    subgraph "Entry Points"
        A[index.html] --> B[src/main.tsx]
        B --> C[src/App.tsx]
    end
    
    subgraph "Components"
        C --> D[Settings Organism]
        C --> E[PDFPreview Molecule]
        
        D --> F[MainSettings Organism]
        D --> G[MarkerSettings Organism]
        
        F --> H[UploadInput Molecule]
        G --> H
        
        H --> I[UploadButton Atom]
    end
    
    subgraph "State Management"
        D --> J[mainPDFAtom]
        D --> K[markerPDFAtom]
        D --> L[outputPDFAtom]
        
        E --> L
    end
    
    subgraph "Helpers"
        D --> M[generateMarkers Helper]
        
        M --> N[loadPdf Helper]
        N --> O[detectVisibleContentBoundingBoxes Helper]
    end
    
    subgraph "Configuration"
        P[vite.config.ts]
        Q[tsconfig.json]
        R[eslint.config.js]
    end
    
    B -.->|imports| P
    C -.->|imports| P
```

---

## 📁 File Extension Summary

| Extension | Files | Purpose |
|-----------|-------|---------|
| .tsx | 8 | React + TypeScript source files |
| .ts | 5 | TypeScript source files (store, helpers, configs) |
| .md | 10+ | Markdown documentation |
| .html | 1 | Entry point HTML |
| .json | 2 | package.json & lock file |
| .js | 1 | ESLint config |

---

## 🎯 File Naming Conventions

### Component Files
- **Pattern**: `<ComponentName>.tsx` (PascalCase)
- **Examples**: `UploadButton.tsx`, `MainSettings.tsx`
- **Exception**: `PDFPreview.tsx` (molecule, but still PascalCase)

### Atom Files
- **Pattern**: `<AtomName>Atom.ts` (camelCase + "Atom" suffix)
- **Examples**: `mainPDFAtom.ts`, `outputPDFAtom.ts`

### Helper Functions
- **Pattern**: `<FunctionPurpose>.ts` (kebab-case descriptive name)
- **Examples**: `loadPdf.ts`, `generateMarkers.ts`

### Documentation Files
- **Pattern**: Number prefix for ordering + descriptive slug
- **Format**: `{N}_FILENAME.md` or `FILENAME.md`
- **Examples**: `01_README.md`, `INDEX.md` (no number for index)

---

## 🔄 File Organization Principles

### Atomic Design Pattern
Components follow Atomic Design methodology:
```
atoms/           # Smallest UI elements
molecules/       # Combinations of atoms
organisms/       # Complex feature sections
```

### Separation of Concerns
- **State**: `store/` folder with separate atom files
- **UI Components**: `components/` subfoldered by role
- **Business Logic**: `helpers/` for PDF operations
- **Documentation**: `docs/` folder alongside project root

### Configuration Grouping
TypeScript configs grouped together:
```
tsconfig.json           # Root (references others)
tsconfig.app.json       # Application source
tsconfig.node.json      # Node/Vite config
eslint.config.js        # Linting rules
vite.config.ts          # Build configuration
```

---

## 📋 File Types by Purpose

### TypeScript/React Source (46% of files)
- `*.tsx` - React components with JSX
- `*.ts` - Plain TypeScript (store, helpers)

### Documentation (31% of files)
- `.md` - Markdown documentation files

### Configuration (23% of files)
- `.json` - JSON config files
- `.js` - JavaScript config (ESLint)
- `.ts` - TypeScript config (Vite, tsconfig)

---

## 🔍 File Discovery Commands

### Find All Source Files
```bash
find src -type f \( -name "*.tsx" -o -name "*.ts" \)
```

### Find All Documentation
```bash
find docs -type f -name "*.md"
```

### List Component Hierarchy
```bash
ls -R src/components/
```

---

*Last updated: October 2026*  
*Project: Cricut Markers v0.0.0*

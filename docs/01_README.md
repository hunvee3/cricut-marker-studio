# Cricut Markers - Project Overview

## 🎯 Purpose & Description

**Cricut Markers** is a React-based web application designed to merge two PDF documents into one. The application allows users to:

1. Upload a **main PDF document** (the base document)
2. Upload a **marker/stamp PDF** (overlays or annotations)
3. Combine both PDFs by overlaying the marker content onto the main document
4. Preview and download the merged result

### What Problem Does It Solve?

The application addresses the need for simple PDF overlay operations without requiring complex desktop software. Users can easily stamp markers, watermarks, signatures, or annotations from one PDF onto another with a web-based interface.

---

## 🚀 Core Functionality

### Main Features
- **PDF Upload & Preview**: Upload and preview both source PDFs in an iframe
- **Dual PDF Input**: Support for two separate PDF uploads (main document + markers)
- **Atomic State Management**: Clean, predictable state using Jotai atoms
- **Client-side Processing**: All processing happens in the browser - no server required
- **Real-time Preview**: Instant preview of merged PDF results

### User Flow
```
1. Upload Main PDF → 2. Configure Settings → 
3. Upload Marker PDF → 4. Generate Merge → 
5. Preview Result → 6. Download Output
```

---

## 🏗️ Technical Architecture

### Technology Stack
- **React 19.1.1**: UI framework with functional components and hooks
- **TypeScript 5.9.3**: Type-safe JavaScript development
- **Vite 7.1.7**: Fast build tool with HMR (Hot Module Replacement)
- **Material-UI 7.3.4**: Professional UI component library
- **Jotai 2.15.0**: Atomic state management for React
- **PDF-Lib**: PDF manipulation and creation
- **PDF.js**: PDF rendering and content detection

### Project Structure Overview

```
Markers/
├── src/
│   ├── App.tsx                    # Main application component
│   ├── main.tsx                   # Application entry point
│   ├── store/                     # Jotai state management
│   │   ├── atoms/                 # Individual state atoms
│   │   └── index.ts              # Store configuration
│   ├── components/
│   │   ├── atoms/                # Atomic UI elements (buttons, inputs)
│   │   ├── molecules/            # Composed elements (PDFPreview, UploadInput)
│   │   └── organisms/            # Complex components (Settings, MainSettings, MarkerSettings)
│   └── helpers/                  # Utility functions for PDF operations
├── index.html                     # HTML entry point
├── vite.config.ts                # Vite build configuration
├── tsconfig*.json                 # TypeScript configurations
└── package.json                   # Dependencies and scripts
```

---

## 📊 System Diagram

```mermaid
graph TB
    subgraph User Interface
        A[Upload Button] --> B[PDFPreview]
        C[Settings Panel] --> D[Generate Button]
        E[Main Settings] --> F[Marker Settings]
    end
    
    subgraph State Management
        G[mainPDFAtom]
        H[markerPDFAtom]
        I[outputPDFAtom]
        J[rotationAtom - Unused]
        K[offsetAtom - Unused]
    end
    
    subgraph Business Logic
        L[loadPdf] --> M[detectVisibleContentBoundingBoxes]
        N[generateMarkers] --> O[embedMarkerPage]
        P[drawPage] --> Q[savePDF]
    end
    
    A --> G
    C --> F
    E --> G
    F --> H
    D --> G & H
    D --> N
    N --> I
    B --> I
```

---

## 🎨 UI Components Breakdown

### Atomic Components (`atoms/`)
- **UploadButton**: Reusable styled file upload button with cloud icon
- Uses Material-UI styled components and hidden file inputs

### Molecular Components (`molecules/`)
- **UploadInput**: Combines label + upload button in Grid layout
- **PDFPreview**: Renders PDF in iframe with responsive sizing

### Organism Components (`organisms/`)
- **MainSettings**: Handles main PDF upload with configuration options
- **MarkerSettings**: Handles marker/stamp PDF upload
- **Settings**: Main container with accordions for settings sections
- Includes generate button and loading state management

---

## 💾 State Management Structure

The application uses **Jotai** for atomic state management:

### Available Atoms
| Atom | Type | Description | Status |
|------|------|-------------|--------|
| `mainPDFAtom` | `{ file: File, url: string }` | Main PDF document data | ✅ Active |
| `markerPDFAtom` | `{ file: File, url: string }` | Marker/stamp PDF data | ✅ Active |
| `outputPDFAtom` | `string` | Generated merged PDF URL | ✅ Active |
| `rotationAtom` | `number` | Rotation angle | ⚠️ Defined but unused |
| `offsetAtom` | `{ x, y }` | Position offset | ⚠️ Defined but unused |

### Store Setup
The app uses a standalone store created with `jotai`:
```typescript
import { createStore } from "jotai";
const store = createStore();
export default store;
```

---

## 🔄 Core Processing Flow

### 1. PDF Loading (`loadPdf.ts`)
- Reads uploaded file as ArrayBuffer
- Detects visible content bounding boxes using PDF.js
- Loads the same buffer for PDF-Lib manipulation
- Returns `[PDFDocument, contentBoxes]`

### 2. Bounding Box Detection (`detectVisibleContentBoundingBoxes.ts`)
- Renders each PDF page to canvas at 2x scale
- Scans pixel data to find non-white pixels
- Calculates bounding box in PDF points (72 DPI)
- Returns array of `{ minX, minY, maxX, maxY }` or `null`

### 3. Marker Generation (`generateMarkers.ts`)
- Embeds marker PDF page into main PDF document
- Draws embedded page over each main PDF page
- Saves merged PDF as blob
- Creates object URL for preview/download

---

## 📦 Dependencies Reference

### Runtime Dependencies
- **react**: "^19.1.1" - UI framework
- **react-dom**: "^19.1.1" - DOM rendering
- **@emotion/react**: "^11.14.0" - MUI emotion provider
- **@emotion/styled**: "^11.14.1" - MUI styled utilities
- **@mui/material**: "^7.3.4" - Material UI components
- **@mui/icons-material**: "^7.3.4" - Material icons
- **jotai**: "^2.15.0" - Atomic state management
- **pdf-lib**: "^1.17.1" - PDF manipulation
- **pdfjs-dist**: "^5.4.296" - PDF rendering & detection

### Development Dependencies
- **typescript**: "~5.9.3" - Type checking
- **vite**: "^7.1.7" - Build tool
- **@vitejs/plugin-react**: "^5.0.4" - React Vite plugin
- **eslint**: "^9.36.0" - Code linting
- **typescript-eslint**: "^8.45.0" - TypeScript ESLint rules

---

## ⚙️ Configuration Files

### Build & Type Configuration
- **`tsconfig.json`**: Root config with path references to app/node configs
- **`tsconfig.app.json`**: Application TypeScript settings (ES2022, JSX, strict mode)
- **`tsconfig.node.json`**: Node/dependency type checking for Vite config

### Build Tool Configuration
- **`vite.config.ts`**: Basic Vite setup with React plugin enabled

### Linting Configuration
- **`eslint.config.js`**: ESLint rules configuration

---

## 🎯 Key Files Reference

### Entry Points
- **`index.html`**: HTML template with root div
- **`src/main.tsx`**: React root render with StrictMode
- **`src/App.tsx`**: Main application layout and routing

### Core Application Logic
- **`src/helpers/generateMarkers.ts`**: PDF merging logic
- **`src/helpers/loadPdf.ts`**: PDF loading and content detection
- **`src/helpers/detectVisibleContentBoundingBoxes.ts`**: Bounding box detection

---

## 🔧 Available Scripts (package.json)

```json
{
  "scripts": {
    "dev": "vite",                    // Development server with HMR
    "build": "tsc -b && vite build",  // TypeScript + Vite build
    "lint": "eslint .",               // ESLint code checking
    "preview": "vite preview"         // Preview production build
  }
}
```

---

## 📋 Project Metadata

| Attribute | Value |
|-----------|-------|
| **Project Name** | cricut-markers |
| **Version** | 0.0.0 (development) |
| **Type** | Single-page React application |
| **Build Tool** | Vite with Rollup backend |
| **Language** | TypeScript |
| **UI Framework** | Material-UI (MUI) |
| **State Management** | Jotai (Atomic Design Pattern) |
| **Target Browser** | Modern browsers with ES2022 support |

---

## 🚧 Current Status & TODOs

### ✅ Implemented Features
- PDF upload via file input
- PDF preview in iframe
- Settings accordion UI
- Main PDF configuration panel
- Marker PDF configuration panel
- Generate button with loading state
- PDF merging functionality

### ⚠️ Defined but Not Implemented
- Rotation settings (`rotationAtom`) - defined but not used
- Offset/position settings (`offsetAtom`) - defined but not used

---

## 🔍 Next Steps & Enhancements

Based on the current architecture, potential enhancements include:

1. **Implement rotation and offset features** (atoms are already defined)
2. **Add page selection** for multi-page PDFs
3. **Support for multiple marker layers**
4. **Error handling improvements**
5. **Loading spinners and better UX feedback**
6. **Accessibility enhancements**

---

## 📞 Support & Contribution

This is a development project (version 0.0.0). For issues, feature requests, or contributions:
- Review the component structure in `src/components/`
- Check helpers in `src/helpers/` for business logic
- Examine state atoms in `src/store/atoms/` for data flow

---

*Last updated: October 2026*  
*Project: Cricut Markers v0.0.0*

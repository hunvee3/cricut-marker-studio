# Store & Atom Overview

## 🧠 State Management Architecture

This document provides comprehensive documentation of the state management layer in Cricut Markers, focusing on Jotai atomic state management.

---

## 📚 Jotai Integration Overview

### What is Jotai?

**Jotai** (Japanese for "atom") is a simple and fast state management library for React that follows the atom design pattern. Each piece of state is an "atom" - an isolated, reactive unit that can be read and written independently.

### Why Jotai?

| Benefit | Description |
|---------|-------------|
| **Simplicity** | No boilerplate, minimal API surface |
| **Performance** | Reactively updates only affected components |
| **Debuggability** | Clear data flow, easy to trace state changes |
| **No Prop Drilling** | Global state accessible anywhere via hooks |
| **Time Travel Debugging** | Built-in history for state changes |

### Installation & Setup

```json
{
  "jotai": "^2.15.0"
}
```

---

## 🗄️ Store Configuration

### Store Initialization

**File**: `src/store/index.ts`

```typescript
import { createStore } from "jotai"

const store = createStore()

export default store
```

### Why Use a Standalone Store?

The project uses `createStore()` instead of the default React context for several reasons:

1. **Explicit Dependency**: Makes it clear that components need Jotai
2. **Better Debugging**: Can inspect the store instance directly
3. **Custom Providers**: Enables creating custom Jotai providers
4. **Testing**: Easier to pass mock stores in tests

### Provider Usage (Not Currently Used)

```typescript
// Example of how to wrap app with provider
import { JotaiProvider } from 'jotai'

const App = () => (
  <JotaiProvider store={store}>
    <AppContent />
  </JotaiProvider>
)
```

Currently, the project uses default `useAtom()` hook directly (works without explicit provider in modern Jotai).

---

## 🧬 All Atoms Reference

### 1. mainPDFAtom

**File**: `src/store/atoms/mainPDFAtom.ts`

```typescript
import { atom, useAtom } from 'jotai'

export type MainPDF = { file: File; url: string } ;

const mainPDFAtom = atom<MainPDF>();

export const useMainPDFAtom = () => useAtom(mainPDFAtom);
export default mainPDFAtom;
```

### Type Definition
```typescript
export type MainPDF = { 
  file: File;      // The original File object
  url: string;     // Object URL for browser access
}
```

### Default Value
Not specified (undefined/null when first read)

---

### 2. markerPDFAtom

**File**: `src/store/atoms/markerPDFAtom.ts`

```typescript
import { atom, useAtom } from 'jotai'

export type MarkerPDF = { file: File; url: string };

const markerPDFAtom = atom<MarkerPDF>();

export const useMarkerPDFAtom = () => useAtom(markerPDFAtom);
export default markerPDFAtom;
```

### Type Definition
```typescript
export type MarkerPDF = { 
  file: File;      // The original File object
  url: string;     // Object URL for browser access
}
```

### Default Value
Not specified (undefined/null when first read)

---

### 3. outputPDFAtom

**File**: `src/store/atoms/outputPDFAtom.ts`

```typescript
import { atom, useAtom } from 'jotai'


const outputPDFAtom = atom<string>();

export const useOutputPDFAtom = () => useAtom(outputPDFAtom);
export default outputPDFAtom;
```

### Type Definition
```typescript
atom<string>  // URL string of merged PDF
```

### Default Value
Empty string `` when first read

---

### 4. rotationAtom (Defined but Unused)

**File**: `src/store/atoms/rotationAtom.ts`

```typescript
import { atom, useAtom } from "jotai"

const rotationAtom = atom<number>(0); // Default: 0 degrees

export const useRotationAtom = () => useAtom(rotationAtom);

export default rotationAtom;
```

### Type Definition
```typescript
atom<number>  // Rotation angle in degrees
```

### Default Value
`0` (no rotation)

### Status
⚠️ **Defined but not used in application** - Could be implemented for rotating PDF pages

---

### 5. offsetAtom (Defined but Unused)

**File**: `src/store/atoms/offsetAtom.ts`

```typescript
import { atom, useAtom } from "jotai"

const offsetAtom = atom<{x:number, y:number}>({ x: 0, y: 0 }); // Default: {x:0, y:0}

export const useOffsetAtom = () => useAtom(offsetAtom);

export default offsetAtom;
```

### Type Definition
```typescript
atom<{ x: number; y: number }>  // Position offset in points/DPI units
```

### Default Value
`{ x: 0, y: 0 }` (no offset)

### Status
⚠️ **Defined but not used in application** - Could be implemented for positioning overlays

---

## 📊 Atoms Comparison Table

| Atom | Type | Default Value | Used By | Purpose | Status |
|------|------|---------------|---------|---------|--------|
| mainPDFAtom | `{ file, url }` | undefined | MainSettings (R/W) | Primary PDF document | ✅ Active |
| markerPDFAtom | `{ file, url }` | undefined | MarkerSettings (R/W) | Overlay/stamp PDF | ✅ Active |
| outputPDFAtom | `string` | `` | Settings → PDFPreview (R/W) | Merged result | ✅ Active |
| rotationAtom | `number` | 0 | - | Rotation angle | ⚠️ Unused |
| offsetAtom | `{ x, y }` | {0,0} | - | Position offset | ⚠️ Unused |

---

## 🔄 Atoms Usage Patterns

### Reading State (Read-Only)
```typescript
// Only read the current value
const [value] = useAtom(atom)

// Example: MainSettings reads mainPDF atom
const [mainPdf] = useMainPDFAtom()
```

### Writing State (Write-Only)
```typescript
// Ignore current value, only update
const [, setValue] = useAtom(atom)

// Example: Settings writes to outputPDF atom
const [, setOutputPDF] = useOutputPDFAtom()
```

### Read and Write
```typescript
// Both read and write access
const [value, setValue] = useAtom(atom)

// Note: Not currently used in project
```

---

## 💾 Atomic State Lifecycle

### Object URL Management

**Important**: The atoms store object URLs created with `URL.createObjectURL()`:

```typescript
const handlePDFChanged = (event: React.ChangeEvent<HTMLInputElement>) => {
  const files = event.target.files
  if (files && files.length > 0) {
    setPdf({ 
      file: files[0],              // Original File object
      url: URL.createObjectURL(files[0])  // Object URL for browser access
    })
  }
}
```

### Memory Considerations

| Concern | Current Implementation | Recommendation |
|---------|------------------------|-----------------|
| **Memory** | Object URLs persist in memory | Clear URLs on component unmount or app cleanup |
| **Cleanup** | No URL revocation logic | Add `URL.revokeObjectURL()` before memory exhaustion |
| **File Objects** | Stored in atoms | File objects reference original uploads (memory concern) |

### Production-Ready Pattern

```typescript
// Example: Clear old URLs before creating new one
const handlePDFChanged = (event: React.ChangeEvent<HTMLInputElement>) => {
  // Cleanup previous URL if exists
  const currentMainPdf = useMainPDFAtom()[0]
  if (currentMainPdf?.url) {
    URL.revokeObjectURL(currentMainPdf.url)
  }
  
  const files = event.target.files
  if (files && files.length > 0) {
    setPdf({ 
      file: files[0],
      url: URL.createObjectURL(files[0])
    })
  }
}
```

---

## 📡 State Flow Diagrams

### Upload Flow

```mermaid
sequenceDiagram
    participant User as User
    participant MainSettings as MainSettings<br/>(Organism)
    participant mainPDFAtom as mainPDFAtom
    participant MarkerSettings as MarkerSettings<br/>(Organism)
    participant markerPDFAtom as markerPDFAtom
    
    Note over User,mainPDFAtom: Step 1: Upload Main PDF
    User->>MainSettings: Click "Upload" button
    MainSettings->>User: Opens file dialog
    User->>MainSettings: Selects main.pdf
    MainSettings->>mainPDFAtom: Updates with {file, url}
    MainSettings-->>User: Shows upload complete
    
    Note over User,markerPDFAtom: Step 2: Upload Marker PDF
    User->>MarkerSettings: Click "Upload" button
    MarkerSettings->>User: Opens file dialog
    User->>MarkerSettings: Selects marker.pdf
    MarkerSettings->>markerPDFAtom: Updates with {file, url}
    MarkerSettings-->>User: Shows upload complete
    
    Note over User,mainPDFAtom: Both atoms now contain data
```

---

### Generation Flow

```mermaid
sequenceDiagram
    participant User as User
    participant Settings as Settings<br/>(Organism)
    participant mainPDFAtom as mainPDFAtom
    participant markerPDFAtom as markerPDFAtom
    participant generateMarkers as generateMarkers<br/>(Helper)
    participant outputPDFAtom as outputPDFAtom
    
    Note over User,Settings: Step 1: Click Generate
    User->>Settings: Click "Generate" button
    
    Note over Settings,mainPDFAtom: Step 2: Read atoms (read-only)
    Settings->>mainPDFAtom: useMainPDFAtom() [read value]
    Settings->>markerPDFAtom: useMarkerPDFAtom() [read value]
    
    alt Both PDFs Uploaded
        User-->>Settings: OK, both uploaded
        Settings->>generateMarkers: Call with both PDFs
        
        Note over generateMarkers: Step 3: Process PDFs
        generateMarkers->>loadPdf: Load main.pdf
        loadPdf-->>generateMarkers: Return PDFDocument + boxes
        generateMarkers->>loadPdf: Load marker.pdf
        loadPdf-->>generateMarkers: Return PDFDocument + boxes
        generateMarkers->>embedPage: Embed marker page
        generateMarkers->>drawPage: Draw over each page
        generateMarkers->>savePDF: Save as blob
        generateMarkers-->>Settings: Return object URL
        
        Note over Settings,mainPDFAtom: Step 4: Update output atom (write)
        Settings->>outputPDFAtom: setOutputURL(newUrl)
        
        Note over User,Settings: Step 5: Show result
        Settings-->>User: Alert "Generation complete!"
    else Missing PDF
        user-->>settings: Error handling needed
    end
```

---

## 🧪 Testing Atoms

### Atom Testing Example

```typescript
// test atoms/atoms.test.tsx
import { renderAtom } from 'jotai-testing'
import { mainPDFAtom, useMainPDFAtom } from '../mainPDFAtom'

describe('mainPDFAtom', () => {
  it('starts with undefined value', () => {
    expect(renderAtom(mainPDFAtom)).toBeUndefined()
  })
  
  it('can be updated with new PDF data', async () => {
    const mockFile = new File(['content'], 'test.pdf', { type: 'application/pdf' })
    
    // Need to create object URL first in test environment
    const fileUrl = URL.createObjectURL(mockFile)
    
    renderAtom(mainPDFAtom).subscribe((value) => {
      expect(value).toEqual({
        file: mockFile,
        url: fileUrl
      })
    })
  })
})
```

---

## 🎯 Atom Design Patterns

### Pattern 1: Read-Only Consumer

**When to use**: Component displays state but doesn't modify it

```typescript
// PDFPreview reads outputPDF atom (read-only)
const [pdfUrl] = useOutputPDFAtom()
```

### Pattern 2: State Writer

**When to use**: Component manages and updates state

```typescript
// MainSettings writes to mainPDF atom (write-only pattern)
const [, setPdf] = useMainPDFAtom()
```

### Pattern 3: Both Read & Write

**When to use**: Need current value for computation

```typescript
// Example: Calculate rotation based on current angle
const [rotation, setRotation] = useRotationAtom() // read/write
```

---

## 🔄 Atom Dependencies (Future Enhancement)

### Current Implementation
All atoms are independent - no dependencies between them.

### Potential Future Dependencies

```typescript
// Example: Derived atom that depends on main and marker PDFs
const mergedPDFAtom = atom<
  string | null,
  [MainPDF, MarkerPDF] // Dependencies
>((get, [main, marker]) => {
  // Merge logic here...
})
```

Currently not used - all merging happens in helper function.

---

## 🛠️ Atom API Reference

### Core Jotai Functions Used

#### `atom<T>(defaultValue?)`
Creates an atom with optional default value.

**Syntax**:
```typescript
const myAtom = atom<MyType>(initialValue)
```

**Example**:
```typescript
const rotationAtom = atom<number>(0) // Default: 0 degrees
```

---

#### `useAtom<T>(atom)`
Hook for reading AND writing atom value.

**Returns**: `[value, setValue]` tuple

**Syntax**:
```typescript
import { useAtom } from 'jotai'

const [value, setValue] = useAtom(myAtom)
```

**Example**:
```typescript
// Read and write
const [pdf, setPdf] = useMainPDFAtom()

// Set new value
setPdf({ file: newFile, url: URL.createObjectURL(newFile) })
```

---

#### `useAtomValue<T>(atom)` (Available but not used)
Hook for reading-only atom access.

**Returns**: `value` (single value, not tuple)

**Syntax**:
```typescript
import { useAtomValue } from 'jotai'

const value = useAtomValue(myAtom)
```

---

## 📈 State Evolution History

### Current State (October 2026)

| Atom | Created | Last Modified | Current Status |
|------|---------|---------------|----------------|
| mainPDFAtom | v0.0.0 | v0.0.0 | ✅ Active |
| markerPDFAtom | v0.0.0 | v0.0.0 | ✅ Active |
| outputPDFAtom | v0.0.0 | v0.0.0 | ✅ Active |
| rotationAtom | - | - | ⚠️ Defined but unused |
| offsetAtom | - | - | ⚠️ Defined but unused |

---

## 🔧 State Management Best Practices Followed

✅ **Single Atom Per Concept** - Each atom represents one piece of state  
✅ **Clear Naming** - Atom names indicate purpose (`mainPDF`, `markerPDF`)  
✅ **Type Safety** - All atoms have explicit TypeScript generics  
✅ **Exported Hooks** - Custom hooks per atom for discoverability  
✅ **Separate Files** - Each atom in own file for maintainability  

---

## ⚠️ Known Issues & Recommendations

### 1. No Object URL Cleanup
**Issue**: Object URLs persist in memory until explicitly revoked

**Recommendation**: Add cleanup logic:
```typescript
useEffect(() => {
  return () => {
    if (mainPDF?.url) URL.revokeObjectURL(mainPDF.url)
    if (markerPDF?.url) URL.revokeObjectURL(markerPDF.url)
    if (outputPDF?.url) URL.revokeObjectURL(outputPDF.url)
  }
}, [])
```

### 2. No Atom Validation
**Issue**: Atoms accept any value without type checking

**Recommendation**: Add atom validation:
```typescript
const mainPDFAtom = atom<MainPDF | null>(null, (get, newValue) => {
  if (!newValue?.file || !newValue?.url) throw new Error('Invalid PDF')
})
```

### 3. Unused Atoms
**Issue**: rotationAtom and offsetAtom exist but aren't used

**Options**:
1. Remove them to clean up codebase
2. Implement the planned features (rotation, positioning)
3. Keep as reserved for future use (document decision)

---

## 📚 Additional Resources

- [Jotai Documentation](https://jotai.org/docs)
- [Jotai Cheatsheet](https://jotai.org/cheatsheet)
- [React State Management Comparison](https://react.dev/learn/state-and-lifecycle)

---

*Last updated: October 2026*  
*Project: Cricut Markers v0.0.0*

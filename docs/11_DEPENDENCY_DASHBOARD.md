# PDF Preview Component Documentation

## 🎯 Overview

The PDFPreview component is responsible for displaying the final merged PDF result (or falling back to the main PDF if no merge has occurred) using an iframe element.

---

## 📁 Component Location

**File**: `src/components/molecules/PDFPreview.tsx`

---

## 💻 Implementation

```typescript
const PDFPreview = ({ pdfUrl }: { pdfUrl?: string }) => {
  if (!pdfUrl) {
    return <div>No PDF uploaded</div>
  }

  return (
    <iframe 
      src={pdfUrl} 
      width="100%" 
      height="600" 
      title="PDF Preview" 
    />
  )
}

export default PDFPreview
```

---

## 🔌 Props Interface

| Prop | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `pdfUrl` | `string` | ❌ (Optional) | `undefined` | Object URL of PDF to display |

### Usage Examples

```typescript
// From App.tsx - uses output or fallback to main PDF
<PDFPreview pdfUrl={output || pdf?.url} />

// From PDFPreview props
{pdfUrl?: string}  // Optional parameter
```

---

## 🎨 Component Behavior

### Empty State

When `pdfUrl` is falsy (`undefined`, `null`, or empty string):
- Displays: `<div>No PDF uploaded</div>`
- Shows placeholder text informing user to upload a document

### Loaded State

When `pdfUrl` has a valid value (object URL string):
- Renders iframe with specified dimensions
- Loads PDF from object URL
- Browser's native PDF viewer handles rendering

---

## 📐 Sizing & Layout

### Width
```typescript
width="100%"
```
- Responsive: adapts to parent container width
- In App.tsx, parent Grid has `size={6}`, making it 50% of paper width (80vw × 0.5 ≈ 40vw)

### Height
```typescript
height="600"
```
- Fixed height regardless of PDF content
- For multi-page PDFs, users must scroll to see all pages
- Consider making dynamic based on page count if feature added

### Title (Accessibility)
```typescript
title="PDF Preview"
```
- Screen reader announces this as title of iframe
- Helps with keyboard navigation and accessibility tools

---

## 🔗 Data Source: Output PDF Atom

### Primary Source

The component reads from the `outputPDFAtom` in App.tsx:

```typescript
function App() {
  const [pdf] = useMainPDFAtom()
  const [output] = useOutputPDFAtom()
  
  // Uses merged output if available, otherwise main PDF
  <PDFPreview pdfUrl={output || pdf?.url} />
}
```

### Data Flow

```mermaid
flowchart LR
    A[Settings Component] -->|writes to| B[outputPDFAtom]
    B -->|value passed to| C[PDFPreview]
    C --> D[iframe loads PDF from URL]
    
    E[User clicks Generate] --> A
```

---

## 🎯 Integration in App

### App.tsx Structure

```typescript
import { Paper, Grid } from '@mui/material'
import PDFPreview from './components/molecules/PDFPreview'
import Settings from './components/organisms/Settings'
import { useMainPDFAtom } from './store/atoms/mainPDFAtom'
import { useOutputPDFAtom } from './store/atoms/outputPDFAtom'

function App() {
  const [pdf] = useMainPDFAtom()
  const [output] = useOutputPDFAtom()
  
  return (
    <Paper style={{ padding: '2rem', width: '80vw', margin: '2rem auto', backgroundColor:"#cdcdcd" }}>
      <Grid container spacing={2} justifyContent="center">
        {/* Left column - Settings */}
        <Grid size={6}>
          <Settings/>
        </Grid>
        
        {/* Right column - PDF Preview */}
        <Grid size={6}>
          <PDFPreview pdfUrl={output || pdf?.url} />
        </Grid>
      </Grid>
    </Paper>
  )
}
```

### Layout Details

- **Container**: Paper component with:
  - Padding: 2rem all sides
  - Width: 80vw (80% of viewport width)
  - Margin: 2rem auto (centered horizontally)
  - Background: light gray (#cdcdcd)

- **Grid Layout**:
  - Container with `spacing={2}` (2rem gutters)
  - Two equal columns (`size={6}` each, total = 12 grid units)
  - Justification centered

- **Column Distribution**:
  ```
  ┌────────────────┬────────────────┐
  │     Settings    │   PDF Preview   │
  │   (Main + Marker│     (Result)    │
  │      Uploads)   │                 │
  └────────────────┴────────────────┘
  ```

---

## 🧪 Testing Scenarios

### Test Case 1: No Output Available

```typescript
// Scenario: User hasn't clicked Generate yet
outputPDFAtom = ''  // empty string
mainPDFAtom = { file: mainFile, url: 'blob:...' }

// Expected: PDFPreview shows main PDF (fallback)
<PDFPreview pdfUrl={output || mainPDF?.url} />
// Renders iframe with main.pdf object URL
```

**Verification**:
- ✓ Main PDF loads in iframe
- ✓ User can view uploaded document
- ✓ Can proceed to upload marker PDF and generate

---

### Test Case 2: Output Generated Successfully

```typescript
// Scenario: After clicking Generate, merge complete
outputPDFAtom = 'blob:new-merged-url'
mainPDFAtom = { file: mainFile, url: 'blob:...' }

// Expected: PDFPreview shows merged result
<PDFPreview pdfUrl={output || mainPDF?.url} />
// output is truthy, uses merged PDF URL
```

**Verification**:
- ✓ Merged PDF displays correctly
- ✓ Marker overlay visible on top of main content
- ✓ Can scroll through pages (if multi-page)

---

### Test Case 3: No Files Uploaded at All

```typescript
// Scenario: User never uploaded any PDFs
outputPDFAtom = ''
mainPDFAtom = {}  // empty/undefined

// Expected: Fallback to undefined, shows "No PDF uploaded"
<PDFPreview pdfUrl={output || mainPDF?.url} />
// Both falsy → shows placeholder div
```

**Verification**:
- ✓ Displays "No PDF uploaded" message
- ✓ Ready for user to upload first PDF
- ✓ No iframe rendered (avoids empty iframe)

---

### Test Case 4: Invalid or Corrupted Object URL

```typescript
// Scenario: Output atom has stale/broken URL
outputPDFAtom = 'blob:invalid-url'

// Expected: Browser shows error or fails to load
```

**Current Behavior**: No validation of URL format
- iframe tries to load whatever URL is provided
- Browser may show "Can't connect securely" or similar error
- **Recommendation**: Add URL validity check before passing to component

---

## 🎨 Styling & Customization

### Current Styling

The component uses inline styles via props:

```typescript
<iframe 
  src={pdfUrl} 
  width="100%" 
  height="600" 
  title="PDF Preview" 
/>
```

### Alternative: MUI Box Container

Could wrap in Material-UI's Box for better theming:

```typescript
import { Box } from '@mui/material'

<Box sx={{ width: '100%', height: 600 }}>
  <iframe 
    src={pdfUrl}
    title="PDF Preview"
  />
</Box>
```

### Responsive Height Adjustment

For multi-page PDFs, could make height dynamic:

```typescript
const calculateHeight = (pageCount: number) => {
  const baseHeight = 600
  const pageHeightPerPdf = 200 // approximate
  return Math.max(baseHeight, pageHeightPerPdf * pageCount)
}
```

---

## 🔧 Enhancements & Improvements

### 1. Add Page Navigation Controls

**Feature**: Allow jumping between PDF pages

```typescript
const PDFPreview = ({ pdfUrl }: { pdfUrl?: string }) => {
  const [currentPage, setCurrentPage] = useState(1)
  
  return (
    <div>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
        <Button onClick={() => setCurrentPage(p => p - 1)}>Previous</Button>
        <Typography>{currentPage} of totalPages</Typography>
        <Button onClick={() => setCurrentPage(p => p + 1)}>Next</Button>
      </Box>
      
      <iframe src={`${pdfUrl}#page=${currentPage}`} width="100%" height="600" />
    </div>
  )
}
```

---

### 2. Add Zoom Controls

**Feature**: Allow users to zoom in/out of PDF

```typescript
const [zoom, setZoom] = useState(1.0)
const [scale, setScale] = useState(2) // Must match pdf.js scale for rendering

// Pass to iframe:
<iframe 
  src={`${pdfUrl}#zoom=${zoom}`}
/>
```

---

### 3. Add Loading Spinner

**Feature**: Show loading indicator while PDF loads

```typescript
const [loading, setLoading] = useState(true)

// After mount or URL change
useEffect(() => {
  if (pdfUrl) {
    // Clear previous iframe
    // Load new PDF
    setLoading(false)
  }
}, [pdfUrl])

return (
  <>
    {loading && <LinearProgress />}
    {!loading && pdfUrl && (
      <iframe src={pdfUrl} ... />
    )}
  </>
)
```

---

### 4. Add Print Button

**Feature**: Allow printing merged PDF directly from browser

```typescript
<Button onClick={() => window.print()}>Print</Button>
```

Browser's native PDF viewer supports print dialog natively.

---

### 5. Download/Save Button

**Feature**: Save merged PDF to disk

```typescript
const downloadPDF = async () => {
  const response = await fetch(pdfUrl)
  const blob = await response.blob()
  
  // Generate filename from file or date
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `merged-${new Date().toISOString().split('T')[0]}.pdf`
  a.click()
  
  URL.revokeObjectURL(url)
}

<Button onClick={downloadPDF}>Download Merged PDF</Button>
```

---

### 6. Add Page Count Indicator

**Feature**: Show total number of pages in merged PDF

```typescript
// Would need to extract from iframe or use pdf-lib to count
const totalPages = await getPdfPageCount(pdfUrl)

<Typography variant="body2">Pages: {totalPages}</Typography>
```

---

## 🐛 Known Issues

### 1. Fixed Height Limitation

**Issue**: Multi-page PDFs may require scrolling due to fixed 600px height

**Impact**: Users must scroll to see all pages of merged document

**Current State**: Not implemented (requires enhancement)

**Recommendation**: Implement dynamic height based on page count or use browser's native PDF viewer controls which auto-calculate viewport.

---

### 2. No Object URL Cleanup

**Issue**: Object URLs persist in memory until explicitly revoked

**Impact**: Memory leaks with many uploads/downloads

**Current State**: Not implemented

**Recommendation**: Add cleanup logic in App component or Settings:

```typescript
useEffect(() => {
  return () => {
    // Cleanup all object URLs when component unmounts
    const urlsToRevoke = [pdf?.url, output]
    urlsToRevoke.forEach(url => {
      if (url) URL.revokeObjectURL(url)
    })
  }
}, [])
```

---

### 3. No PDF Type Validation

**Issue**: Iframes will try to load any object URL

**Impact**: Non-PDF files may cause browser security warnings or errors

**Recommendation**: Add MIME type checking before creating object URL:

```typescript
const isPdfFile = (file: File): boolean => {
  return file.type === 'application/pdf' || 
         file.name.toLowerCase().endsWith('.pdf')
}
```

---

## 📊 Component Metrics

| Metric | Value | Notes |
|--------|-------|-------|
| Lines of Code | 10 (including export) | Concise implementation |
| Dependencies | None (MUI only via Paper/Grid in App) | Pure React component |
| Props Count | 1 | Single optional prop |
| Complexity | Low | Simple conditional rendering |

---

## 🔗 Related Components

### Upstream Components

- **Settings**: Writes to outputPDFAtom that this component reads
- **App**: Orchestrates Settings and PDFPreview in grid layout

### Downstream/Related

- **loadPdf**: Creates object URLs for both input and output PDFs
- **generateMarkers**: Generates merged PDF URL stored in atom

---

## 📝 Best Practices Followed

✅ **Simple & Focused** - Component has single responsibility: display PDF  
✅ **Type Safety** - Props interface explicitly typed  
✅ **Fallback Handling** - Shows placeholder when no PDF loaded  
✅ **Accessibility** - Includes title attribute for screen readers  
✅ **Responsive** - Width adapts to container  

---

## 🔄 Future Iterations

### Version 0.0.1+ Enhancements

| Enhancement | Priority | Estimated Effort |
|-------------|----------|------------------|
| Add download button | High | Low (~20 lines) |
| Make height responsive | Medium | Low (~5 lines) |
| Add page navigation | Medium | Medium (~30 lines) |
| Add loading indicator | High | Low (~10 lines) |
| Cleanup object URLs | High | Low (~10 lines) |

---

## 📚 Code Examples

### Usage from Parent Component

```typescript
// App.tsx or parent component
<PDFPreview 
  pdfUrl={output || mainPDF?.url}
/>

// With additional props (future version)
<PDFPreview 
  pdfUrl={output || mainPDF?.url}
  onDownload={handleDownload}
  onPageChange={handlePageChange}
/>
```

### Parent Component Integration

```typescript
function App() {
  const [mainPdf] = useMainPDFAtom()
  const [output] = useOutputPDFAtom()
  
  return (
    <Paper>
      <Grid container spacing={2}>
        <Grid size={6}>
          <Settings />
        </Grid>
        
        <Grid size={6}>
          {/* Fallback: output if exists, otherwise main PDF */}
          <PDFPreview pdfUrl={output || mainPdf?.url} />
          
          {/* Optional: Add download button below preview */}
          {output && (
            <Box sx={{ mt: 2 }}>
              <Button onClick={() => window.open(output, '_blank')}>
                Open in new tab
              </Button>
            </Box>
          )}
        </Grid>
      </Grid>
    </Paper>
  )
}
```

---

## 🧠 Design Pattern: Optional Prop with Fallback

The component uses a common React pattern for optional props:

```typescript
function Component({ optionalProp }: { optionalProp?: Type }) {
  if (!optionalProp) {
    // Render empty state or default content
    return <EmptyState />
  }
  
  // Render main content
  return <MainContent data={optionalProp} />
}
```

This pattern allows:
- Graceful degradation (works even when prop missing)
- Clear distinction between loaded and empty states
- Flexible component usage across different contexts

---

*Last updated: October 2026*  
*Project: Cricut Markers v0.0.0*

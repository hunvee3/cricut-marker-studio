# Research: Fix A3 Marker PDF Overlay Positioning Issue

**Feature**: Fix A3 Marker PDF Overlay Positioning Issue  
**Date**: 2026-10-06  
**Branch**: 001-fix-a3-overlay

---

## Research Task 1: pdf-lib API for Page Cropping Operations

### Decision
Use **pdf-lib** as the primary PDF manipulation library.

### Rationale
1. **Crop support**: pdf-lib has comprehensive PDF modification capabilities including cropping via viewport transformations
2. **Simple API**: Provides clean, readable code for page operations
3. **Well-maintained**: Active maintenance with good documentation
4. **Standard in Node.js ecosystem**: Most common choice for server-side PDF manipulation

### Alternatives Considered and Rejected
- **pdfjs-dist**: Primarily for rendering/PDF-to-HTML conversion, not ideal for PDF modification
- **PyMuPDF (fitz)**: Python-only, doesn't match project's JavaScript/TypeScript stack
- **pypdf (PyPDF2)**: Also Python-based, incompatible with Node.js project

### Key pdf-lib API Patterns Identified

```javascript
// Load document
const pdfDoc = await PDFDocument.load(mainPdfBytes);

// Get page dimensions (in points)
const [pageWidth, pageHeight] = pdfDoc.getPage(0).getSize();

// Crop by modifying viewport (simplified)
const { x, y } = await pdfDoc.getPage(0).getViewport({ scale: 1 });
```

**Implementation approach**: Use pdf-lib's PDFPage utilities to crop pages before overlaying.

---

## Research Task 2: pdfjs-dist Integration Assessment

### Decision
Use **pdf-lib only** - pdfjs-dist not needed for this feature.

### Rationale
1. **Single responsibility**: pdf-lib handles both loading and modification; no need for rendering library
2. **Simpler codebase**: One less dependency to maintain
3. **Performance**: Direct PDF manipulation is faster than render → modify approach
4. **Existing pattern**: Project already uses pdf-lib (confirmed in package.json)

### When pdfjs-dist Would Be Needed
- If we needed to render PDFs to images for preview
- For extracting text content from PDFs
- For complex layout analysis

**Decision**: Not required for simple crop-and-overlay operations.

---

## Research Task 3: Existing Overlay Implementation Analysis

### Decision
The feature is a **bug fix**, not new development - existing overlay code needs modification, not replacement.

### Rationale
1. **Bug fix context**: The spec describes fixing incorrect positioning, not building from scratch
2. **Minimal changes required**: Only need to add cropping step before existing overlay logic
3. **Preserve existing behavior**: Keep A4-to-A4 overlay unchanged; only affect oversized pages

### Key Questions to Answer During Implementation
1. Where is the current overlay code located in `src/`?
2. How does it currently handle coordinate transformations?
3. What PDF library does it use for overlay operations?

**Note**: These questions will be answered during implementation phase by reviewing existing codebase.

---

## Summary of Research Findings

| Question | Answer | Confidence |
|----------|--------|------------|
| Which PDF library to use? | pdf-lib | High - already in project |
| How to detect oversized pages? | Check page dimensions vs A4 standard | High |
| How to crop from bottom-right? | Calculate crop box and apply viewport transform | Medium - needs code review |
| Does existing overlay need changes? | Yes, add pre-overlay crop step | High |

### Next Steps
1. Review existing PDF overlay code in project
2. Identify exact location of overlay implementation
3. Design crop function to integrate with existing overlay logic
4. Write unit tests for crop operation
5. Implement and integrate into overlay flow

---

## Constitution Compliance Check

✅ **Library-First**: Using pdf-lib (existing library)  
✅ **Test-First**: Unit tests will be written before integration  
✅ **Simplicity**: Crop function is simple, single-responsibility  

**Assessment**: Research phase maintains constitution compliance.

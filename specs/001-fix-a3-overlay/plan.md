# Implementation Plan: Fix A3 Marker PDF Overlay Positioning Issue

**Branch**: `001-fix-a3-overlay` | **Date**: 2026-10-06 | **Spec**: [spec.md](../001-fix-a3-overlay/spec.md)

**Input**: Feature specification from `/specs/001-fix-a3-overlay/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

**Primary Requirement**: Crop oversized marker PDF pages (A3+) to A4 dimensions before overlaying them onto the main A4 PDF, ensuring correct positioning from top-left origin (0,0).

**Technical Approach**: Use pdf-lib and/or pdfjs-dist to:
1. Read marker PDF page dimensions
2. Detect if page exceeds A4 size
3. Crop excess content from bottom-right only
4. Maintain aspect ratio using larger dimension's scaling factor
5. Overlay cropped page with origin at top-left corner of A4

## Technical Context

**Language/Version**: JavaScript/TypeScript (inferred from package.json structure)

**Primary Dependencies**: pdf-lib, pdfjs-dist (specified in clarifications)

**Storage**: N/A (file-based PDF operations)

**Testing**: Jest/Mocha (standard for Node.js projects)

**Target Platform**: Desktop/web application running on Node.js

**Project Type**: Library/tool (PDF manipulation utility)

**Performance Goals**: < 5 seconds per page for standard resolution PDFs

**Constraints**: 
- Crop only (no resizing/downsampling)
- Top-left origin positioning
- Maintain original resolution within crop area

**Scale/Scope**: Single feature - fix overlay positioning bug for oversized marker pages

## Constitution Check

*GATE: Must pass before Phase 0 research.*

✅ **Library-First**: Using existing PDF libraries (pdf-lib, pdfjs-dist)  
✅ **Test-First**: Will implement tests for crop functionality  
✅ **Simplicity**: Crop operation is straightforward - no over-engineering needed  

**Assessment**: Constitution gates PASSED. Proceed to Phase 0.

## Project Structure

### Documentation (this feature)

```text
specs/001-fix-a3-overlay/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/           # Phase 1 output (/speckit-plan command)
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
# Assuming single project structure for PDF utility tool
src/
├── pdf-overlay-service.js    # Main overlay service
├── page-detector.js          # Page dimension detection
└── crop-operations.js        # Crop and resize utilities

tests/
├── unit/
│   ├── page-detection.test.js
│   └── crop-operation.test.js
└── integration/
    └── pdf-overlay-integration.test.js
```

**Structure Decision**: Simple utility structure with separation of concerns for PDF operations.

## Complexity Tracking

> **No complexity needed - Constitution Check has no violations**

This is a straightforward bug fix requiring minimal architectural complexity.

---

## Phase 0: Outline & Research

### Research Tasks to Complete

1. **Research pdf-lib API for page cropping operations**
   - How to detect page dimensions
   - How to crop PDF pages programmatically
   - Best practices for preserving quality

2. **Research pdfjs-dist integration (if needed)**
   - When to use pdfjs-dist vs pdf-lib
   - Rendering considerations for overlay operations

3. **Research existing overlay implementation**
   - Current codebase approach to PDF overlaying
   - Coordinate system conventions used
   - Origin point calculations in existing code

### Research Findings Summary

*To be completed during Phase 0 execution*

## Phase 1: Design & Contracts

### Data Model Design

**Entities**:
- **Page**: { width, height, pageNumber, sourcePDF, isOversized, cropDimensions }
- **OverlayOperation**: { mainPDFPath, markerPDFPath, originPoint, cropFactor, status }

**Relationships**: OverlayOperation references multiple Page entities

**Validation Rules**:
- Page dimensions must be positive numbers
- Crop factor ≤ 1.0 for cropping operations
- Origin point must be (0, 0) for top-left positioning

### Interface Contracts

*No external interfaces - internal utility library*

### Quickstart Validation Guide

To validate the implementation:

**Prerequisites**:
- Node.js >= 18
- pdf-lib and pdfjs-dist installed in project

**Setup Commands**:
```bash
npm install pdf-lib pdfjs-dist
npx jest tests/unit/page-detection.test.js
```

**Test Scenarios**:
1. Load A4 main PDF
2. Load A3 marker PDF
3. Run crop operation on oversized pages
4. Overlay cropped markers onto main document
5. Verify positioning from top-left corner

**Expected Outcomes**:
- A3 marker pages correctly fit within A4 bounds
- Content positioned from top-left (0,0)
- No quality degradation within crop area
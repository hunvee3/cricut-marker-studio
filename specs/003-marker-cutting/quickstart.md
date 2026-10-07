# Quickstart: Enable Cut Regions on Marker Overlay

**Feature**: `003-marker-cutting`  
**Date**: 2026-10-06

## Prerequisites

- Node.js 18+
- Repo dependencies installed (`npm install`)
- Sample main PDF (A4) and marker PDF (any size)

## Setup

```bash
npm install
npm run dev
```

Open the app URL from Vite.

## Validation scenarios

### V1 — Toggle gates cutting

1. Load main + marker PDFs; wait for overlay preview.
2. Leave **Enable cut** off; drag on the preview → no red rectangles.
3. Turn **Enable cut** on; drag a rectangle → red translucent guide appears.
4. Turn **Enable cut** off → guides may remain visually or stay in state; new drags must not add regions.
5. Generate with cut off → PDF matches pre-cut behavior (full marker paint, no holes).

**Pass**: Drawing only when enabled; Generate ignores regions when disabled.

### V2 — Clear hole (not white)

1. Enable cut; draw a rectangle over a region where marker ink overlaps main content.
2. Generate; open the new-tab PDF.
3. Inspect the cut area: main page content is visible through the hole (not a white box).

**Pass**: Transparent hole; main content shows through.

### V3 — WYSIWYG with delta

1. Enable cut; draw one rectangle.
2. Focus preview; move marker with arrow keys.
3. Confirm guides stay fixed on the page while the marker moves under them.
4. Generate; compare hole position/size to preview guides (same page location).

**Pass**: Final holes match guide positions; marker content under those windows matches preview.

### V4 — Clear all and file reset

1. Draw two rectangles; click **Clear all** → no guides / empty set.
2. Draw again; replace main or marker file → regions cleared.

**Pass**: Clear all and file replace empty the region set (see [data-model.md](./data-model.md)).

### V5 — Overlap union

1. Draw two overlapping rectangles.
2. Generate → single combined hole (union), not double-opaque fill.

**Pass**: Even-odd / union hole behavior per [contracts/marker-cut-contract.md](./contracts/marker-cut-contract.md).

## References

- Entities: [data-model.md](./data-model.md)
- UI / Generate contract: [contracts/marker-cut-contract.md](./contracts/marker-cut-contract.md)
- Decisions: [research.md](./research.md)

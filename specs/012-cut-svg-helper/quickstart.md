# Quickstart Validation: Card Cut SVG Helper

**Feature**: `012-cut-svg-helper`  
**Date**: 2026-12-31

## Prerequisites

- `npm install`
- A browser that can download files

See [data-model.md](./data-model.md) and [contracts/cut-svg-helper-contract.md](./contracts/cut-svg-helper-contract.md).

## Setup

```bash
npm install
npm run dev
```

Open the Vite URL (typically `http://localhost:5173`). Use the Cards tab.

Also run:

```bash
npm run lint
npm run build
```

## Validation scenarios

### V1 — Download matches the first-sheet grid (US1)

1. Set a known card size, for example poker 63.5 × 88.9 mm, with a visible gap such as 2 mm horizontal and 3 mm vertical.
2. Open Cut marks.
3. Confirm a download action, a radius control, and a size note are visible.
4. Download the SVG and open it.
5. Confirm one black filled rectangle per first-sheet slot, trim size, and gaps matching the layout.
6. Confirm the canvas is a tight box around the grid, with no sheet margin.

**Pass**: Rectangle count, size, spacing, and canvas match the first-sheet grid.

### V2 — Empty slots still appear (US1)

1. Leave some first-sheet slots without card images.
2. Download the SVG.

**Pass**: Empty slots still have rectangles, and the canvas does not shrink.

### V3 — Corner radius (US2)

1. Confirm the radius starts at 0 mm.
2. Set a radius such as 3 mm and download.
3. Confirm every rectangle has rounded corners of that radius.
4. Confirm rectangle size, position, and canvas size match the 0 mm download.
5. Open the radius help mark and confirm the explanation mentions every card shape.

**Pass**: Radius changes corners only.

### V4 — Size note (US3)

1. Read the size note before download.
2. For a regular grid, confirm width = card widths + horizontal gaps, and height = card heights + vertical gaps.
3. Download and confirm the SVG `width` / `height` match the note.
4. Change only the radius, then only the margin. Confirm the note stays the same.

**Pass**: Note and file agree, and both ignore radius and margin.

### V5 — Layout changes (US4)

1. Change card size or gap and download again. Confirm the new SVG matches the new grid.
2. Switch to gutterfold. Confirm front and mirrored lower-half slots are present.
3. Switch to stacked. Confirm one rectangle whose canvas size equals the card size.
4. Switch to advanced. Confirm each custom slot keeps its own size and relative position.
5. Add enough cards to need a second sheet. Confirm the SVG still shows only the first-sheet grid.

**Pass**: Each layout mode matches the first-sheet slots; later sheets do not enlarge the file.

### V6 — Empty layout and language

1. Force a layout with no slots if possible (for example gutterfold that cannot fit). Confirm download is disabled and an empty-grid message appears.
2. Switch the interface to Spanish. Confirm helper labels, the size note, help text, and the empty message are in Spanish.
3. Set cut-mark style to None. Confirm the helper is still available.

**Pass**: Empty state, localization, and None style behave as specified.

## Expected checks

- `npm run lint` passes
- `npm run build` passes
- Downloaded file name is `card-cut-grid.svg`
- Printed card PDF and cut marks are unchanged by the helper

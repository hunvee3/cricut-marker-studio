# Quickstart Validation: Image Cutter

**Feature**: `013-image-cutter`  
**Date**: 2026-12-31

## Prerequisites

- `npm install`
- A PNG or JPEG sheet image. Prefer a file whose pixel size and DPI make a known millimetre size.
- A browser that can download files

See [data-model.md](./data-model.md) and [contracts/image-cutter-contract.md](./contracts/image-cutter-contract.md).

## Setup

```bash
npm install
npm run dev
```

Open the Vite URL. Use the Cards tab.

Also run:

```bash
npm run lint
npm run build
```

## Validation scenarios

### V1 — Regular grid cut (US1)

1. Open Cards and confirm an Image cutter tab is present.
2. Open Image cutter, load a PNG, and set a cell size, gaps, and margins that fit a known number of cells.
3. Click Cut and choose ZIP only.
4. Open the ZIP and confirm one PNG per cell, names `cut-r1-c1.png` and so on, and piece size matching the cell within 0.2 mm.
5. Confirm margin and gap bands are not in the pieces.
6. Repeat with a JPEG source and confirm JPEG pieces.

**Pass**: ZIP count, names, type, and sizes match the grid. Deck stays unchanged after ZIP only.

### V2 — Destination choice (US1)

1. Cut again and choose Cards deck only. Confirm fronts were appended in reading order and no ZIP downloaded.
2. Cut again and choose both. Confirm ZIP and deck fronts.
3. Cut again and cancel. Confirm no ZIP, deck unchanged, and the choice can be made again without cutting twice.

**Pass**: Each destination choice does only what it says.

### V3 — Preview zoom, pan, and live grid (US2)

1. Load an image and confirm cut lines overlay the image.
2. Change cell size, horizontal gap, vertical gap, and one unlocked margin. Confirm the lines move immediately.
3. Zoom and pan. Confirm lines stay aligned with the image.
4. With no image, confirm the empty state and that Cut is unavailable.

**Pass**: Preview follows the grid and remains aligned while zooming and panning.

### V4 — Margin lock (US1)

1. Leave the lock on and change one margin. Confirm all four margins match.
2. Unlock and change only the left margin. Confirm the other sides stay put.
3. Turn the lock back on. Confirm all four margins become the top margin.

**Pass**: Lock and unlock match SC-008.

### V5 — Line add, move, delete (US3)

1. Add a horizontal line and a vertical line. Confirm both appear on the preview.
2. Drag each line. Confirm a horizontal line moves only up and down, a vertical line only left and right, and neither leaves the image.
3. Delete a line. Confirm neighboring cells join.
4. Cut and confirm the pieces match the edited preview.
5. Change cell size and confirm the regular grid returns, replacing line edits.

**Pass**: Edited cuts match the preview; a settings change rebuilds the regular grid.

### V6 — Project save and open (US4)

1. Load an image, change the grid, unlock margins, move a line, and save the project.
2. Start a new project and confirm the cutter is empty with default settings and the lock on.
3. Open the saved project and confirm the image, settings, lock, and lines return.
4. Confirm Cards deck, Booklet, and Markers data still restore.

**Pass**: Cutter state round-trips with the project.

### V7 — Errors and language (edge cases)

1. Choose a WEBP or PDF. Confirm it is rejected and any loaded image stays.
2. Set sizes that fit no complete cell. Confirm Cut is unavailable and a message is shown.
3. Switch to Spanish and confirm Image cutter labels, help, and errors are translated.

**Pass**: Invalid files and empty grids are refused; Spanish labels appear.

## Done

The feature is ready when V1–V7 pass, and `npm run lint` plus `npm run build` succeed.

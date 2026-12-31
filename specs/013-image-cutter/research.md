# Research: Image Cutter

**Feature**: `013-image-cutter`  
**Date**: 2026-12-31

All Technical Context items are known from the existing Cards workspace. Decisions below close remaining design choices, including the two low-impact items deferred from clarification.

## 1. Cards section placement

**Decision**: Add an Image cutter tab to `CardsSettings`, next to Size, Print, Cut marks, and Alignment. The tab opens the same kind of floating `AppDialog`. Use a large dialog like Size: controls on the left, zoomable preview on the right.

**Rationale**: Spec FR-001 and the assumption that the cutter is a Cards configuration section. The existing tabs already open movable windows without a blocking backdrop.

**Alternatives considered**:
- A fifth workspace tab beside Cards / Booklet / Markers — rejected; the user asked for a sub tab in Cards.
- An inline panel on the deck — rejected; other Cards configuration already lives in section windows.

## 2. Units and print resolution

**Decision**: All cutter size fields are millimetres. Convert with `px = mm * dpi / 25.4`. Read DPI from the file:
- PNG `pHYs` chunk, pixels per metre converted to DPI
- JPEG JFIF density, or EXIF resolution when JFIF is absent
- If no usable resolution is stored, use 300 DPI

Keep the source bytes unchanged. Conversion is only for grid placement and cropping.

**Rationale**: Clarification: millimetres, image resolution when present, otherwise 300 DPI. The rest of Cards already uses millimetres.

**Alternatives considered**:
- Pixel inputs — rejected by clarification.
- Always 300 DPI — rejected; many print PNGs store a real resolution.
- New image-parsing package — rejected; PNG and JPEG headers can be read from the file bytes.

## 3. Regular grid geometry

**Decision**: Default cell size is poker `63.5 × 88.9` mm. Default gaps and margins are `0`. Margin lock starts on.

Place cells from the top-left:
- first column starts at `marginLeftMm`
- first row starts at `marginTopMm`
- next column starts after `cellWidthMm + gapXMm`
- next row starts after `cellHeightMm + gapYMm`
- stop before a cell would cross `imageWidthMm - marginRightMm` or `imageHeightMm - marginBottomMm`

Only complete cells are kept. Leftover strips on the right or bottom are discarded. Convert millimetre edges to pixels with rounding to the nearest pixel, then crop those pixel rectangles.

**Rationale**: FR-005, leftover-strip edge case, and the poker default already used by Cards. Nearest-pixel crop keeps SC-002 within 0.2 mm at 300 DPI (one pixel is about 0.085 mm).

**Alternatives considered**:
- Fit as many cells as possible by shrinking the last cell — rejected; spec exports complete cells only.
- Floor pixel edges — acceptable, but nearest rounding tracks the millimetre size more closely.

## 4. Cut lines after the regular grid

**Decision**: The regular grid is stored as cell rectangles. Preview lines are the four edges of those cells. After the user adds, moves, or deletes a line:
- Horizontal and vertical cuts are stored as sorted pixel positions
- Consecutive cuts, plus the inner edges of the four margins, form bands
- A band is a cell when it was a cell in the last regular grid or was created by splitting a cell
- A band is a gap when it lies between two neighboring cells and matches the current gap behavior
- Adding a line splits the cells it crosses into two cells with no extra gap on that split
- Moving a line moves every cell edge that sits on that line
- Deleting a line merges the two neighboring bands on either side of that line
- Changing cell size, either gap, any margin, or the margin lock rebuilds the regular grid and discards line edits

**Rationale**: Clarification: one combined grid, not two modes. This also settles the deferred gap-after-edit question: gaps exist only while the regular grid, or a moved gap edge, still defines them. A newly added line is a simple split.

**Alternatives considered**:
- Lines only, no cell list — harder to keep gap bands out of the ZIP.
- Two modes — rejected by clarification.

## 5. Preview zoom, pan, and line editing

**Decision**: Reuse the Cards sheet preview pattern: zoom controls, wheel zoom, and drag-to-pan. Draw the source image and overlay lines in one transformed layer so they stay aligned. Line drag uses pointer capture. Horizontal lines move only in Y; vertical lines move only in X; both clamp to the image. Selected line can be deleted with a Delete control. Add horizontal and Add vertical place a new line through the current view center, clamped to the image.

**Rationale**: FR-006 through FR-011. Cards sheet preview already has zoom and pan. Help marks go on inputs and the lock, not on Cut, ZIP, Add, or Delete buttons.

**Alternatives considered**:
- CSS-only zoom without pan — rejected by the spec.
- Freehand cut shapes — out of scope; cuts are axis-aligned lines only.

## 6. Cropping and piece files

**Decision**: Decode the source with the browser image APIs, draw each cell rectangle onto a canvas, and export `image/png` or `image/jpeg` to match the source type. File names: `cut-r{row}-c{col}.png` or `.jpg`, 1-based, reading order from the top-left.

**Rationale**: FR-014 and FR-015. Canvas crop keeps the work client-side with no new package.

**Alternatives considered**:
- Always PNG — rejected; spec keeps the source type.
- pdf-lib — not needed for raster crops.

## 7. ZIP download

**Decision**: Pack pieces with the existing `zipStore` helper and download `image-cutter.zip`.

**Rationale**: The app already writes ZIP bytes for older project files. No new dependency.

**Alternatives considered**:
- Add JSZip — rejected; `zipStore` is already in the repo.
- Download pieces one by one — rejected; spec requires one ZIP.

## 8. After-cut destination

**Decision**: After a successful cut, keep the piece files in memory and open a small choice dialog: ZIP only, Cards deck only, both, or cancel. Deck import appends fronts with `importCardFronts` in reading order. Cancel leaves the pieces available so the user can choose again without cutting twice.

**Rationale**: Clarification and the cancel edge case. Existing front import already creates deck items with copies = 1.

**Alternatives considered**:
- ZIP only — rejected by clarification.
- Always add to the deck — rejected by clarification.

## 9. Project persistence

**Decision**: Keep project version 2. Add an optional `cutter` object on the project manifest and, when a source image is loaded, a `cutter.png` or `cutter.jpg` archive entry. Older projects without `cutter` open with default cutter settings. New project clears the cutter. Zoom and pan stay session-only.

**Rationale**: FR-020 and FR-021. Optional fields keep old files readable without a version bump.

**Alternatives considered**:
- Session-only cutter — rejected; spec requires save/open.
- Bump to version 3 — unnecessary if the new field is optional.

## 10. Source image accept list

**Decision**: Cutter file input accepts PNG and JPEG only (`.png`, `.jpg`, `.jpeg`). WEBP stays valid for the Cards deck and is rejected by the cutter.

**Rationale**: FR-002 and FR-017.

**Alternatives considered**:
- Reuse `CARD_IMAGE_ACCEPT` — rejected; that list includes WEBP.

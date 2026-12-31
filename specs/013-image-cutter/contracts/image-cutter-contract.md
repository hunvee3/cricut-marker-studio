# Contract: Image Cutter

**Feature**: `013-image-cutter`  
**Date**: 2026-12-31

## 1. Cards section

| Item | Rule |
|------|------|
| Tab | New Image cutter tab among the Cards configuration tabs |
| Window | Floating Cards configuration window, large enough for controls and preview |
| Help | Help marks on cell size, gaps, margins, and the margin lock. No help marks on the tab, Cut, ZIP, Add line, or Delete line buttons |

## 2. Source image

| Input | Rule |
|-------|------|
| Accept | PNG and JPEG only |
| Reject | Any other type, including WEBP; keep the previous image if one is loaded |
| DPI | File resolution when present, otherwise 300 |

## 3. Regular grid

Inputs: source pixel size, DPI, cell width/height mm, gap X/Y mm, four margins mm.

Rules:
1. Convert millimetres with `px = mm * dpi / 25.4`, then round to the nearest pixel.
2. First cell origin is `(marginLeftPx, marginTopPx)`.
3. Column step is `cellWidthPx + gapXPx`. Row step is `cellHeightPx + gapYPx`.
4. A cell is kept only if it fits entirely before the right and bottom margins.
5. Gap bands and margin bands are not cells.
6. If no cell fits, Cut is disabled and the empty-grid message is shown.

## 4. Preview

| Action | Result |
|--------|--------|
| Load image | Show the image and current cell-edge lines |
| Change size, gap, margin, or lock | Rebuild the regular grid and replace line edits |
| Zoom / pan | Image and lines stay aligned |
| Add horizontal / vertical line | New line through the view center, clamped to the image |
| Drag line | Horizontal line moves in Y only; vertical line moves in X only; stays on the image |
| Delete selected line | Neighboring bands merge across that cut |

## 5. Cut and destination

| Step | Rule |
|------|------|
| Cut | One piece per current cell, source MIME type preserved |
| Names | `cut-r{row}-c{col}` plus `.png` or `.jpg` |
| After cut | Ask ZIP only, Cards deck only, both, or cancel |
| ZIP | Download `image-cutter.zip` containing every piece |
| Deck | Append each piece as a front with `importCardFronts`, reading order |
| Both | ZIP download and deck append |
| Cancel | No download, deck unchanged, pieces remain available |

## 6. Project file

Optional `cutter` field on the version 2 manifest:

```text
cutter: {
  settings: { cellWidthMm, cellHeightMm, gapXMm, gapYMm, marginTopMm, marginRightMm, marginBottomMm, marginLeftMm, marginsLocked },
  lines: [{ id, orientation, positionPx, kind }],
  cells: [{ row, col, xPx, yPx, widthPx, heightPx }],
  source: { fileName, mimeType, entry } | null
}
```

Archive entry when a source is loaded: `cutter.png` or `cutter.jpg`.

Open without `cutter`: default settings, no source image. New project: clear cutter state.

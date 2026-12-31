# Data Model: Image Cutter

**Feature**: `013-image-cutter`  
**Date**: 2026-12-31

## CutterSourceImage

The PNG or JPEG loaded into the cutter.

| Field | Type | Notes |
|-------|------|--------|
| `file` | File | Original bytes |
| `url` | string | Object URL for preview |
| `fileName` | string | Original name |
| `mimeType` | `'image/png' \| 'image/jpeg'` | WEBP and other types rejected |
| `pixelWidth` | number | Natural width |
| `pixelHeight` | number | Natural height |
| `dpi` | number | From file metadata, otherwise 300 |

Validation: file must decode as PNG or JPEG. Missing DPI uses 300.

Relationships: one source image belongs to one cutter session. Project save stores the file as `cutter.png` or `cutter.jpg`.

## CutterSettings

User-facing millimetre controls.

| Field | Type | Notes |
|-------|------|--------|
| `cellWidthMm` | number | Default 63.5; must be > 0 |
| `cellHeightMm` | number | Default 88.9; must be > 0 |
| `gapXMm` | number | Default 0; >= 0 |
| `gapYMm` | number | Default 0; >= 0 |
| `marginTopMm` | number | Default 0; >= 0 |
| `marginRightMm` | number | Default 0; >= 0 |
| `marginBottomMm` | number | Default 0; >= 0 |
| `marginLeftMm` | number | Default 0; >= 0 |
| `marginsLocked` | boolean | Default true |

Validation: empty, negative, or non-numeric input keeps the last valid value. When `marginsLocked` is true, changing any margin copies that value to all four sides. Turning the lock on sets all four margins to the current top margin.

## CutLine

One overlay cut on the preview.

| Field | Type | Notes |
|-------|------|--------|
| `id` | string | Stable within the session |
| `orientation` | `'horizontal' \| 'vertical'` | Horizontal lines move only vertically |
| `positionPx` | number | Distance from the image top or left |
| `kind` | `'cell-edge' \| 'gap-edge' \| 'added'` | Regular-grid rebuild replaces all lines |

Validation: `0 <= positionPx <=` image width or height. Two lines of the same orientation may share a position; a cut treats them as one.

## CutterCell

One rectangle that becomes an output piece.

| Field | Type | Notes |
|-------|------|--------|
| `row` | number | 1-based, top to bottom |
| `col` | number | 1-based, left to right |
| `xPx` | number | Left crop edge |
| `yPx` | number | Top crop edge |
| `widthPx` | number | Crop width |
| `heightPx` | number | Crop height |

Validation: width and height must be at least 1 pixel. Margin bands and gap bands are not cells.

State:
- Regular rebuild from settings + source image
- Line add/move/delete updates cells
- Settings or lock change rebuilds the regular grid

## CutPiece

One cropped image produced by Cut.

| Field | Type | Notes |
|-------|------|--------|
| `file` | File | PNG or JPEG matching the source |
| `fileName` | string | `cut-r{row}-c{col}.png` or `.jpg` |
| `row` | number | From the cell |
| `col` | number | From the cell |

Relationships: many pieces from one cut. Held until the user chooses ZIP, deck, both, or later chooses again after cancel.

## CutterProjectState

Optional project payload.

| Field | Type | Notes |
|-------|------|--------|
| `settings` | CutterSettings | Saved millimetre values and lock |
| `lines` | CutLine[] | Current cuts after edits |
| `cells` | CutterCell[] | Current cells |
| `source` | `{ fileName, mimeType, entry } \| null` | Archive entry `cutter.png` or `cutter.jpg` |

Older projects omit `cutter`. Open then uses defaults and no source image. New project clears this state.

## PreviewSession

Computed, not stored.

| Field | Type | Notes |
|-------|------|--------|
| `zoom` | number | Viewing aid only |
| `pan` | `{ x, y }` | Viewing aid only |
| `selectedLineId` | string \| null | For delete |

Not written to the project file.

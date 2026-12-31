# Data Model: Card Cut SVG Helper

**Feature**: `012-cut-svg-helper`  
**Date**: 2026-12-31

## CardSlot

Existing first-sheet trim rectangle from `computeCardsLayout`. Not stored by this feature.

| Field | Type | Notes |
|-------|------|--------|
| `xMm` | number | Left edge on the A4 sheet |
| `yMm` | number | Top edge on the A4 sheet |
| `widthMm` | number | Finished trim width |
| `heightMm` | number | Finished trim height |

Validation: width and height must be greater than 0. Empty layout → no slots.

Relationships: many slots belong to one first-sheet page. Later sheets reuse the same slots and are ignored.

## CutGridBounds

Computed, not stored.

| Field | Type | Notes |
|-------|------|--------|
| `originXMm` | number | Minimum slot `xMm` |
| `originYMm` | number | Minimum slot `yMm` |
| `widthMm` | number | Maximum right edge minus `originXMm` |
| `heightMm` | number | Maximum bottom edge minus `originYMm` |

Validation: if there are no slots, bounds are absent and download is disabled.

For a regular grid, `widthMm = cols * cardWidth + (cols - 1) * gapX` and `heightMm = rows * cardHeight + (rows - 1) * gapY`. Bleed and margin are not included.

## CutGridRect

One SVG rectangle after translation into the tight box.

| Field | Type | Notes |
|-------|------|--------|
| `xMm` | number | `slot.xMm - originXMm` |
| `yMm` | number | `slot.yMm - originYMm` |
| `widthMm` | number | Same as slot trim width |
| `heightMm` | number | Same as slot trim height |
| `radiusMm` | number | Shared corner radius |

Relationships: one rect per first-sheet slot, including empty slots.

## CornerRadius

Session-only helper setting. Not stored in layout atoms or the project file.

| Field | Type | Notes |
|-------|------|--------|
| `radiusMm` | number | Default `0` |

Validation:
- Must be a finite number `>= 0`
- Must be `<= min(widthMm, heightMm) / 2` of the smallest slot
- Invalid input keeps the last valid value
- Changing radius does not change bounds or rect positions

## CutGridDrawing

The downloadable SVG.

| Field | Type | Notes |
|-------|------|--------|
| `widthMm` | number | Same as `CutGridBounds.widthMm` |
| `heightMm` | number | Same as `CutGridBounds.heightMm` |
| `rects` | CutGridRect[] | One per first-sheet slot |
| `fileName` | string | `card-cut-grid.svg` |
| `markup` | string | SVG document text |

State:
- **Ready**: at least one slot; download enabled; size note shows width and height
- **Empty**: no slots; download disabled; empty-grid message shown

## Layout inputs

Read-only from existing Cards state:

| Input | Source | Used for |
|-------|--------|----------|
| Size, gaps, margin, layout mode, cut marks | `cardsLayoutAtom` | Slot computation; cut-mark style does not affect the SVG |
| Advanced slots | `cardsAdvancedSlotsAtom` | Advanced layout only |
| Deck images | `cardsDeckAtom` | Not used for geometry |

Margin is an input to `computeCardsLayout` but drops out of the tight box.

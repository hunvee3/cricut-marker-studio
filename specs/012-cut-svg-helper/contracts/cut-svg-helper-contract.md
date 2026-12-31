# Contract: Card Cut SVG Helper

**Feature**: `012-cut-svg-helper`  
**Date**: 2026-12-31

## 1. Geometry helper

### Inputs

| Input | Source |
|-------|--------|
| Layout settings | current `CardsLayoutSettings` |
| Advanced slots | current advanced slot list when layout mode is advanced |
| Corner radius | session radius in millimetres |

Deck contents, cut-mark style, cut-mark color, bleed, and later sheets are ignored.

### Output

| Field | Rule |
|-------|------|
| `slots` | First-sheet trim rectangles from `computeCardsLayout` |
| `bounds` | Tight box around those trim rectangles |
| `rects` | Each slot translated by subtracting the box origin |
| `svg` | One SVG document, or none when `slots` is empty |

### Geometry rules

1. Rectangle width and height equal the slot trim size.
2. Neighboring rectangles keep the same relative centers as the slots.
3. Horizontal and vertical gaps between regular-grid rectangles equal `gapXMm` and `gapYMm`.
4. Canvas width and height equal the tight box. Margins are not included.
5. Every first-sheet slot produces a rectangle, including empty slots.
6. Radius is applied equally as `rx` and `ry`. Radius `0` yields square corners.
7. Fill is black. No stroke is required. No background rectangle is drawn.
8. Changing only margin or radius does not change rectangle positions inside the tight box. Changing radius does not change canvas size.

## 2. SVG document

```text
<svg xmlns="http://www.w3.org/2000/svg"
     width="{widthMm}mm"
     height="{heightMm}mm"
     viewBox="0 0 {widthMm} {heightMm}">
  <rect x="..." y="..." width="..." height="..." rx="{radiusMm}" ry="{radiusMm}" fill="#000000" />
  ...
</svg>
```

Download file name: `card-cut-grid.svg`.

## 3. UI — Cut marks window

### Controls

| Control | Behavior |
|---------|----------|
| Corner radius | Numeric millimetres; default `0`; help mark on the field |
| Size note | Shows full SVG width and height in mm; updates with layout |
| Download | Saves `card-cut-grid.svg`; no help mark |
| Empty-grid message | Shown when there are no slots; download disabled |

### Availability

| Condition | Result |
|-----------|--------|
| Cut-mark style is None | Helper remains available |
| Layout has slots | Download enabled |
| Layout has no slots | Download disabled |
| Interface language English or Spanish | Labels, note, help, and empty message follow that language |

### Non-effects

- Printed cut marks and PDF Generate stay unchanged.
- Project save/open does not store the radius.
- Changing radius does not change the size note.

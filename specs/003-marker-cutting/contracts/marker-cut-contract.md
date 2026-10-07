# Contract: Marker Cut Regions

**Feature**: `003-marker-cutting`  
**Date**: 2026-10-06

## 1. Configuration UI

| Control | Behavior |
|---------|----------|
| Enable cut (`Switch`) | Toggles `enableCutAtom` |
| Clear all | Sets `cutRegionsAtom` to `[]` when regions exist |

When Enable cut is off: no new rectangles from pointer; Generate ignores regions.

---

## 2. `cutRegionsAtom`

```ts
type CutRectangle = {
  id: string;
  x: number;      // PDF pts, main page, bottom-left origin
  y: number;
  width: number;  // ≥ 3 when stored
  height: number; // ≥ 3 when stored
};
```

| Event | Mutation |
|-------|----------|
| Valid mouseup drag (Enable cut on) | Append rectangle |
| Clear all | `[]` |
| Main or marker file replaced | `[]` |
| Toggle Enable cut | No change to array |

---

## 3. OverlayPreview drawing

When `enableCut === true` and preview ready:

| Gesture | Result |
|---------|--------|
| mousedown | Start draft from point |
| mousemove | Update draft bounds |
| mouseup | If w,h ≥ 3 pt after clamp to page → commit; else discard |

**Guide style**: red stroke + translucent red fill; marker raster unchanged underneath.

**Keyboard**: Arrow keys still update `offsetAtom` when preview focused.

When `enableCut === false`: pointer drag does not create cuts.

---

## 4. Coordinate conversion

Preview stage = main page 1, scale `displayScale`.

```text
leftPts   = cssLeft / displayScale
topPts    = cssTop / displayScale
widthPts  = cssWidth / displayScale
heightPts = cssHeight / displayScale

x = leftPts
y = mainHeightPts - topPts - heightPts
width = widthPts
height = heightPts
```

Clamp to `[0, mainWidth] × [0, mainHeight]` before commit.

---

## 5. `generateMarkers` cut application

Inputs (extended): `enableCut: boolean`, `cutRegions: CutRectangle[]`.

For each main page, after prepare/placement computed:

```text
if enableCut && cutRegions.length > 0:
  pushGraphicsState
  path: full page rect + each cut rect (page coords)
  clipEvenOdd
  endPath
  drawPage(marker, { x: topLeftX + delta.x, y: topLeftY + delta.y, ... })
  popGraphicsState
else:
  drawPage(...) // existing
```

**Guarantees**:
- Holes are transparent to main content (no white fill).
- WYSIWYG with current delta (clip in main page space).
- Overlapping cuts = union of holes.
- Empty regions or cut disabled → identical to pre-feature behavior.

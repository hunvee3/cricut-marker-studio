# Scale, rotate, and shift backs for duplex alignment

Plan for `feature/cards-duplex-align`. Replace the `CardDuplexAlignPanel` stub and add `helpers/applyBackTransform.ts`. Pairing stays in `pairCardFaces`. Preview and Generate consume these helpers later.

## Files

- `src/helpers/applyBackTransform.ts` — clamp helpers, back-image draw rect, long-edge slot-order mirror
- `src/components/organisms/cards/CardDuplexAlignPanel.tsx` — scale, rotation, and offset controls bound to `cardsLayoutAtom`

Do not edit `pairCardFaces.ts`, preview, or PDF generate. Read and write `cardsLayoutAtom`.

## Settings (`cardsLayoutAtom`)

| Field | Rule | Default |
|-------|------|---------|
| `backScale` | finite, clamp `0.5`–`1.5` | `1` |
| `backRotationDeg` | finite degrees | `0` |
| `backOffsetXMm` | finite millimetres | `0` |
| `backOffsetYMm` | finite millimetres | `0` |

Non-finite values fall back to the last committed value (or the default). Scale outside the range clamps to the nearest bound.

## Coordinate system

Slot rectangles use the same top-left millimetre space as `computeCardsLayout`:

- Origin at the top-left of the A4 page
- `+x` to the right
- `+y` down

`applyBackTransform(slot, settings)` scales the slot around its centre, then shifts:

- Positive `backOffsetXMm` moves the back image right
- Positive `backOffsetYMm` moves the back image down

The returned draw rect is the scaled, shifted axis-aligned box. Rotation is returned separately in degrees, clockwise-positive in this Y-down space, and is applied around the draw-rect centre by preview/generate. Identity settings (`scale` 1, rotation 0, offsets 0) return the original slot.

## Long-edge duplex

`pairCardFaces` already expands fronts and backs. It does not reorder slots.

Long-edge duplex flips the sheet left-to-right. A front in the left column prints on the right column of the back page. `mirrorBackSlotsForLongEdge(slots, cols)` reverses columns within each row of a row-major slot list so preview/generate can zip faces in deck order onto the mirrored back slots.

Incomplete last rows reverse only the slots that exist in that row. `cols < 1` returns a shallow copy of the input.

## UI

Match `CardsPanelSection`, `accents.printerEven`, and the existing OpenWith icon. Title stays **Back alignment**.

- Numeric fields for scale, rotation (degrees), and X/Y offset (mm), draft string while typing, commit on blur or Enter.
- Scale field uses `step` `0.01` and min/max `0.5`/`1.5`. Offsets use `step` `0.1`. Rotation uses `step` `0.1`.
- When `duplexMode` is `single`, disable the fields and explain that backs are unused until a duplex mode is chosen.
- When a duplex mode is active, a short note states that long-edge backs reverse columns and that these controls nudge the back image inside each slot.

## Out of scope

Sheet preview drawing, PDF generate, cut marks, and layout-mode slot computation. Those features will call `applyBackTransform` and `mirrorBackSlotsForLongEdge`.

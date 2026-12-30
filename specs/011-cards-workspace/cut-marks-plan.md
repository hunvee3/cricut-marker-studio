# Cards cut marks plan

Feature: `feature/cards-cut-marks`

Replace the Cut marks stub with a style selector and a pure helper that turns page size, slot trim rects, and `CutMarkStyle` into drawable mark primitives. Preview and Generate will consume the helper later.

## Files

- `src/helpers/cardCutMarks.ts` — mark geometry in mm, independent of React
- `src/components/organisms/cards/CardCutMarksPanel.tsx` — style selector bound to `cardsLayoutAtom.cutMarks`

Do not edit other feature panels, `CardsSheetPreview.tsx`, or `generateCardsPdf.ts`. Read and write `cardsLayoutAtom`. Slot rects are inputs; this slice does not compute layout.

## Settings (`cardsLayoutAtom`)

| Field | Rule | Default |
|-------|------|---------|
| `cutMarks` | `'none' \| 'normal' \| 'cross' \| 'perforation' \| 'to-edge'` | `'normal'` |

Unknown or empty values fall back to the default style in the panel. The helper treats an unrecognized style as `'none'` and returns no marks.

## Helper contract

Coordinates are millimetres from the top-left of the page (Y down), matching `CardSlotRect`.

```ts
computeCardCutMarks({
  pageWidthMm,
  pageHeightMm,
  slots,      // trim rects, not bleed
  style,
}): CardCutMarkPrimitive[]
```

Each primitive is a line segment:

- `kind: 'line'` — solid stroke (normal, cross, to-edge)
- `kind: 'dash'` — one perforation dash

Also export stroke, gap, tick, dash sizes, grey RGB/CSS (aligned with booklet crop marks), `CUT_MARK_STYLES`, and `isCutMarkStyle` so Preview and Generate can draw without inventing geometry.

Invalid page size (non-finite or `<= 0`) yields `[]`. Slots with non-finite values or non-positive width/height are skipped. Marks are clipped to the page; zero-length segments are dropped.

## Geometry

Slots are trim rectangles. Marks sit on or outside those trims.

**none** — no primitives.

**normal** — two short ticks at each trim corner, pointing outward so they never enter that card’s interior. Each tick starts `CUT_MARK_GAP_MM` (0.4 mm) outside the corner and runs `CUT_MARK_TICK_MM` (4 mm). Same outward-L idea as booklet crop marks, shorter so they fit card gutters.

**cross** — a gapped crop-mark plus at each trim corner. Four arms (left, right, up, down), each starting 0.4 mm from the corner and running 4 mm. The open centre keeps the trim point visible. Inner arms may enter the card; that is inherent to a plus on the corner.

**perforation** — dashed lines along the four trim edges of every slot. Dash 2 mm, gap 1.5 mm. Coincident edges (shared cuts when gap is 0) are emitted once.

**to-edge** — cut lines on the unique trim X and Y positions, extended to the page edge so a guillotine can follow them. Vertical lines run the page height at each unique left/right trim X; horizontal lines run the page width at each unique top/bottom trim Y. Segments that would enter any slot interior are omitted, so irregular layouts keep cuts on trim boundaries and in the margins.

Shared numeric edges use a 0.001 mm uniqueness tolerance. All generated marks are axis-aligned.

## UI

Keep `CardsPanelSection`, `accents.cut`, the cut icon, and the title **Cut marks**.

- MUI select of the five styles, matching the Card size preset field.
- Short caption for the selected style.
- Changing the select writes `cardsLayoutAtom.cutMarks`.

## Out of scope

Sheet preview drawing, PDF generate, and layout-slot computation. Those features import `computeCardCutMarks` and the exported style types.

# Preview, then generate the print PDF

Plan for `feature/cards-preview-generate`. Replace the sheet-preview and PDF stubs. Settings panels stay as they are. Preview and Generate read the shared atoms and call the existing layout, pairing, cut-mark, and back-transform helpers.

## Files

- `specs/011-cards-workspace/preview-generate-plan.md` — this plan
- `src/helpers/composeCardsSheets.ts` — pair faces, paginate, assign slots, mirror backs
- `src/components/molecules/CardsSheetPreview.tsx` — live first-sheet preview
- `src/helpers/generateCardsPdf.ts` — multi-page A4 PDF via pdf-lib
- `src/components/organisms/CardsWorkspace.tsx` — pass deck, layout, advanced slots, and progress

Do not rewrite size, print, duplex, cut-mark, layout-mode, or duplex-align panels. Do not change `GeneratePanel`.

## Inputs

Preview and Generate both read:

- `cardsDeckAtom` — deck items and copies
- `cardsLayoutAtom` — size, grid, bleed, margin, gap, frames, background, cut marks, layout mode, duplex mode, shared back, back alignment
- `cardsAdvancedSlotsAtom` — mixed-size slots, passed into layout helpers when `layoutMode` is `advanced`

`pairCardFaces(deck, duplexMode, sharedBack)` expands copies and skips `copies === 0`. `frontCount` is the printable face count.

Layout:

```ts
computeCardsLayout(settings, advancedSlots)
computeCardsSheetLayouts(settings, frontCount, advancedSlots)
```

`cardCount` of 0 still yields one empty page so the preview has a sheet. Generate refuses to write a PDF when there are no printable faces.

## Sheet composition

`composeCardsSheets` returns every printable page in PDF order.

Faces per sheet:

- grid: `rows * cols` (from the first-page slot list)
- gutterfold: half the slots (fronts); matching backs occupy the remaining slots on the same page
- stacked: 1
- advanced: `slots.length`

Page order for grid, stacked, and advanced:

1. Front sheet for faces `i * perPage ..`
2. Matching back sheet when `duplexMode !== 'single'`
3. Repeat for later sheets

Gutterfold prints fronts and backs on one side, so each sheet is a single page. Back artwork sits in the second half of the slot list (already 180° placed by `computeCardsLayout`) and is rotated 180° so a fold-and-turn lines the faces up. `applyBackTransform` still nudges those backs.

### Long-edge duplex (separate back pages)

Long-edge duplex flips the sheet left-to-right.

1. Mirror the **full** page slot list with `mirrorBackSlotsForLongEdge(slots, cols)` so an incomplete last row of faces still lands behind the correct fronts. Column count is the resolved grid `cols` for grid, `1` for stacked, and the longest inferred row for advanced.
2. Zip faces in deck order onto that mirrored list.
3. Draw each back with `applyBackTransform` (scale around centre, then offset; rotate around the draw-rect centre).
4. Mirror the back artwork horizontally so it reads correctly after the flip.

Cut marks and outer frames stay on the trim rectangles. Alignment offsets move the image, not the trim.

## Drawing (preview and PDF)

Coordinates are millimetres from the top-left of A4 portrait (210 × 297 mm), matching `CardSlotRect`. PDF converts with `mmToPdfPoints` and flips Y.

Each page draws, in order:

1. Page fill from `backgroundColor` (invalid hex falls back to white)
2. Card images in slots, **object-fit: cover**, clipped to the bleed box (`trim` expanded by `bleedMm` on every side, then clipped to the page)
3. Outer frames on the trim rectangle when `outerFrame` is true
4. Cut marks from `computeCardCutMarks` using trim slots and `cutMarks`, stroked at `CUT_MARK_STROKE_MM` in `CUT_MARK_RGB` / `CUT_MARK_CSS`

Empty slots keep the page background. Missing front or back images leave that slot empty.

Bleed uses the same source image scaled to cover the trim-plus-bleed box. That is a practical bleed: the artwork extends past the trim even when the file has no extra bleed margin.

## Preview (`CardsSheetPreview`)

Match `BookletSheetPreview`: fit the A4 page to the preview column, white/colour page, light border and shadow, dashed empty state.

- Empty deck: “Import card images to preview the first sheet.”
- Otherwise draw the first sheet from `composeCardsSheets`.
- Duplex grid/stacked/advanced: Front / Back toggle (first front page and its matching back page).
- Gutterfold: one page, fronts and backs together.
- Images use the asset object URL. Cover fit. Back pages apply the same mirror, scale, offset, and rotation as the PDF.

## Generate (`generateCardsPdf`)

```ts
generateCardsPdf(
  deck: CardDeckItem[],
  layout: CardsLayoutSettings,
  advancedSlots?: readonly CardSlotRect[],
  onProgress?: (percent: number) => void
): Promise<string>
```

- Build a multi-page A4 PDF with pdf-lib.
- Embed PNG and JPEG directly. Decode WebP (and any other browser-decodable image) through canvas to PNG, then embed.
- Cache embeds by asset id so a shared back is stored once.
- Draw every composed page.
- Save, wrap in a `Blob`, return `URL.createObjectURL`. `CardsWorkspace` already `window.open`s that URL.
- Optional progress callback, same pattern as booklet generate.

`CardsWorkspace` passes the current deck, layout, advanced slots, and `setProgress`. `GeneratePanel` stays in place. Ready remains `deck.length > 0`.

## Sanity check

Default poker, auto grid, bleed 3 mm, margin 5 mm, gap 0 → 3 × 3 slots. Two cards, `same-back`, all copies 1: both faces fit on one sheet. PDF page count is **2** (one front sheet, one back sheet).

Ten cards in the same setup need two front sheets and two back sheets → 4 pages.

## Out of scope

Settings-panel rewrites, printer compensation, crop-box calibration, and persisting the generated PDF.

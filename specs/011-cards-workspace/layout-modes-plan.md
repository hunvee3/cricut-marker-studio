# Cards layout modes plan

Feature: `feature/cards-layout-modes`

Replace the Layout stub with grid, gutterfold, stacked, and mixed-size advanced templates. Preview and Generate will call `computeCardsLayout` later. This slice does not draw the sheet or write a PDF.

## Files

- `specs/011-cards-workspace/layout-modes-plan.md` — this plan
- `src/helpers/computeCardsLayout.ts` — page slots from `CardsLayoutSettings`
- `src/store/atoms/cardsAdvancedSlotsAtom.ts` — mixed-size slot list
- `src/components/organisms/cards/CardLayoutModePanel.tsx` — mode select and advanced editor

Do not edit size, print, duplex, preview, or generate files. Read `cardsLayoutAtom`. Do not add fields to `CardsLayoutSettings`; that type is a shared contract.

## Why a separate atom

`CardsLayoutSettings` has no slot list. Adding one would change every consumer of that type and the default object. Advanced slots live in `cardsAdvancedSlotsAtom` as `CardsAdvancedSlot[]` (`CardSlotRect` plus an `id`). Grid, gutterfold, and stacked ignore that atom.

`computeCardsLayout(settings)` keeps the architecture signature. For advanced mode it reads slots from a module cache. The layout panel writes the atom and calls `setCardsAdvancedSlotsCache`. Preview and Generate should read the atom (or `getCardsAdvancedSlotsCache`) and pass those slots into the pages helper so they do not depend on the panel being mounted.

## Shared geometry

Page is A4 portrait (210 × 297 mm). Slot `xMm` / `yMm` are the trim rectangle’s top-left, measured from the page top-left. Slot width/height are trim size. Bleed sits outside the trim and is reserved when fitting and centering.

Non-finite card size, bleed, margin, or gap fall back through the same helpers as the size and print slices. Rows and columns are integers ≥ 1. When `autoGrid` is true, rows and columns come from `computeCardGrid`. When it is false, use `settings.rows` and `settings.cols`.

Occupied grid size:

`2 * bleed + n * cardSize + (n - 1) * gap`

Center that block on the page when it fits. If a manual count overflows, still emit the requested slots, centered (origin may sit inside the margin).

## Modes

### grid

Regular `rows × cols` of the current card size. Honor auto-grid or the manual counts. Slot order is row-major, left to right, top to bottom.

### gutterfold

The sheet folds on the horizontal midline. Fronts occupy the top half. Matching backs occupy the bottom half.

Rows must be even and at least 2. If the requested row count is odd, use the nearest even count that still fits (prefer the even count below the request when that count is ≥ 2; otherwise bump up to 2 when two rows fit). The panel shows a note that gutterfold needs even rows, and a warning when the requested count was adjusted.

Front at row `r`, column `c` pairs with the back at row `rows - 1 - r`, column `cols - 1 - c` (180° placement so a fold-and-turn lines the faces up). Slot order: all front slots in row-major order, then back slots in the same front order. Artwork mirroring stays with duplex align / generate.

If fewer than two rows fit, emit no slots and let the panel warn.

### stacked

One card per page, trim rectangle centered on A4 (bleed reserved around the trim when centering the occupied block). `computeCardsLayout` returns that first page. Later cards use later pages from `computeCardsLayoutPages`.

### advanced

Use the mixed-size slot list. Default template has two sizes: poker 63.5 × 88.9 mm and Euro 59 × 92 mm. The editor lists each slot’s width, height, x, and y in mm, and can add or remove slots. New slots alternate poker and Euro so the template keeps two sizes when possible. Clamp width/height to the card size limits. Non-finite positions fall back to the last committed value.

Other modes ignore advanced slots.

## Pagination

`computeCardsLayout` always returns the first page.

`computeCardsLayoutPages(settings, cardCount, advancedSlots?)` returns every page needed for `cardCount` printable faces:

- grid: `rows * cols` faces per page, same slot rectangles on each page
- gutterfold: `(rows / 2) * cols` faces per page (front slots); back slots stay on the same page
- stacked: one face per page
- advanced: `slots.length` faces per page

`cardCount` of 0 still returns one page so preview has a sheet. `computeCardsSheetLayouts` is an alias of `computeCardsLayoutPages`.

## Call signatures for preview and generate

```ts
computeCardsLayout(
  settings: CardsLayoutSettings,
  advancedSlots?: readonly CardSlotRect[]
): CardsPageLayout

computeCardsLayoutPages(
  settings: CardsLayoutSettings,
  cardCount: number,
  advancedSlots?: readonly CardSlotRect[]
): CardsPageLayout[]

computeCardsSheetLayouts(
  settings: CardsLayoutSettings,
  cardCount: number,
  advancedSlots?: readonly CardSlotRect[]
): CardsPageLayout[]

setCardsAdvancedSlotsCache(slots: readonly CardSlotRect[]): void
getCardsAdvancedSlotsCache(): CardSlotRect[]
```

`computeCardsLayout(settings)` remains valid with one argument. For advanced mode, pass the slot list as the second argument, or sync the cache first.

Preview of the first sheet: `computeCardsLayout(settings, advancedSlots)` or `computeCardsLayoutPages(settings, cardCount, advancedSlots)[0]`.

Generate: `computeCardsLayoutPages(settings, frontCount, advancedSlots)`.

## UI

Keep `CardsPanelSection`, `accents.preview`, and the Grid view icon. Title stays **Layout**.

- Select for the four modes, each with a short help line.
- Gutterfold: note that rows must be even, plus a warning when the count was bumped.
- Summary of slot count on the first page.
- Advanced: list, add, and remove slots with mm fields (draft while typing, commit on blur or Enter).

## Out of scope

Sheet preview drawing, PDF generate, cut marks, and back alignment transforms.

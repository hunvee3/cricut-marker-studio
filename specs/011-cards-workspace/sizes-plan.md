# Cards sizes plan

Feature: `feature/cards-sizes`

Replace the Card size stub with preset/custom dimensions and an A4 grid that can auto-fit rows and columns.

## Files

- `src/helpers/cardSizes.ts` — poker 63.5 × 88.9 mm, Euro 59 × 92 mm, custom clamp helpers
- `src/helpers/computeCardGrid.ts` — max rows/cols that fit on A4 portrait
- `src/components/organisms/cards/CardSizePanel.tsx` — preset select, custom mm fields, auto-grid toggle, rows/cols

Do not edit bleed/margin UI or other feature panels. Read `bleedMm`, `marginMm`, and `gapMm` from `cardsLayoutAtom`.

## Size rules

- Presets write `sizePreset` plus matching width/height.
- Custom keeps user width/height.
- Clamp card width/height to a 10 mm minimum and keep values finite.
- Non-finite bleed/margin/gap fall back to 0; negative spacing is treated as 0 for fitting.

## Grid fit (A4 portrait 210 × 297 mm)

A count `n` fits when:

`n * cardSize + (n - 1) * gap + 2 * bleed <= pageSize - 2 * margin`

That reserves outer bleed, uses trim size for each card, and places `gap` between cards. Default poker (63.5 × 88.9, bleed 3, margin 5, gap 0) yields 3 × 3.

When `autoGrid` is true, write computed `rows`/`cols` into `cardsLayoutAtom` whenever size, bleed, margin, or gap change. When auto is off, the user edits rows/cols (integers ≥ 1).

## UI

Match `CardsPanelSection`, existing accents, and the BookletSettings numeric-field pattern (draft string, commit on blur). Custom shows width/height mm fields. Rows/cols stay visible; they are read-only while auto-grid is on.

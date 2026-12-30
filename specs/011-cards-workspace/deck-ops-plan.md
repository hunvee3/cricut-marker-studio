# Deck operations plan

Feature branch: `feature/cards-deck-ops`.

Replace the `CardDeckList` stub and add pure helpers in `src/helpers/cardDeckOps.ts`. Do not touch import, sizes, duplex, preview, or generate.

## Helpers

Pure functions over `CardDeckItem[]`:

- `normalizeCopies` — integer `>= 0`. `0` stays in the list and is skipped later when expanding.
- `createBlankCard` / `addBlankCard` — `{ front: null, back: null, copies: 1 }`.
- `insertCard` / `insertBlankCard` — insert at a clamped index.
- `cloneCards` — duplicate selected items in deck order, new ids, same face asset objects and copies. Insert the clones after the last selected item.
- `setCardCopies` — update one item.
- `deleteCards` — remove selected ids.
- `moveSelected` — move selected items up or down as a group, keeping relative order.
- `reorderCards` — move selected items so they land at a drop index (for drag-reorder).

## UI (`CardDeckList`)

- Read/write `cardsDeckAtom` and `cardsSelectionAtom`.
- Click selects one item. Ctrl/Cmd-click toggles. Shift-click selects a range from the last anchor.
- Toolbar: add blank, insert blank at the first selected index (or end), clone, delete, move up, move down.
- Each row: thumbnail from `front.url` when present, otherwise a blank placeholder; filename or “Blank card”; copies field.
- Native HTML5 drag-reorder of the current selection.
- Match `CardsPanelSection`, MUI small controls, and `accents.main`.

## Out of scope

Image import, card sizes, duplex pairing, sheet preview, and PDF generate.

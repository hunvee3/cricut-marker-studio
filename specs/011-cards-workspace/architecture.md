# Cards workspace architecture

Shared contract for the Cards tab. Feature branches implement one slice each and must keep these types, atoms, and file owners.

## Workspace

- New tab: `cards` next to Markers and Booklet.
- Layout matches Booklet: settings column, sheet preview, Generate.
- Client-side only. Card faces are image files (PNG, JPEG, WebP), not PDFs.

## Shared state

| Atom | Owner |
|------|--------|
| `cardsDeckAtom` | deck list (`CardDeckItem[]`) |
| `cardsSelectionAtom` | selected deck item ids |
| `cardsLayoutAtom` | `CardsLayoutSettings` |

Types live in `src/cards/types.ts`. Defaults live in `src/cards/defaults.ts`.

Poker is 63.5 × 88.9 mm. Euro is 59 × 92 mm. Page size is A4 portrait.

## File ownership

| Feature branch | Files |
|----------------|--------|
| `feature/cards-workspace` | tab shell, types, atoms, stub panels |
| `feature/cards-import` | `CardImportPanel.tsx`, `helpers/importCardImages.ts` |
| `feature/cards-deck-ops` | `CardDeckList.tsx`, `helpers/cardDeckOps.ts` |
| `feature/cards-sizes` | `CardSizePanel.tsx`, `helpers/computeCardGrid.ts`, `helpers/cardSizes.ts` |
| `feature/cards-duplex` | `CardDuplexPanel.tsx`, `helpers/pairCardFaces.ts` |
| `feature/cards-print-style` | `CardPrintPanel.tsx` |
| `feature/cards-cut-marks` | `CardCutMarksPanel.tsx`, `helpers/cardCutMarks.ts` |
| `feature/cards-layout-modes` | `CardLayoutModePanel.tsx`, `helpers/computeCardsLayout.ts` |
| `feature/cards-duplex-align` | `CardDuplexAlignPanel.tsx`, `helpers/applyBackTransform.ts` |
| `feature/cards-preview-generate` | `CardsSheetPreview.tsx`, `helpers/generateCardsPdf.ts`, Generate wiring in `CardsWorkspace.tsx` |

Do not rewrite another feature's files. Read shared atoms and helpers.

## Dependency order

1. Foundation (`feature/cards-workspace`)
2. Import, deck ops, sizes (parallel)
3. Duplex (needs deck + import), print style (needs sizes)
4. Cut marks (needs sizes + print style), layout modes (needs sizes + duplex + print style), duplex align (needs duplex)
5. Preview and generate (needs all of the above)

## Duplex pairing

- `single`: fronts only
- `same-back`: every front uses `sharedBack`
- `different-backs`: each deck item has its own back
- `one-front-n-backs`: first front repeated, each item supplies a back
- `n-fronts-one-back`: each item supplies a front, all use `sharedBack`

Back pages are mirrored for long-edge duplex unless a later feature documents otherwise.

## Layout

`computeCardsLayout(settings)` returns page size and slot rectangles in mm from the top-left of the A4 page. Preview and Generate must use this helper.

## Generate

Build a multi-page PDF with pdf-lib, open it in a new browser tab, and keep the in-app preview on the first sheet.

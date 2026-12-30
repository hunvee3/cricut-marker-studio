# Single-sided and duplex pairing

Plan for `feature/cards-duplex`. Replace the `CardDuplexPanel` stub and add `helpers/pairCardFaces.ts`. Deck, import, and layout stay on the shared atoms. Do not rewrite `CardImportPanel`.

## Files

- `src/helpers/pairCardFaces.ts` — expand the deck into printable faces for the current `duplexMode`
- `src/components/organisms/cards/CardDuplexPanel.tsx` — mode picker, shared-back picker, pairing summary

Read `cardsDeckAtom` and `cardsLayoutAtom`. Changing the mode writes `cardsLayoutAtom.duplexMode` so the import Backs hint stays in sync.

## Expansion

Walk `CardDeckItem[]` in deck order. Normalize copies with `normalizeCopies`. Skip items whose copies are `0`. Emit one face per remaining copy.

Each face:

- `itemId` — source deck item
- `copyIndex` — 0-based copy within that item
- `front` — `CardImageAsset | null`
- `back` — `CardImageAsset | null` (`null` in `single`)

Return `{ faces, frontCount, usesBacks }`. `frontCount` is `faces.length`.

## Modes

| Mode | Front | Back |
|------|--------|------|
| `single` | each item's `front` | always `null`; `usesBacks` is false |
| `same-back` | each item's `front` | `sharedBack` |
| `different-backs` | each item's `front` | `item.back`, or `sharedBack` if `item.back` is null |
| `one-front-n-backs` | first non-blank front among expanded items, else the first expanded item's front, repeated | each expanded copy uses that item's back (`item.back`, else `sharedBack`) |
| `n-fronts-one-back` | each item's `front` | `sharedBack` |

`same-back` and `n-fronts-one-back` both pair every front with `sharedBack`. Import already treats those two modes the same for the first dropped back.

Modes that show the shared-back picker: `same-back`, `n-fronts-one-back`, `different-backs` (fallback), and `one-front-n-backs` (fallback). Hide the picker for `single`.

## Shared back

- File picker accepts PNG, JPEG, or WebP (same filter as import).
- A new pick replaces `sharedBack` and revokes the previous shared URL only.
- Clear sets `sharedBack` to `null` and revokes the previous shared URL.
- Preview shows the current shared-back thumbnail and file name, or an empty placeholder.

## UI

Keep `CardsPanelSection`, `accents.marker`, and the existing Flip icon. Title stays **Sides**.

- Radio group for the five modes, each with a short explanation.
- Shared-back picker and preview when the mode uses `sharedBack`.
- Summary line: expanded front count and whether backs are used.

## Out of scope

Sheet preview, PDF generate, cut marks, and back alignment transforms (mirror, scale, rotate, offset).

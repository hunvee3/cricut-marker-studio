# Import fronts and backs

Plan for `feature/cards-import`. Card faces are PNG, JPEG, or WebP images. Import lives in `CardImportPanel` and `helpers/importCardImages.ts`. Deck and layout stay on the shared atoms.

## UX

- Keep the existing **Card images** section (`CardsPanelSection`, marker accent).
- Two drop zones stacked in that panel: **Fronts** and **Backs**.
- Each zone accepts drag-and-drop and a file picker (`multiple`, `accept` PNG/JPEG/WebP).
- Zones highlight while a file drag is over them.
- After import, show a short status (how many faces landed) and skip unsupported files with a warning.
- Backs zone copy follows the current `duplexMode` so shared-back vs per-item assignment is visible.

## File types

Accept `image/png`, `image/jpeg`, and `image/webp`. Also accept `.png`, `.jpg`, `.jpeg`, and `.webp` when the browser leaves `File.type` empty. Reject everything else, including PDFs.

Each accepted `File` becomes a `CardImageAsset`: `createCardId()`, original file name, `URL.createObjectURL(file)`, and the `File` itself.

## Fronts

Each accepted front image appends one `CardDeckItem` to `cardsDeckAtom`:

- `id`: `createCardId()`
- `front`: the new asset
- `back`: `null`
- `copies`: `1`

Existing deck items stay in place. Import order matches the drop or picker order.

## Backs

Read `cardsLayoutAtom.duplexMode`.

**`same-back` and `n-fronts-one-back`**

- The first accepted back becomes `cardsLayoutAtom.sharedBack`.
- If a previous `sharedBack` exists, revoke its object URL before replacing it.
- Remaining backs fill `item.back` in deck order, only for items whose `back` is still `null`.
- Leftover extra backs after every missing item back is filled are unused (no new items).

**`different-backs` and `one-front-n-backs`**

- Assign accepted backs to deck items in order.
- Replace an existing `item.back` and revoke that item’s previous back URL.
- If there are more backs than items, append new items with `front: null`, the back asset, and `copies: 1`.

**`single`**

- Fronts still import.
- Backs are stored on deck items the same way as `different-backs`, so the images remain available if the user later switches duplex mode. `sharedBack` is left unchanged.

## Edge cases

- Empty drop or picker cancel: no state change.
- Mixed valid and invalid files: import the valid ones, warn about the rest.
- Dropping fronts never changes backs or `sharedBack`.
- Dropping backs never creates fronts.
- Replacing `sharedBack` revokes only the previous shared URL, not per-item backs.
- Object URLs for unused leftover shared-back extras are never created.
- File order is `FileList` order from the drop or picker.
- This slice does not persist the deck, generate PDFs, or edit other Cards panels.

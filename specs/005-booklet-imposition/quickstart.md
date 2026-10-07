# Quickstart: Booklet Imposition Workspace

**Feature**: `005-booklet-imposition`  
**Date**: 2026-10-07

## Prerequisites

- Node.js 18+
- `npm install`
- A multi-page PDF with **one content page per PDF page** (recommend 8 pages for order checks; also try 5 pages to verify padding)

## Setup

```bash
npm install
npm run dev
```

Open the Vite app URL → **Booklet** tab.

## Validation scenarios

### V1 — Aesthetic parity with Markers

1. Open **Markers** and note left settings / right preview card layout, accents, Generate styling.
2. Switch to **Booklet**.

**Pass**: Same grid (narrow settings | wide preview), section-card accents, upload/fields/Generate look consistent with Markers ([contract](./contracts/booklet-imposition-contract.md) §1).

### V2 — Load and empty Generate

1. With no PDF, confirm prompt/empty preview and Generate disabled.
2. Upload a valid multi-page PDF → page count known; preview shows one landscape sheet.

**Pass**: FR-001, FR-005, FR-012.

### V3 — Height and gap live preview

1. Set content height (e.g. `180` mm); confirm sheet preview scales pages.
2. Set gap `0`, then `10`, then `-5`; confirm touch / separate / overlap.

**Pass**: FR-003–005, SC-003–004.

### V4 — Clamp warning

1. Set an oversized height and/or gap that cannot fit on A4 landscape with 5 mm outer bleed.
2. Confirm visible warning and that preview/layout still fits.
3. Generate still succeeds.

**Pass**: FR-016, SC-008.

### V5 — Generate A4 landscape + open tab

1. Generate with a valid PDF and settings.
2. Result opens in a **new browser tab**.
3. Inspect page size = A4 landscape; crosses at content corners; **5 mm** outer bleed; **no** bleed into the gap.

**Pass**: FR-006, FR-010–013, SC-001, SC-005–006.

### V6 — Booklet order (short-edge duplex)

1. Use an **8-page** source (pages numbered visibly 1…8).
2. Generate; print or mentally map duplex **short-edge flip**.
3. Front sheet 0: pages **8 | 1**; back: **2 | 7** (per [research](./research.md) R2).

**Pass**: FR-007, SC-002.

### V7 — Padding

1. Upload a **5-page** PDF; Generate.
2. Output has enough sheets for padded `N=8`; blank pads where needed.

**Pass**: FR-015.

### V8 — Markers isolation

1. Configure Markers (files + settings); switch to Booklet; generate a booklet; switch back.

**Pass**: Markers still works; Booklet did not overwrite Markers atoms (FR-014).

## References

- Entities: [data-model.md](./data-model.md)
- UI / layout / Generate: [contracts/booklet-imposition-contract.md](./contracts/booklet-imposition-contract.md)
- Decisions: [research.md](./research.md)

# Quickstart: Final PDF Offset, Rotate, and Skew

**Feature**: `004-offset-rotate-skew`  
**Date**: 2026-10-06

## Prerequisites

- Node.js 18+
- `npm install`
- Multi-page main PDF (≥2 pages) and a marker PDF recommended

## Setup

```bash
npm install
npm run dev
```

Open the Vite app URL.

## Validation scenarios

### V1 — Defaults unchanged

1. Leave all printer-compensation fields at 0.
2. Generate; compare to pre-feature behavior (overlay/crop/delta/cuts only).

**Pass**: No unintended shift/rotation/skew.

### V2 — Odd offsetX only

1. Set Odd Offset X = `5` (mm); leave even at 0.
2. Generate a ≥2-page PDF.
3. Page 1 content shifted ~5 mm right; page 2 not using odd offset.
4. Confirm overlay preview did not move when the field changed.

**Pass**: Odd/even independence + preview isolation ([contract](./contracts/printer-compensation-contract.md) §1, §5).

### V3 — Even offsetY (up)

1. Set Even Offset Y = `-3` (mm).
2. Generate; page 2 content moves up ~3 mm; page 1 unaffected by even Y.

**Pass**: Sign of offsetY per [data-model.md](./data-model.md).

### V4 — Rotation about top center (+CCW)

1. Set Odd Rotation = `2` (degrees).
2. Generate; page 1 rotates ~2° counter-clockwise about top center; page size unchanged.

**Pass**: Pivot and sign (FR-004).

### V5 — Skew top fixed

1. Set Even Skew = `4` (mm).
2. Generate; page 2 top stays put, bottom shifts right ~4 mm.

**Pass**: FR-005 / SC-003.

### V6 — Combined order + clip

1. Set Odd Offset X = `10`, Rotation = `1`, Skew = `5`.
2. Generate; result matches offset→rotation→skew (not another order).
3. Set a large offset (e.g. `100` mm); page size unchanged; overflowing content cut off.

**Pass**: FR-012, FR-011, SC-006.

### V7 — Fractional inputs

1. Enter Odd Offset X = `0.5`, Rotation = `0.25`.
2. Generate succeeds; small corrections visible vs zero.

**Pass**: FR-013.

## References

- Entities: [data-model.md](./data-model.md)
- UI / Generate / CTM: [contracts/printer-compensation-contract.md](./contracts/printer-compensation-contract.md)
- Decisions: [research.md](./research.md)

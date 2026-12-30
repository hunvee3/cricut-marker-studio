# Quickstart: Printer Calibration

**Feature**: `006-printer-calibration`  
**Date**: 2026-10-08

## Prerequisites

- Node.js 18+
- `npm install`
- A Markers project with a loaded main PDF (known page size)
- Optional: duplex printer + phone/scanner for physical V5
- For synthetic path: browser console or temporary fixture button is **not** required if helpers can be exercised via UI with pre-made PNGs (see V4)

## Setup

```bash
npm install
npm run dev
```

Open the Vite app → **Markers** → expand **Printer compensation**.

## Validation scenarios

### V1 — Entry and page-size gate

1. With **no** main PDF loaded, open Printer compensation.
2. Confirm Calibrate is disabled or explains that page size is required.
3. Load a main PDF → Calibrate becomes available.

**Pass**: FR-001, FR-002 page-size assumption, [contract](./contracts/printer-calibration-contract.md) §1.

### V2 — Flip selection required

1. Start calibration.
2. Attempt to print without choosing flip style.

**Pass**: Cannot print until **long-edge** or **short-edge** is selected (FR-016).

### V3 — Calibration PDF

1. Select long-edge → print/open PDF.
2. Confirm **2 pages**, page size matches the Markers main page, FRONT/BACK labels and corner marks visible.
3. Repeat with short-edge; confirm back orientation differs appropriately ([contract](./contracts/printer-calibration-contract.md) §3.3).

**Pass**: FR-002, FR-016.

### V4 — Synthetic analyze → apply (no printer)

1. Prepare two PNGs of the calibration layout with a **known** shift (e.g. front +2 mm X, back −1 mm Y and +0.5°), or use project fixtures under `specs/006-printer-calibration/fixtures/` if provided during implement.
2. Upload into **Front** / **Back** slots → Analyze.
3. Confirm proposal ≈ inverse of injected deviation within ~0.3 mm / ~0.2° (before clamp).
4. Apply → Odd/Even offset/rotation fields update; **skew unchanged**.
5. Cancel a second run’s proposal → fields stay at previous Apply.

**Pass**: FR-003–FR-011, FR-013–FR-014; SC-002 style mark detection on clean images.

### V5 — Clamp warning

1. Use a fixture with huge deviation (e.g. 40 mm).
2. Analyze → proposal clamped to ±15 mm / ±5° with visible warning.
3. Apply still succeeds with capped values.

**Pass**: FR-015.

### V6 — Upload rules

1. Fill only Front → Analyze disabled.
2. Reject a non-image file with a clear message; other slot retained.
3. Swap physical sides into wrong slots intentionally → values follow **slot labels** (no auto-swap).

**Pass**: FR-003, FR-004; edge case wrong slots.

### V7 — Generate still uses compensation

1. Apply a non-zero proposal.
2. Markers **Generate**.
3. Confirm final PDF pages reflect odd/even transforms (same checks as `004` quickstart).

**Pass**: FR-009; [004 contract](../../004-offset-rotate-skew/contracts/printer-compensation-contract.md).

### V8 — Physical duplex (optional)

1. Print calibration PDF duplex with the selected flip.
2. Scan/photo both sides → upload → analyze → apply.
3. Print a duplex verification sheet / project page; confirm front/back registration improved vs zero compensation.

**Pass**: SC-003 (manual qualitative).

## Expected outcomes summary

| ID | Outcome |
|----|---------|
| SC-001 | In-app steps (excl. printer wait) completable quickly |
| SC-002 | Clean fixtures analyze successfully first try |
| SC-004/005 | Apply explicit; cancel does not mutate atom |

## References

- [spec.md](./spec.md)
- [data-model.md](./data-model.md)
- [research.md](./research.md)
- [printer-calibration-contract.md](./contracts/printer-calibration-contract.md)

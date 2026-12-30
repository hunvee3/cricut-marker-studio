# Quickstart: Duplex Mark Registration Calibration

**Feature**: `007-duplex-mark-calibration`  
**Date**: 2026-10-08

## Prerequisites

- Node.js 18+
- `npm install`
- Markers main PDF loaded (known page size)
- Optional: flatbed scanner + duplex printer for physical V6
- Synthetic path for math/acceptance without hardware

## Setup

```bash
npm install
npm run dev
```

Open **Markers** → expand **Printer compensation** → **Calibrate printer…**

## Validation scenarios

### V1 — Entry and page-size gate

1. No main PDF → Calibrate disabled / explains page size needed.
2. Load main PDF → Calibrate available.

**Pass**: FR-001, page-size assumption.

### V2 — Flip + 3×3 calibration PDF

1. Start calibration; cannot print without flip.
2. Select long-edge → open PDF → confirm **2 pages**, project page size, **nine** marks in a 3×3 grid, FRONT/BACK distinguishable.
3. Repeat short-edge; back orientation differs for tumble.

**Pass**: FR-002, FR-016; [contract](./contracts/duplex-mark-calibration-contract.md) §3.

### V3 — Upload rules

1. Only Front filled → Analyze blocked.
2. Reject non-image; other slot retained.
3. Slots labeled Front/Back (no auto-swap).

**Pass**: FR-003, FR-004.

### V4 — Synthetic recovery (SC-003)

1. Build synthetic front/back scans in sheet-mm (optional bed margin) with known back-only shift, e.g. +2 mm X, −1 mm Y, +0.5° about TL ([research](./research.md) R9).
2. Analyze → odd ≈ 0; even ≈ inverse within **0.5 mm / 0.3°** before clamp.
3. Confirm RMS shown and ≤ 1.0 mm.
4. Apply → atom updated; skew unchanged.
5. Cancel on a second run → atom unchanged.

**Pass**: FR-005–FR-011, FR-019–FR-022, SC-003, SC-006.

### V5 — Fail-closed and clamp

1. Fixture with <7 detectable marks → fail, no proposal.
2. Fixture with large non-rigid distortion (or huge residual) → fail if RMS > 1.0 mm.
3. Fixture with huge pure offset (e.g. 20 mm) that still fits rigidly → clamp to ±10 mm / ±3°, warn, Allow Apply.

**Pass**: FR-015, FR-020.

### V6 — Generate uses TL pivot

1. Apply non-zero even rotation from calibration (or set manually).
2. Generate multi-page PDF.
3. Confirm even pages rotate about **top-left** (not top-center); odd uses odd settings (0 after calibration).

**Pass**: FR-009, FR-021; update vs 004 top-center.

### V7 — Physical duplex (optional)

1. Print calibration sheet duplex with chosen flip.
2. Flatbed-scan both sides (full sheet, marks visible).
3. Analyze → Apply → print verification duplex; front/back marks closer than with zero compensation.

**Pass**: SC-004 (qualitative).

## References

- [spec.md](./spec.md)
- [data-model.md](./data-model.md)
- [research.md](./research.md)
- [duplex-mark-calibration-contract.md](./contracts/duplex-mark-calibration-contract.md)

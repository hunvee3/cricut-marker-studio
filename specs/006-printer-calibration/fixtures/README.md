# Calibration fixtures

Synthetic Front/Back images for relative (front-baseline) calibration checks.

## Model

- Front marks = baseline (odd compensation stays 0)
- Back is compared to front after flip remapping (through-sheet corners)
- Even compensation ≈ inverse of (back − front) mark delta
- Ideal mark layout is used only for px→mm scale, not as a page-border target

## Browser helper

```js
import { renderCalibrationFixture } from '/src/helpers/renderCalibrationFixture.ts';

const pageWidthMm = 210;
const pageHeightMm = 297;

// Front baseline (unshifted)
const front = await renderCalibrationFixture(pageWidthMm, pageHeightMm, 'front', {
  dxMm: 0,
  dyMm: 0,
  rotationDeg: 0,
});

// Back shifted relative to front → expect even ≈ opposite of this shift
const back = await renderCalibrationFixture(pageWidthMm, pageHeightMm, 'back', {
  dxMm: 2,
  dyMm: -1,
  rotationDeg: 0.5,
});
```

Upload into Front/Back slots (same framing). Expect odd ≈ 0 and even ≈ (−2 mm, +1 mm, −0.5°) before clamp.

## Clamp

Use a large back shift (e.g. `dxMm: 40`) → even X clamped to ±15 mm with warning.

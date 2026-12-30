# Duplex mark calibration fixtures

Synthetic flatbed scans for validating the physical-mm pipeline without a printer.

## Usage (browser devtools / quick test)

```ts
import { renderSyntheticMarkScan } from '/src/helpers/renderMarkCalibrationFixture.ts';
import { analyzeDuplexMarkPair } from '/src/helpers/analyzeDuplexMarkPair.ts';

const pageWidthMm = 210;
const pageHeightMm = 297;
const opts = {
  pageWidthMm,
  pageHeightMm,
  flipStyle: 'long-edge' as const,
  backError: { offsetXMm: 1.2, offsetYMm: -0.8, rotationDeg: 0.4 },
};

const frontCanvas = renderSyntheticMarkScan(opts, 'front');
const backCanvas = renderSyntheticMarkScan(opts, 'back');
const front = await createImageBitmap(frontCanvas);
const back = await createImageBitmap(backCanvas);

const result = await analyzeDuplexMarkPair({
  front,
  back,
  pageWidthPt: pageWidthMm * 2.834645669,
  pageHeightPt: pageHeightMm * 2.834645669,
  flipStyle: opts.flipStyle,
});
```

Expect `result.ok === true` and even compensation roughly inverse of `backError` within ~0.5 mm / 0.3° for clean synthetic images.

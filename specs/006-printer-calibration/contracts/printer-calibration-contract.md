# Contract: Printer Calibration

**Feature**: `006-printer-calibration`  
**Date**: 2026-10-08  
**Depends on**: [004 printer-compensation-contract](../../004-offset-rotate-skew/contracts/printer-compensation-contract.md)

## 1. Entry UI

`PrinterCompensationPanel` MUST expose a control (e.g. **Calibrate printer…**) that opens the calibration flow without navigating away from Markers settings.

Calibration MUST be disabled (with explanation) when project final page size is unknown (no main PDF / no measurable page).

---

## 2. Flow steps (user-visible)

| Step | Required inputs | Primary action |
|------|-----------------|----------------|
| 1. Flip | `long-edge` \| `short-edge` | Continue |
| 2. Print | — | Generate/open calibration PDF |
| 3. Upload | Front file + Back file | Continue / Analyze |
| 4. Review | Successful proposal | Apply or Cancel |

Copy MUST state results are an **approximation**.

---

## 3. Calibration PDF

### 3.1 Document shape

```text
PDFDocument
  page[0]  Front  — size = project page (widthPt × heightPt)
  page[1]  Back   — same size; orientation per FlipStyle
```

### 3.2 Marks

- At least four corner fiducials at documented mm insets from edges (shared helper `calibrationMarks`).
- Human-readable **FRONT** / **BACK** labels.
- High-contrast black marks on white (or light) background.
- Ideal coordinates MUST be identical for analysis (single source of truth).

### 3.3 FlipStyle back orientation

| FlipStyle | Physical user action | Back page draw rule |
|-----------|----------------------|---------------------|
| `long-edge` | Flip along long edge (typical portrait duplex) | Orient back so marks are upright after that flip when sheet is turned |
| `short-edge` | Flip along short edge (tumble) | Orient back for that flip |

Contract test: with correct flip, scanning each side upright should not require the user to rotate the photo 90° for marks to be roughly page-aligned (phone pitch/yaw still OK).

### 3.4 Delivery

```ts
buildCalibrationPdf(pageWidthPt, pageHeightPt, flipStyle): Promise<Uint8Array>
```

Caller opens `Blob` in a new tab and/or triggers download. Printing is the browser/OS print dialog.

---

## 4. Uploads

```ts
type CalibrationSlots = {
  front: File | null;
  back: File | null;
};
```

| Rule | Behavior |
|------|----------|
| Labels | Slots labeled **Front** and **Back** |
| Authority | Front → odd, Back → even; no auto-swap |
| Formats | Accept JPEG, PNG, WebP (reject others with message) |
| Partial | Analyze disabled until both slots filled |
| Retry | Replacing one slot MUST NOT clear the other |

---

## 5. Analysis API (helpers)

```ts
type AnalyzeOk = {
  ok: true;
  proposal: ProposedCompensation; // see data-model.md
};

type AnalyzeErr = {
  ok: false;
  code: 'MARKS_NOT_FOUND' | 'LOW_CONFIDENCE' | 'DECODE_FAILED' | 'PAGE_SIZE' | 'INTERNAL';
  message: string; // user-facing
};

analyzeCalibrationPair(input: {
  front: ImageBitmap;
  back: ImageBitmap;
  pageWidthPt: number;
  pageHeightPt: number;
  flipStyle: 'long-edge' | 'short-edge';
}): Promise<AnalyzeOk | AnalyzeErr>;
```

**Guarantees**:
- On `ok: false`, no proposal; compensation atom untouched.
- On `ok: true`, both odd and even offset/rotation present; `wasClamped` accurate.
- Skew never included in proposal.

### Clamp

```text
offset*Mm  ∈ [-15, 15]
rotationDeg ∈ [-5, 5]
```

---

## 6. Apply API

```ts
applyCalibrationProposal(
  current: PrinterCompensationSettings,
  proposal: ProposedCompensation
): PrinterCompensationSettings
```

```text
result.odd = { ...current.odd, offsetXMm, offsetYMm, rotationDeg }  // from proposal.odd
result.even = { ...current.even, offsetXMm, offsetYMm, rotationDeg } // from proposal.even
// skewMm preserved on both
```

UI MUST require explicit Apply. Cancel/dismiss MUST NOT call this.

---

## 7. Interaction with Generate / Preview

- After Apply, next Markers **Generate** uses updated `printerTransformAtom` via existing `generateMarkers` → `applyPrinterCompensation` path.
- `OverlayPreview` MUST NOT read calibration state or show printer transforms.
- Calibration MUST NOT alter marker `offsetAtom`.

---

## 8. Non-goals (v1)

- Auto-detect Front/Back from unordered uploads
- Skew estimation
- Multi-printer saved profiles / localStorage persistence
- Live camera capture (file upload only)
- Server-side analysis

# Contract: Duplex Mark Registration Calibration

**Feature**: `007-duplex-mark-calibration`  
**Date**: 2026-10-08  
**Supersedes measurement model in**: `006-printer-calibration`  
**Depends on**: [004 printer-compensation-contract](../../004-offset-rotate-skew/contracts/printer-compensation-contract.md) (atom + Generate path; **rotation pivot updated to top-left**)

## 1. Entry UI

`PrinterCompensationPanel` exposes **Calibrate printer…** → `PrinterCalibrationDialog`.  
Disabled when project page size unknown (no main PDF).

---

## 2. Flow

| Step | Requirement |
|------|-------------|
| Flip | `long-edge` \| `short-edge` required |
| Print | Open/download 2-page calibration PDF |
| Upload | Labeled Front / Back; JPEG/PNG/WebP |
| Analyze | Physical-mm pipeline; fail closed per §5 |
| Review | Show even proposal, odd=0, RMS/max residual, approximation, clamp warning |
| Apply / Cancel | Explicit Apply writes atom; Cancel does not |

---

## 3. Calibration PDF

```text
page[0] Front — project page size, 3×3 marks
page[1] Back  — same size; short-edge → content oriented for tumble
```

### Mark geometry

- Exactly 9 marks, ids `Mrc` (row `r`, col `c`, 0-based).
- Centers at known mm from sheet TL (Y-down); shared helper is source of truth for PDF + analysis.
- High-contrast circular targets (ring optional).

---

## 4. Analysis API (helpers)

```ts
analyzeDuplexMarkPair(input: {
  front: ImageBitmap;
  back: ImageBitmap;
  pageWidthPt: number;
  pageHeightPt: number;
  flipStyle: 'long-edge' | 'short-edge';
}): Promise<AnalyzeOk | AnalyzeErr>;
```

### Guarantees

- Positions compared only in **sheet mm** (TL origin), never raw cross-image pixel deltas.
- Back marks remapped for `flipStyle` before pairing.
- Odd proposal always `{0,0,0}` for offset/rotation.
- Even from back correction `C ≈ B⁻¹ ∘ F` as offset + rotation about TL.
- **Fail** (no proposal) if either side has `< 7` marks or RMS residual `> 1.0` mm.
- **Clamp** even offset to ±10 mm, rotation ±3°; set `wasClamped`.

### Error codes

`MARKS_NOT_FOUND` | `LOW_CONFIDENCE` | `DECODE_FAILED` | `PAGE_SIZE` | `INTERNAL`

---

## 5. Apply

```ts
applyCalibrationProposal(current, proposal) → PrinterCompensationSettings
// odd/even offset+rotation from proposal; skew preserved
```

---

## 6. Generate CTM (pivot change)

`buildPageTransformMatrix` MUST rotate about **top-left**:

- PDF pivot `(0, pageHeight)` (TL in PDF user space).
- Order unchanged: offset → rotation → skew.
- Sign conventions unchanged (+X right, +Y down in UI mm, +rotation CCW).

`OverlayPreview` MUST NOT read printer compensation.

---

## 7. Non-goals (v1)

- Phone-photo reliability
- Auto scale / shear / skew from calibration
- Per-sheet closed-loop correction of every print
- Multi-printer persisted profiles
- OpenCV / new npm dependencies

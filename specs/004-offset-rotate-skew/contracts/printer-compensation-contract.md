# Contract: Printer Compensation (Odd/Even Page Transforms)

**Feature**: `004-offset-rotate-skew`  
**Date**: 2026-10-06

## 1. Configuration UI

Settings MUST expose two groups: **Odd pages** and **Even pages**.

| Control | Binding | Input |
|---------|---------|-------|
| Offset X (mm) | `odd.offsetXMm` / `even.offsetXMm` | number, fractional (`step` ≤ 0.1) |
| Offset Y (mm) | `odd.offsetYMm` / `even.offsetYMm` | number, fractional |
| Rotation (°) | `odd.rotationDeg` / `even.rotationDeg` | number, fractional |
| Skew (mm) | `odd.skewMm` / `even.skewMm` | number, fractional |

Labels MUST indicate direction briefly (e.g. Offset X: − left / + right).

`OverlayPreview` MUST NOT read `printerTransformAtom`.

---

## 2. `printerTransformAtom`

```ts
type PageTransform = {
  offsetXMm: number;
  offsetYMm: number;
  rotationDeg: number;
  skewMm: number;
};

type PrinterCompensationSettings = {
  odd: PageTransform;
  even: PageTransform;
};
```

Default: all zeros for both groups.

---

## 3. Unit conversion

```text
MM_TO_PT = 72 / 25.4

offsetX_pt = offsetXMm * MM_TO_PT
offsetY_pt = -offsetYMm * MM_TO_PT   // −mm → content up
skew_pt    = skewMm * MM_TO_PT
θ_rad      = rotationDeg * π / 180   // + = CCW
```

---

## 4. CTM construction (page width `w`, height `h`)

Apply to content in order **offset → rotation → skew**:

1. **Offset**: translate `(offsetX_pt, offsetY_pt)`
2. **Rotation**: about top center `(w/2, h)` by `θ_rad` CCW  
   `T(w/2,h) · R(θ) · T(-w/2,-h)`
3. **Skew**: top fixed, bottom shifts by `skew_pt` in x  
   `s = skew_pt / h`  
   matrix `[1, 0, -s, 1, s*h, 0]`

Composite (column vectors): `M = M_skew · M_rot · M_offset`.

Identity when all inputs are 0.

---

## 5. `generateMarkers` integration

Extended options include `printerCompensation: PrinterCompensationSettings` (or equivalent).

Pipeline:

```text
1. Existing compose loop (prepare, cut clip, drawPage + delta) on working doc
2. Build output PDFDocument
3. For each page i (0-based):
     transform = (i+1) % 2 === 1 ? odd : even
     embed composed page
     addPage([w, h])  // same size
     pushGraphicsState
     rectangle(0,0,w,h); clip; endPath
     if non-identity: concatTransformationMatrix(...M)
     drawPage(embedded, { x: 0, y: 0, width: w, height: h })
     popGraphicsState
4. save output → blob URL (existing window.open flow)
```

**Guarantees**:
- Page size unchanged; content outside clip discarded.
- Preview unchanged when atom changes.
- Zero settings → visually equivalent to pre-feature Generate (no compensation).

---

## 6. Non-goals

- Live preview of printer transforms
- Per-page overrides beyond odd/even
- Persisting values across browser sessions (v1)

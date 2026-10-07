# Contract: Booklet Imposition Workspace

**Feature**: `005-booklet-imposition`  
**Date**: 2026-10-07

## 1. Workspace UI (aesthetic parity with Markers)

`BookletWorkspace` MUST mirror `MarkersWorkspace` layout and chrome:

| Region | Requirement |
|--------|-------------|
| Grid | `{ xs: '1fr', md: '340px 1fr' }`, `gap: 3` |
| Left | Settings stack: section cards via `sectionCardSx` + icon header (same pattern as Markers `Settings`) |
| Right | Preview card: `sectionCardSx(accents.preview)`, title “Sheet preview” (or equivalent), same title weight/color treatment as “Overlay preview” |
| Accents | Source upload → `accents.main`; Height/Gap → `accents.marker`; Generate → `accents.generate`; Preview → `accents.preview` |
| Controls | Reuse `UploadInput` / button styles, MUI number fields, Generate button + progress bar patterns from Markers |

MUST NOT introduce a separate visual system (different radii, card nesting, or typography) for Booklet.

---

## 2. Configuration bindings

| Control | Atom / field | Input |
|---------|--------------|-------|
| Upload PDF | `bookletSourcePdfAtom` | Same upload UX as Markers main/marker |
| Content height (mm) | `bookletContentHeightMmAtom` | number, fractional (`step` ≤ 0.1) |
| Inter-page gap (mm) | `bookletGapMmAtom` | number, fractional; signed |
| Generate | calls `generateBooklet` | Disabled without source PDF |

When `layoutClamped` is true, UI MUST show a **visible warning** (e.g. `Alert` / helper text) that height and/or gap were adjusted to fit A4 landscape; Generate remains enabled.

Optional short print hint near Generate: duplex, **short-edge flip**.

---

## 3. Atoms (TypeScript shapes)

```ts
// bookletSourcePdfAtom — File | null (and/or loaded metadata)
// bookletContentHeightMmAtom — number
// bookletGapMmAtom — number (default 0)

type BookletLayoutInput = {
  contentHeightMm: number;
  gapMm: number;
  sourcePageWidthPt: number;
  sourcePageHeightPt: number;
};

type BookletLayoutResult = {
  contentHeightPt: number;
  gapPt: number;
  leftRect: { x: number; y: number; w: number; h: number };
  rightRect: { x: number; y: number; w: number; h: number };
  layoutClamped: boolean;
  clampWarning: string | null;
};
```

Markers atoms (`mainPDFAtom`, `markerPDFAtom`, `offsetAtom`, `printerTransformAtom`, cut atoms) MUST NOT be required for Booklet Generate.

---

## 4. Geometry helpers

```text
A4_LANDSCAPE_W_MM = 297
A4_LANDSCAPE_H_MM = 210
BLEED_MM = 5
MM_TO_PT via existing mmToPdfPoints

computeBookletLayout(input) → BookletLayoutResult
  - scale so content height = contentHeightMm (then clamp if needed)
  - place left/right with gapMm (signed)
  - outer bleed reserved on outer sides only
  - set layoutClamped + clampWarning when user values exceed fit
```

Preview and Generate MUST call the **same** layout helper (SC-004).

---

## 5. Imposition order

Pad to `N = ceil(n/4)*4`. Sheet `i` (0-based), 1-based page numbers:

```text
Front left  = N - 2i
Front right = 2i + 1
Back left   = 2i + 2
Back right  = N - 2i - 1
```

Blank when page number refers to a pad slot beyond real source pages.

Duplex assumption: **short-edge flip**.

---

## 6. `generateBooklet` pipeline

```text
1. Load source PDF (pdf-lib)
2. Pad page count to multiple of 4
3. computeBookletLayout(...)
4. For each sheet i:
     add A4 landscape page (front)
     draw left/right pages (or blank) at leftRect/rightRect
     draw outer 5 mm bleed (not gap-facing)
     draw cutting crosses at trim corners
     add A4 landscape page (back)
     same for back slots
5. save → blob URL → window.open(_, '_blank')  // same as Markers
```

**Guarantees**:
- Every page MediaBox = A4 landscape.
- Gap-facing edges have no bleed band into the gap.
- Oversized settings → clamped output still fits; warning already shown in UI.

---

## 7. Sheet preview

| Rule | Requirement |
|------|-------------|
| Default | One sheet (`sheetIndex = 0`) |
| Updates | Live on height/gap change (&lt; ~1s perceived for tens of pages metadata; render may show two page canvases) |
| Empty | Waiting/empty state when no PDF |
| Aids | Show gap, outer bleed indication, crosses consistently with Generate intent |

---

## 8. Non-goals

- Applying Markers cut regions or printer compensation to booklet output
- Multi-sheet preview gallery / duplex flip simulation
- Splitting pre-imposed double-page source PDFs
- Session persistence of Booklet settings (v1)

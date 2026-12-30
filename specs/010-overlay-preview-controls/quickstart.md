# Quickstart Validation: Overlay Preview Controls and Static-Site Projects

**Feature**: `010-overlay-preview-controls`  
**Date**: 2026-12-30

## Prerequisites

- `npm install`
- Sample main PDF and marker PDF with visible landmarks (corner marks help)
- Optional: a main page that is not A4, so 90° rotation overflow is obvious
- Optional: GitHub Pages build (`GITHUB_PAGES=true npm run build`) or the live site

See [data-model.md](./data-model.md), [contracts/overlay-preview-controls-contract.md](./contracts/overlay-preview-controls-contract.md), [contracts/project-file-v2-contract.md](./contracts/project-file-v2-contract.md).

## Setup

```bash
npm install
npm run dev
```

Open the Vite URL (typically `http://localhost:5173`).

## Validation scenarios

### V1 — Independent 90° rotation (US1)

1. Load both PDFs. Confirm both rotations are 0°.
2. Rotate only the main PDF by 90°. Marker stays unrotated.
3. Rotate only the marker PDF by 90°. Main stays at its current turn.
4. Generate. Confirm each document’s orientation in the output matches the preview.

**Pass**: Independent quarter turns; Generate matches preview orientation.

### V2 — Main 90° / 270° uses cropped A4 (US1)

1. Load a non-A4 or A4 main PDF. Rotate main to 90°.
2. Confirm the preview stage is A4 portrait or landscape (closer orientation).
3. If content overflows A4, confirm a warning appears and Generate stays enabled.
4. Generate. Confirm output pages are A4 and the kept region is the **center** of the rotated page (not scaled).
5. Rotate main back to 0°. Confirm page size returns to the original main size.

**Pass**: Preview and Generate share the same A4 center crop; warning only when cropping.

### V3 — Cuts and nudges follow the rotated preview (US1)

1. Rotate main to 90°. Draw a cut on a landmark.
2. Nudge the marker with arrow keys (preview focused). Confirm 1-point steps.
3. Generate with Enable cut on. Confirm the hole matches the preview rectangle.

**Pass**: Cuts and nudges use destination-page coordinates.

### V4 — Zoom is preview-only (US2)

1. Zoom in. Confirm both layers grow and the viewport can scroll.
2. Nudge and draw a cut while zoomed. Confirm document-space results stay correct.
3. Generate. Confirm output size and placement ignore zoom.
4. Save and Open. Confirm zoom returns to fit.

**Pass**: Zoom helps alignment and never changes the PDF or the project file.

### V5 — Marker opacity is preview-only (US3)

1. Lower marker opacity. Confirm the main page shows through.
2. Enable cut. Confirm cut outlines stay visible.
3. Generate. Confirm marker ink is fully opaque.
4. Save and Open. Confirm opacity returns to the default.

**Pass**: Opacity is a visual aid only.

### V6 — Local self-contained save/open (US4)

1. Load PDFs, set rotations and other options, Save to a path.
2. Confirm the `.cmsproj` is a ZIP containing PDF entries (not paths-only JSON).
3. New, then Open the file. Confirm PDFs and settings restore with no PDF re-pick.
4. Move or rename the original PDFs. Open again. Confirm restore still works.

**Pass**: v2 file is self-contained; rotations restore exactly.

### V7 — GitHub Pages save/open (US4)

1. Open the published site (or a static `dist` without the local API).
2. Confirm New, Open, Save, and Save as are enabled.
3. Load PDFs, change settings, Save, keep the downloaded `.cmsproj`.
4. New, Open that file. Confirm PDFs and settings restore with no PDF re-pick.

**Pass**: Pages Open/Save work without the local file service.

### V8 — Legacy v1 project (US4)

1. Open an old path-only `.cmsproj`.
2. Local run: PDFs may load from stored paths.
3. Pages: settings restore; missing PDFs are requested by name.
4. Corrupt file: error; current workspace unchanged.

**Pass**: v1 still opens; failures do not wipe work.

### V9 — Visual aids stay separate (US5)

1. Set rotation, zoom, and opacity.
2. Replace a PDF. Confirm rotations, zoom, and opacity reset.
3. Open the Booklet tab. Confirm Markers overlay controls are not required there.

**Pass**: Session visual aids never leak into Generate or the project file.

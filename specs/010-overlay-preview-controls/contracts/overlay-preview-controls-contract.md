# Contract: Overlay Preview Rotate, Zoom, and Opacity

**Feature**: `010-overlay-preview-controls`  
**Date**: 2026-12-30

## 1. UI — Markers overlay preview

### Inputs

| Input | Source |
|-------|--------|
| Main / marker files | existing PDF atoms |
| Alignment delta | `offsetAtom` |
| Main rotation | `mainRotationAtom` QuarterTurn |
| Marker rotation | `markerRotationAtom` QuarterTurn |
| Zoom | `previewZoomAtom` (session) |
| Marker opacity | `markerOpacityAtom` (session) |
| Cuts | existing cut atoms |

### Controls

| Control | Behavior |
|---------|----------|
| Main rotate CCW / CW | Main rotation ±90°, wrap 0–270 |
| Marker rotate CCW / CW | Marker rotation ±90°, wrap 0–270 |
| Zoom in / out | Factor ±0.25, clamp 0.25–4 |
| Marker opacity | Slider 0–1; default 0.85 |

Controls that need both PDFs stay disabled until the overlay preview is showing.

### Preview output

| Condition | Stage |
|-----------|--------|
| Main rotation 0° or 180° | Original main page 1 size; main content rotated as set |
| Main rotation 90° or 270° | A4 portrait or landscape per closer orientation; center crop; warning if overflow |
| Marker | Full rotated marker page 1, opacity from slider |
| Zoom ≠ 1 | Stage scaled; viewport scrolls |

Arrow keys still move the marker by 1 PDF point when the preview is focused. Cut drawing maps through the effective display scale onto the destination page.

### Non-goals

- Booklet preview rotate/zoom/opacity
- Printer-compensation preview
- Persisting zoom or opacity

## 2. Generate

`generateMarkers` MUST accept main rotation and marker rotation.

| Step | Rule |
|------|------|
| Main 0/180 | Rotate content; keep original page size |
| Main 90/270 | Rotate, center on A4, crop overflow, no scale |
| Marker | Rotate, then existing top-left crop to destination size |
| Overlay | Existing delta placement |
| Cuts | Clip in destination page space |
| Opacity / zoom | Ignored |
| Printer compensation | After composition, unchanged |

Output page size: original main size, or A4 when main rotation is 90° or 270°.

## 3. Geometry helpers (pure)

| Helper | In | Out |
|--------|----|-----|
| Normalize quarter turn | number | 0 \| 90 \| 180 \| 270 |
| Rotated page size | width, height, turn | swapped size when 90/270 |
| A4 destination | rotated main size | A4 pts + overflow flag |
| Center crop box | rotated size, A4 size | PDF crop box or pad offsets |

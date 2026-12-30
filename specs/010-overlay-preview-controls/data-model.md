# Data Model: Overlay Preview Rotate, Zoom, Opacity, and Static-Site Project Files

**Feature**: `010-overlay-preview-controls`  
**Date**: 2026-12-30

## QuarterTurn

Allowed document rotation in degrees, counter-clockwise.

| Value | Meaning |
|-------|---------|
| `0` | Original orientation |
| `90` | Quarter turn CCW |
| `180` | Half turn |
| `270` | Quarter turn CW (≡ −90° CCW) |

Validation: any other number is rejected or snapped to the nearest of these four. Default `0`.

## MainDocumentRotation

| Field | Type | Notes |
|-------|------|--------|
| `degrees` | QuarterTurn | Independent of marker rotation |

When `degrees` is `90` or `270`, destination page is A4 (see A4Destination). When `0` or `180`, destination page keeps the original main page size.

Reset to `0` when the main PDF is replaced or a new project starts. Persisted in the project file.

## MarkerDocumentRotation

| Field | Type | Notes |
|-------|------|--------|
| `degrees` | QuarterTurn | Independent of main rotation |

Reset to `0` when the marker PDF is replaced or a new project starts. Persisted in the project file.

## A4Destination

Computed, not stored.

| Field | Type | Notes |
|-------|------|--------|
| `widthMm` | `210` or `297` | Portrait if rotated main height ≥ width; else landscape |
| `heightMm` | `297` or `210` | Paired with width |
| `widthPts` / `heightPts` | number | mm converted at 72/25.4 |
| `cropOverflow` | boolean | True when rotated main width or height exceeds A4 |

Placement: rotated main page centered on the A4 sheet. Overflow cropped equally on opposite edges. No scaling.

## PreviewZoom

Session only. Not persisted.

| Field | Type | Notes |
|-------|------|--------|
| `factor` | number | Default `1` (fit-to-window). Clamp `0.25`–`4` |

Effective display scale = fitScale × factor. Reset on PDF replace, New, and Open.

## MarkerPreviewOpacity

Session only. Not persisted.

| Field | Type | Notes |
|-------|------|--------|
| `opacity` | number | `0`–`1`. Default `0.85` (current preview default) |

Main layer stays opacity `1`. Generate ignores this value.

## AlignmentDelta

Unchanged: `{ x, y }` in PDF points on the **destination** page.

## CutRectangle

Unchanged shape: `{ id, x, y, width, height }` in destination-page PDF points, bottom-left origin. Cleared when main rotation changes.

## EmbeddedDocument

| Field | Type | Notes |
|-------|------|--------|
| `role` | `main` \| `marker` \| `booklet` | |
| `fileName` | string | Original name for display |
| `bytes` | binary PDF | Full file content |

Present only when that PDF was loaded at save time.

## ProjectFileV2

ZIP `.cmsproj`, format version `2`.

**`project.json`**

| Field | Type | Notes |
|-------|------|--------|
| `format` | `'cricut-marker-studio-project'` | |
| `version` | `2` | |
| `name` | string | |
| `savedAt` | ISO string | |
| `activeTab` | `'markers'` \| `'booklet'` | |
| `documents.main.fileName` | string \| null | |
| `documents.marker.fileName` | string \| null | |
| `documents.booklet.fileName` | string \| null | |
| `settings.offset` | AlignmentDelta | |
| `settings.mainRotation` | QuarterTurn | |
| `settings.markerRotation` | QuarterTurn | |
| `settings.enableCut` | boolean | |
| `settings.cutRegions` | CutRectangle[] | |
| `settings.printerCompensation` | odd/even transforms | |
| `settings.bookletGapMm` | number | |
| `settings.bookletContentHeightMm` | number | |

ZIP entries when loaded: `main.pdf`, `marker.pdf`, `booklet.pdf`.

Must **not** contain `previewZoom` or `markerOpacity`.

## ProjectFileV1 (legacy)

Existing JSON `.cmsproj` version `1`: paths + settings, no PDF bytes. Open restores settings; PDFs load from local paths when possible, otherwise the user re-selects by name. `settings.rotation` maps to marker rotation when it is a QuarterTurn.

## Relationships

```text
Main PDF ── MainDocumentRotation ──► destination page (original or A4)
Marker PDF ── MarkerDocumentRotation ──► rotated marker
destination page + rotated marker + AlignmentDelta + CutRectangle[] ──► Generate
PreviewZoom + MarkerPreviewOpacity ──► preview only
ProjectFileV2 embeds Main/Marker/Booklet PDFs + settings (incl. both rotations)
```

## State transitions

| Event | Rotations | Zoom | Opacity | Cuts |
|-------|-----------|------|---------|------|
| Load / replace main PDF | both → 0 | → 1 | → 0.85 | clear |
| Load / replace marker PDF | both → 0 | → 1 | → 0.85 | clear |
| Change main rotation | update main | unchanged | unchanged | clear |
| Change marker rotation | update marker | unchanged | unchanged | keep |
| Change zoom / opacity | unchanged | update | update | keep |
| New project | → 0 | → 1 | → 0.85 | clear |
| Open v2 project | restore | → 1 | → 0.85 | restore |
| Generate | read | ignore | ignore | apply if enabled |

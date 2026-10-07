# Data Model: Interactive Overlay Preview

**Feature**: `002-overlay-preview`  
**Date**: 2026-10-06

## Entities

### MainPDF (existing)

| Field | Type | Notes |
|-------|------|-------|
| file | `File` | Source for page-1 preview and Generate |
| url | `string` | Object URL (upload preview); not the alignment surface |

### MarkerPDF (existing)

| Field | Type | Notes |
|-------|------|-------|
| file | `File` | Source for full page-1 overlay in preview and Generate |
| url | `string` | Object URL |

### AlignmentDelta

Cumulative marker offset from the default draw position, in **PDF points**.

| Field | Type | Constraints |
|-------|------|-------------|
| x | `number` | Integer steps of ±1 per ←/→; default `0` |
| y | `number` | Integer steps of ±1 per ↓/↑ (↑ increases `y`); default `0` |

**Source**: `src/store/atoms/offsetAtom.ts` (`{ x, y }`)

**Lifecycle**:
- Init / file replace → `{ x: 0, y: 0 }`
- Arrow nudge → update one axis by ±1
- Generate → read current value; do not auto-reset after Generate (user may nudge and regenerate)

### OverlayPreviewSession

In-memory UI session for the interactive preview (not necessarily a persisted store).

| Field | Type | Notes |
|-------|------|-------|
| mainPageIndex | `number` | Always `0` (page 1) for v1 |
| markerPageIndex | `number` | Always `0` for v1 |
| mainRaster | canvas / bitmap | Rendered once per main file |
| markerRaster | canvas / bitmap | Full first marker page; rendered once per marker file |
| displayScale | `number` | CSS px per PDF point |
| focused | `boolean` | Whether arrow keys are active |
| delta | `AlignmentDelta` | Bound to `offsetAtom` |

### FinalOverlayPDF

| Field | Type | Notes |
|-------|------|-------|
| blobUrl | `string` | Result of Generate; opened in new browser tab |
| appliedDelta | `AlignmentDelta` | Snapshot used for that generate (logical) |

### PDF Viewer (new tab)

Not an in-app entity; browser tab displaying `blobUrl`.

## Relationships

```text
MainPDF.file ──page 1──> OverlayPreviewSession.mainRaster
MarkerPDF.file ──page 1 (full)──> OverlayPreviewSession.markerRaster
offsetAtom <──nudge──> OverlayPreviewSession.delta
Generate(MainPDF, MarkerPDF, AlignmentDelta) ──> FinalOverlayPDF.blobUrl ──window.open──> Browser PDF Viewer
```

## Validation Rules

1. Interactive composite preview requires both MainPDF and MarkerPDF.
2. Delta resets to zero when either file is replaced.
3. Preview must not apply Generate-time crop to the marker raster.
4. Generate applies crop (existing) then adds delta to draw `x`/`y`.
5. Arrow nudges only when overlay preview is focused.

## State Transitions

```text
[No files] → upload main and/or marker
[Main only] → show non-composite waiting/main-only state (no fake overlay)
[Both loaded] → render page-1 rasters → [Aligning] (delta editable)
[Aligning] → Generate → [Opening tab] → still [Aligning] with same delta
[Aligning] → replace file → delta=0 → re-render rasters
```

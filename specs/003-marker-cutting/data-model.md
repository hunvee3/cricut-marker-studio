# Data Model: Enable Cut Regions on Marker Overlay

**Feature**: `003-marker-cutting`  
**Date**: 2026-10-06

## Entities

### EnableCutSetting

| Field | Type | Constraints |
|-------|------|-------------|
| enabled | `boolean` | Default `false` |

**Source**: `enableCutAtom`

### CutRectangle

Rectangular cut region in **main-page PDF points**, origin bottom-left.

| Field | Type | Constraints |
|-------|------|-------------|
| id | `string` | Unique per session |
| x | `number` | ≥ 0 (may be clamped to page) |
| y | `number` | ≥ 0 (PDF bottom-left) |
| width | `number` | ≥ 3 pt when committed |
| height | `number` | ≥ 3 pt when committed |

### CutRegionSet

| Field | Type | Notes |
|-------|------|-------|
| regions | `CutRectangle[]` | All committed rectangles; order irrelevant for even-odd union |

**Source**: `cutRegionsAtom`

### AlignmentDelta (existing)

Used at Generate with cuts for WYSIWYG placement of the marker under the cut windows.

### OverlayPreviewSession (extended)

| Field | Notes |
|-------|-------|
| enableCut | From atom |
| draftRect | In-progress drag in CSS/page pts (optional UI-only) |
| regions | From `cutRegionsAtom` |
| displayScale | CSS px per PDF point |

### FinalOverlayPDF

Marker content clipped by union of cut rectangles when Enable cut is on; clear holes show main page.

## Relationships

```text
EnableCutSetting ──gates──> drawing + Generate clip
CutRegionSet ──drawn on──> OverlayPreview (red translucent guides)
CutRegionSet + AlignmentDelta + Marker ──clip+draw──> FinalOverlayPDF
Main/Marker file replace ──clears──> CutRegionSet
```

## Validation Rules

1. Commit only if width ≥ 3 and height ≥ 3 PDF points.
2. Intersect with page bounds before commit (keep only on-page portion).
3. Generate applies cuts iff `enabled === true` and `regions.length > 0`.
4. Cuts never modify main page content streams; only clip marker paint.
5. Clear all → empty set.

## State Transitions

```text
[Cut off] → toggle on → [Cut on, idle]
[Cut on, idle] → drag → [Drafting] → mouseup valid → [Cut on, N regions]
[Cut on] → Clear all → [Cut on, 0 regions]
[Cut on] → toggle off → [Cut off] (regions retained)
[Any] → replace PDF → regions cleared, enableCut unchanged
```

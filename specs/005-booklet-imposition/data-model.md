# Data Model: Booklet Imposition Workspace

**Feature**: `005-booklet-imposition`  
**Date**: 2026-10-07

## Entities

### SourceBookletPdf

User-uploaded document for the Booklet tab only.

| Field | Type | Notes |
|-------|------|-------|
| file | `File` \| `null` | Exactly one source at a time |
| pageCount | `number` | Known after load |
| bytes / pdf-lib doc | loaded as needed | Independent of Markers `mainPDFAtom` |

**Rules**: Each PDF page = one booklet content page (1:1). Non-PDF / corrupt → clear error; Generate unavailable.

### BookletLayoutSettings

| Field | Type | Unit | Default | Constraints |
|-------|------|------|---------|-------------|
| contentHeightMm | `number` | mm | Sensible fit (e.g. ~190 or derived from A4 landscape minus bleed) | Fractional allowed; may be clamped |
| gapMm | `number` | mm | `0` | Signed: `−` overlap, `0` touch, `+` separate; may be clamped |

**Source**: `bookletContentHeightMmAtom`, `bookletGapMmAtom`

### BookletLayoutResult

Computed from sheet size + settings (shared by preview and Generate).

| Field | Type | Notes |
|-------|------|-------|
| sheetWidthPt | `number` | A4 landscape width |
| sheetHeightPt | `number` | A4 landscape height |
| contentHeightPt | `number` | After clamp |
| gapPt | `number` | After clamp |
| scale | `number` | Uniform scale so page height → content height |
| leftRect | `{ x, y, w, h }` | Content placement (trim), PDF points |
| rightRect | `{ x, y, w, h }` | Content placement (trim), PDF points |
| bleedMm | `5` | Constant; outer edges only |
| layoutClamped | `boolean` | True when user values were reduced to fit |
| clampWarning | `string` \| `null` | User-visible message when clamped |

### BookletSheetSlot

One content placement on a physical sheet side.

| Field | Type | Notes |
|-------|------|-------|
| sheetIndex | `number` | 0-based |
| side | `'front' \| 'back'` | |
| position | `'left' \| 'right'` | |
| sourcePageNumber | `number` \| `null` | 1-based; `null` = blank pad |

### BookletImposition

| Field | Type | Notes |
|-------|------|-------|
| paddedPageCount | `number` | `ceil(pageCount/4)*4` |
| sheetCount | `number` | `paddedPageCount / 4` |
| slots | `BookletSheetSlot[]` | Ordered for short-edge duplex (see research R2) |

### BookletPreviewState

| Field | Type | Notes |
|-------|------|-------|
| sheetIndex | `number` | Default `0` (one-sheet preview) |
| layout | `BookletLayoutResult` | Live from height/gap |
| empty | `boolean` | True when no source PDF |

### FinalBookletPdf

Generated A4 landscape duplex-ready PDF (blob URL opened in new tab). Does **not** apply Markers cuts or printer compensation.

## Relationships

```text
SourceBookletPdf ──► BookletImposition (pad + order)
BookletLayoutSettings ──► BookletLayoutResult (scale, place, clamp)
BookletLayoutResult + BookletImposition ──► FinalBookletPdf (Generate)
BookletLayoutResult + sheet 0 slots ──► BookletPreviewState
Markers atoms ──isolated from──► Booklet atoms
```

## Validation Rules

1. Generate disabled until source PDF loaded.
2. Empty / non-numeric height or gap → treat as last valid or defaults; do not crash.
3. If layout would not fit → clamp + `layoutClamped`; Generate still allowed.
4. Bleed only on outer edges; never on gap-facing sides.
5. Page count not multiple of 4 → pad blanks (FR-015).

## State Transitions

```text
[No PDF] → upload → [Loaded + preview sheet 0]
[Loaded] → edit height/gap → [Layout recompute; maybe clamp warning]
[Loaded] → Generate → [Blob URL / new tab]
[Loaded] → replace PDF → [New source; height/gap retained; preview refresh]
[Booklet settings] ↔ switch to Markers → [Both workspaces keep independent state]
Browser reload → defaults (v1; no persistence required)
```

# Data Model: Printer Calibration

**Feature**: `006-printer-calibration`  
**Date**: 2026-10-08

## Entities

### FlipStyle

| Field | Type | Notes |
|-------|------|-------|
| value | `'long-edge' \| 'short-edge'` | Required before print; stored for analysis |

### PageSize

| Field | Type | Notes |
|-------|------|-------|
| widthPt | number | From Markers main PDF page |
| heightPt | number | From Markers main PDF page |
| widthMm | number | Derived via `pt * 25.4 / 72` |
| heightMm | number | Derived |

**Validation**: Both dimensions > 0; calibration blocked if unavailable.

### CalibrationMarkLayout

Ideal mark set for one side at a given page size.

| Field | Type | Notes |
|-------|------|-------|
| side | `'front' \| 'back'` | |
| marks | `IdealMark[]` | ≥ 3 (prefer 4 corners) for rigid fit |
| flipStyle | FlipStyle | Affects back-page print orientation |

#### IdealMark

| Field | Type | Notes |
|-------|------|-------|
| id | string | Stable id (e.g. `tl`, `tr`, `br`, `bl`) |
| xMm | number | From page left |
| yMm | number | From page top (UI/spec Y-down); convert for PDF as needed |
| kind | `'corner' \| 'cross'` | Detection hint |

### CalibrationUploadPair

| Field | Type | Notes |
|-------|------|-------|
| front | `File` \| `ImageBitmap` \| null | Front slot |
| back | `File` \| `ImageBitmap` \| null | Back slot |

**Validation**: Both non-null before analyze; MIME in allowed image set.

### MeasuredSidePose

Result of analyzing one slot against ideal layout.

| Field | Type | Notes |
|-------|------|-------|
| side | `'front' \| 'back'` | From slot |
| dxMm | number | Printed content shift vs ideal (+X right) |
| dyMm | number | (+Y down) |
| rotationDeg | number | (+ CCW, top-center convention after convert) |
| confidence | number | 0–1 optional diagnostic |
| ok | boolean | false → no proposal for this side |

### ProposedCompensation

| Field | Type | Notes |
|-------|------|-------|
| odd | `{ offsetXMm, offsetYMm, rotationDeg }` | Absolute proposal (no skew) |
| even | `{ offsetXMm, offsetYMm, rotationDeg }` | Absolute proposal |
| wasClamped | boolean | Any component hit clamp |
| clampNotes | string[] | Human-readable which fields capped |
| approximationNotice | true | Always present for UI copy (FR-012) |

**Derivation**: From successful `MeasuredSidePose` for front and back via inverse mapping ([research.md](./research.md) R3–R4). Both sides must `ok` or entire analysis fails (FR-011).

### PrinterCompensationSettings (existing)

Owned by `printerTransformAtom` (`004`).

| Field | Type | Calibration apply behavior |
|-------|------|----------------------------|
| odd.offsetXMm / offsetYMm / rotationDeg | number | **Overwrite** from proposal |
| even.offsetXMm / offsetYMm / rotationDeg | number | **Overwrite** from proposal |
| odd.skewMm / even.skewMm | number | **Unchanged** |

## State machine (calibration flow)

```text
idle
  → select_flip
  → ready_to_print   (page size known + flip set)
  → printed_hint     (PDF opened/downloaded; soft state)
  → uploading        (0–2 slots filled)
  → ready_to_analyze (both slots valid)
  → analyzing
  → review_proposal  (success) | failed (message; stay with uploads)
  → applied          (atom updated) → idle
  → cancelled        (atom untouched) → idle
```

**Invariant**: Atom changes only on transition to `applied`.

## Clamp constants

| Key | Value |
|-----|-------|
| `MAX_OFFSET_MM` | 15 |
| `MAX_ROTATION_DEG` | 5 |

## Relationships

```text
PageSize + FlipStyle → CalibrationMarkLayout → Calibration PDF (2 pages)
CalibrationUploadPair + FlipStyle + CalibrationMarkLayout → MeasuredSidePose×2
MeasuredSidePose×2 → ProposedCompensation → (on Apply) PrinterCompensationSettings
```

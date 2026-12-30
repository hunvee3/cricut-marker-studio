# Data Model: Duplex Mark Registration Calibration

**Feature**: `007-duplex-mark-calibration`  
**Date**: 2026-10-08

## Entities

### FlipStyle

| Field | Type | Notes |
|-------|------|-------|
| value | `'long-edge' \| 'short-edge'` | Required before print |

### PageSize

| Field | Type | Notes |
|-------|------|-------|
| widthPt / heightPt | number | From Markers main PDF |
| widthMm / heightMm | number | Derived |

**Validation**: Both dimensions > 0; calibration blocked if unknown.

### RegistrationMark (ideal)

| Field | Type | Notes |
|-------|------|-------|
| id | string | e.g. `M00`…`M22` (row-major 3×3) |
| row / col | 0..2 | Grid index |
| xMm / yMm | number | From sheet top-left, Y-down |

**Constraint**: Exactly **9** marks in a 3×3 grid for v1.

### SheetFrame

| Field | Type | Notes |
|-------|------|-------|
| originPx | `{ x, y }` | Paper TL in image pixels |
| mmPerPxX / mmPerPxY | number | Scale from page size and/or marks |
| widthPx / heightPx | number | Paper size in image |

### PhysicalMarkObservation

| Field | Type | Notes |
|-------|------|-------|
| id | string | Matched ideal id |
| xMm / yMm | number | In sheet frame after flip normalize |
| side | `'front' \| 'back'` | |

### SidePrintTransform

| Field | Type | Notes |
|-------|------|-------|
| offsetXMm / offsetYMm | number | Intended → measured, TL frame |
| rotationDeg | number | About TL, +CCW |
| rmsMm | number | Fit residual |
| markCount | number | Marks used (≥7 required) |

### BackCorrection / ProposedCompensation

| Field | Type | Notes |
|-------|------|-------|
| odd | `{ offsetXMm, offsetYMm, rotationDeg }` | Always 0,0,0 from calibration |
| even | `{ offsetXMm, offsetYMm, rotationDeg }` | From `C ≈ B⁻¹ ∘ F`, TL rotation |
| wasClamped | boolean | Hit ±10 mm or ±3° |
| clampNotes | string[] | |
| rmsMm | number | Residual after model |
| approximationNotice | true | Always |

**Validation**:
- Fail (no proposal) if either side `markCount < 7` or `rmsMm > 1.0`
- Clamp even offsets to [-10, 10], rotation to [-3, 3]

### PrinterCompensationSettings (existing)

Apply overwrites odd/even offset+rotation; preserves skew. Generate uses TL rotation pivot.

## State machine

```text
idle → select_flip → ready_to_print → uploading → analyzing
  → review_proposal | failed
  → applied | cancelled → idle
```

**Invariant**: Atom changes only on `applied`.

## Relationships

```text
PageSize + FlipStyle → Calibration PDF (9 marks × 2 sides)
Scan + SheetFrame → PhysicalMarkObservation[]
Observations + ideal marks → SidePrintTransform (F, B)
F, B → ProposedCompensation → (Apply) PrinterCompensationSettings
```

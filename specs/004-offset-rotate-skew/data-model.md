# Data Model: Final PDF Offset, Rotate, and Skew

**Feature**: `004-offset-rotate-skew`  
**Date**: 2026-10-06

## Entities

### PageTransform

Printer-compensation parameters for one page group (odd or even).

| Field | Type | Unit | Default | Constraints |
|-------|------|------|---------|-------------|
| offsetXMm | `number` | mm | `0` | Fractional allowed; + right, − left |
| offsetYMm | `number` | mm | `0` | Fractional allowed; + down, − up (content move) |
| rotationDeg | `number` | degrees | `0` | Fractional allowed; + counter-clockwise about top center |
| skewMm | `number` | mm | `0` | Fractional allowed; top fixed; + bottom right, − bottom left |

**Identity**: all four fields `=== 0` (or effectively zero) → no CTM post-pass for that group.

### PrinterCompensationSettings

| Field | Type | Notes |
|-------|------|-------|
| odd | `PageTransform` | Applied to final pages 1, 3, 5, … |
| even | `PageTransform` | Applied to final pages 2, 4, 6, … |

**Source**: `printerTransformAtom`

### FinalPageIndex

| Field | Type | Notes |
|-------|------|-------|
| index0 | `number` | 0-based loop index in Generate |
| pageNumber | `number` | `index0 + 1` (1-based) |
| group | `'odd' \| 'even'` | `pageNumber % 2 === 1` → odd |

### AlignmentDelta (existing, out of scope for this feature)

Marker nudge in PDF points (`offsetAtom`). Distinct from `PageTransform.offset*Mm`.

## Relationships

```text
PrinterCompensationSettings.odd  ──applies to──► odd Final pages
PrinterCompensationSettings.even ──applies to──► even Final pages
Generate compose (crop/delta/cut) ──then──► PageTransform CTM + clip
OverlayPreview ──ignores──► PrinterCompensationSettings
```

## Validation Rules

1. Non-numeric / empty UI input → treat as `0` for that field.
2. No hard reject on large values; overflow clipped (FR-011).
3. Odd and even are independent (FR-010).
4. Transform order when combining: offset → rotation → skew (FR-012).

## State Transitions

```text
[Defaults all zero] → user edits fields → [Session values]
[Session values] → Generate → applied per page group on final PDF
[Session values] → change OverlayPreview → no visual change from these fields
Browser reload → back to defaults (v1; no persistence required)
```

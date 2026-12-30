# Cards print style plan

Feature: `feature/cards-print-style`

Replace the Bleed and spacing stub with controls for bleed, page margin, card gap, outer frames, and background color. Preview and Generate will read these settings later.

## Files

- `src/components/organisms/cards/CardPrintPanel.tsx` — bleed, margin, gap, outer-frame toggle, background color

Do not edit `CardSizePanel.tsx` or other feature panels. Import `computeCardGrid` and size/clamp helpers. Read and write `cardsLayoutAtom`.

## Settings (`cardsLayoutAtom`)

| Field | Rule | Default |
|-------|------|---------|
| `bleedMm` | finite, `>= 0`, decimals allowed | `3` |
| `marginMm` | finite, `>= 0`, decimals allowed (page / safety margin) | `5` |
| `gapMm` | finite, `>= 0`, decimals allowed (`0` is valid) | `0` |
| `outerFrame` | boolean | `false` |
| `backgroundColor` | hex color (`#rgb` or `#rrggbb`) | `#ffffff` |

Non-finite mm values fall back to the last committed value (or the default). Negative spacing clamps to `0`. Invalid hex falls back to the last valid color.

## Auto grid

When `autoGrid` is true, changing bleed, margin, or gap recomputes rows and columns with `computeCardGrid` and writes them back to `cardsLayoutAtom`, the same way `CardSizePanel` does after a size change. Use `sizeForPreset` so poker and Euro keep their preset dimensions.

When auto-grid is off, spacing changes leave `rows` and `cols` alone. Outer frames and background color do not affect the grid.

## UI

Match `CardsPanelSection`, the existing cut accent, and the Booklet / Card size numeric-field pattern: draft string while typing, commit on blur or Enter, `step` `0.1`.

- Bleed and margin sit on one row; gap is full width.
- Outer frames use the same switch styling as auto-grid.
- Background uses a native color swatch plus a hex text field.

## Out of scope

Cut marks, sheet preview drawing, and PDF generate. Those features will consume `bleedMm`, `marginMm`, `gapMm`, `outerFrame`, and `backgroundColor` from the shared atom.

# Research: Card Cut SVG Helper

**Feature**: `012-cut-svg-helper`  
**Date**: 2026-12-31

All Technical Context items are known from the existing Cards workspace. Decisions below close remaining design choices.

## 1. Source of card positions

**Decision**: Build the SVG from `computeCardsLayout(settings, advancedSlots)`. That helper already returns the first-sheet trim rectangles for grid, gutterfold, stacked, and advanced layouts. Do not recompute rows, columns, or gaps in the helper.

**Rationale**: Spec FR-005 and FR-006 require the drawing to match the actual first-sheet grid. The size panel and sheet preview already use this helper, so the SVG stays aligned with those slots. Slot `widthMm` / `heightMm` are trim sizes; bleed is applied later when composing the PDF, so the rectangles stay at finished card size (clarification: trim, not bleed).

**Alternatives considered**:
- Recompute a regular grid from rows, columns, size, and gaps — would drift from gutterfold, stacked, and advanced.
- Use composed bleed boxes from `composeCardsSheets` — rejected by the trim clarification.
- Filter slots by deck occupancy — rejected by the empty-slot clarification.

## 2. Canvas size and origin

**Decision**: After reading first-sheet slots, compute the axis-aligned bounding box of those trim rectangles. Translate every slot so the box origin is `(0, 0)`. SVG `width` / `height` are that box in millimetres. Sheet margins and the unused A4 area are omitted.

**Rationale**: Clarification: tight box around the card grid only. Relative centers and gaps stay the same because every slot is shifted by the same origin. Margin-only changes move slots on the A4 page but do not change the bounding box of a regular grid, which satisfies FR-020.

**Alternatives considered**:
- Full A4 canvas — rejected by clarification.
- Tight box that still includes margin — rejected; clarification left margins out.

## 3. SVG format

**Decision**: Emit one SVG document as text:
- Root `width` and `height` in `mm`, matching the size note
- `viewBox` in the same millimetre units
- One `<rect>` per slot, `fill="#000000"`, no stroke
- `rx` and `ry` equal to the chosen corner radius
- No background rectangle, so the area outside the cards stays empty

Download file name: `card-cut-grid.svg`.

**Rationale**: Cut tools expect physical units. Black filled rounded rectangles match the spec. An empty background works as a cut mask (FR-014).

**Alternatives considered**:
- Pixel units with a 96 dpi conversion — extra rounding, weaker physical size.
- PDF instead of SVG — user asked for SVG.
- Stroke-only outlines — user asked for black filled shapes.

## 4. Corner radius state

**Decision**: Keep the radius in local Cut marks panel state. Default `0`. Do not write it to `cardsLayoutAtom` or the project file. Clamp a committed value to `[0, min(width, height) / 2]` of the smallest slot. Reject negative or non-numeric input and keep the last valid radius.

**Rationale**: Spec assumption: session-only helper setting. Radius does not affect printed cut marks. Local state avoids a project-format change.

**Alternatives considered**:
- Persist radius in layout settings and `.cmsproj` — not required.
- Default radius of 3 mm — spec default is 0 mm.

## 5. UI placement

**Decision**: Add the helper to `CardCutMarksPanel`, below the existing style and color controls:
- Numeric radius field with `FieldWithHelp`
- Info note with full SVG width and height in mm
- Download button with no help mark
- Empty-grid message and disabled download when there are no slots

The helper stays enabled when cut-mark style is None. Cut-mark color does not change the SVG.

**Rationale**: User asked for the control on the cut marks modal. Existing product rule: help marks belong on options and inputs, not on buttons.

**Alternatives considered**:
- Separate floating window — extra UI for a small helper.
- Put the helper on the Size window — user named the cut marks modal.

## 6. Deck usage

**Decision**: Do not read `cardsDeckAtom` for geometry. `computeCardsLayout` already returns every first-sheet slot, including empty ones, and ignores later sheets.

**Rationale**: Clarifications: empty slots stay; first sheet only. The deck still defines the Cards workspace the user is in, but it does not change the cut grid.

**Alternatives considered**: One rectangle per deck card — rejected by clarification.

## 7. Localization and download

**Decision**: Add English and Spanish strings for the radius label, radius help, size note, download button, and empty-grid message. Download with a Blob URL and a temporary anchor, same pattern as project save.

**Rationale**: The app is already bilingual. Client-side download works on GitHub Pages.

**Alternatives considered**: English-only helper — inconsistent with the rest of the UI.

## 8. Testing

**Decision**: No new test runner. Validate with `npm run lint`, `npm run build`, and the scenarios in [quickstart.md](./quickstart.md).

**Rationale**: `package.json` has no unit-test script. Previous features used the same validation path.

**Alternatives considered**: Add Vitest for the geometry helper — useful later, out of scope for this plan.

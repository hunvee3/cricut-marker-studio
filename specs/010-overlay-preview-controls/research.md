# Research: Overlay Preview Rotate, Zoom, Opacity, and Static-Site Project Files

**Feature**: `010-overlay-preview-controls`  
**Date**: 2026-12-30

All Technical Context items are known from the existing app. Decisions below close remaining design choices.

## 1. Project file extension and container

**Decision**: Keep the proprietary extension `.cmsproj`. Newly saved files use **format version 2** and a **ZIP container** (store/deflate) with `project.json` plus embedded PDF bytes. Version 1 JSON path-only files remain openable.

**Rationale**: Spec FR-016 allows keeping `.cmsproj` if the new format is self-contained. The local file API, Open dialog, and user muscle memory already use `.cmsproj`. ZIP stores PDFs as raw bytes (SC-010) without base64 bloat. No new npm package is required if a small ZIP helper is added in-repo, or `fflate` may be added if the helper proves too large.

**Alternatives considered**:
- New extension (`.cmsstudio`): clearer break from v1, but needs API allow-list, README, and Open filters updated for little user gain.
- JSON + base64 PDFs: simpler parse, ~33% larger, weaker “byte-for-byte PDF” story.
- Keep path-only JSON: rejected by clarification (GitHub Pages cannot reopen paths).

## 2. Version 2 `project.json` shape

**Decision**: `project.json` stores settings and document **file names** only. PDF bytes live as sibling ZIP entries (`main.pdf`, `marker.pdf`, `booklet.pdf` when loaded). Settings add `mainRotation` and `markerRotation`. Legacy `settings.rotation` on v1 files maps to **marker** rotation if it is a 90° step; otherwise 0.

**Rationale**: Matches current settings snapshot, adds the two document rotations, and never stores zoom or opacity.

**Alternatives considered**: One JSON blob with base64 fields — rejected for size. Storing absolute paths in v2 — unused on Pages and not needed when bytes are embedded.

## 3. Save / Open transport

**Decision**:
- **GitHub Pages / no local API**: Open uses a browser file picker. Save / Save as download a `.cmsproj` blob (or `showSaveFilePicker` when the browser provides it).
- **Local `npm run dev` / `preview`**: Keep the in-app path browser. Read/write **binary** project files. Raise the local write cap from 5 MB to **256 MB** so embedded PDFs fit.
- Open/Save buttons stay enabled when the local API is absent.

**Rationale**: Spec requires Open/Save on Pages. Local path save is still convenient, but the file itself must be self-contained in both modes.

**Alternatives considered**: Disable local path save entirely — worse local UX. Keep 5 MB cap — Save would fail on ordinary PDFs.

## 4. Legacy v1 open

**Decision**: Detect v1 by JSON `{` vs ZIP `PK`. Restore settings. Load PDFs from stored paths only when the local API can read them. Otherwise ask the user to re-select each missing PDF by saved name. Failed open leaves the workspace unchanged.

**Rationale**: FR-017.

## 5. Document rotation model

**Decision**: Two independent atoms: `mainRotation` and `markerRotation`, each in `{0, 90, 180, 270}` degrees **counter-clockwise**, pivot at page center. Replace the unused single `rotationAtom` in UI and Generate. UI: rotate-left / rotate-right 90° buttons per document (right = +90° CCW).

**Rationale**: Spec FR-001, FR-005. Existing `rotationAtom` is persisted but never applied to preview or Generate.

**Alternatives considered**: Free-angle field — rejected in clarification. One shared rotation — rejected; documents rotate independently.

## 6. Main 90° / 270° → A4 destination

**Decision**:
1. Rotate the main page about its center.
2. After 90° or 270°, visual size swaps.
3. Destination is **A4 portrait** (210×297 mm) if rotated height ≥ rotated width; otherwise **A4 landscape** (297×210 mm). Equal sides → portrait.
4. Place the rotated page **centered** on that A4 sheet. Crop overflow equally on opposite edges. Do not scale.
5. If rotated content is smaller than A4 on an axis, keep it centered and leave margin; do not crop that axis.
6. Preview uses the same A4 destination and center crop as Generate.
7. If any overflow is cropped, show a warning; Generate stays enabled.

**Rationale**: Clarifications on A4 size, crop-not-scale, preview WYSIWYG, warning, and center crop.

**0° / 180° main**: keep original main page size; 180° still rotates content about center.

## 7. Marker rotation and existing crop

**Decision**: Rotate the marker page about its center first. Then apply the existing **top-left** oversized-marker crop against the **destination** main page size (original size, or A4 when main is 90°/270°). Preview still shows the full rotated marker page (Generate-time marker crop stays Generate-only).

**Rationale**: Spec keeps marker crop rules; destination size changes when main is turned onto A4.

## 8. Generate pipeline order

**Decision**:
1. Build destination main pages (rotate main; A4 center-crop when needed).
2. Prepare marker pages (rotate marker; top-left crop to destination size).
3. Draw marker with alignment delta (top-left pin + delta, same as today).
4. Apply cut clip in **destination page** coordinates.
5. Apply printer compensation last, unchanged.

**Rationale**: FR-003. Cuts are drawn on the preview the user sees, which is the destination page after main A4 crop.

**Cut reset**: Changing **main** rotation clears cut rectangles (page box changed). Changing marker rotation does not.

## 9. Preview rendering

**Decision**: Keep pdf.js page-1 rasters. Apply CSS rotation for display, or re-render with pdf.js viewport rotation if CSS crop math gets fragile. Stage size = destination page size × fitScale × zoom. Marker opacity comes from a session atom (default **0.85**, current hardcoded value). Cut guides stay fully opaque.

**Rationale**: Existing preview already rasters page 1. Zoom and opacity must not retrigger Generate.

## 10. Zoom and pan

**Decision**: Session-only `previewZoom` multiplier, default `1` (fit-to-window). Clamp **0.25–4**. Step 0.25 via +/- controls; optional Ctrl+wheel. Viewport already `overflow: auto` for pan. Zoom is not written to the project file. Arrow nudge stays 1 PDF point. Cut mapping divides by the **effective** display scale (fit × zoom).

**Rationale**: FR-006–FR-009. Numbers were left open in clarify; these keep the preview usable.

## 11. Reset rules

**Decision**:
- Replace main or marker PDF: both document rotations → 0; zoom → 1; opacity → 0.85; existing delta/cut resets stay.
- New project: same defaults.
- Open project: restore rotations; zoom and opacity return to defaults.

## 12. Square / near-square rotated main page

**Decision**: If rotated height ≥ width, A4 portrait; else A4 landscape.

**Rationale**: Deterministic “closer orientation” with a single tie break.

## 13. Testing

**Decision**: Manual validation via [quickstart.md](./quickstart.md). The repo has no unit-test runner. Pure helpers (A4 destination, center crop box, ZIP pack/unpack, rotation normalize) should stay small and easy to check by hand or a later test runner.

## 14. Constitution

**Decision**: Constitution is still the Spec Kit placeholder. No gate failure. Stay on the current Vite/React/pdf-lib/pdf.js stack.

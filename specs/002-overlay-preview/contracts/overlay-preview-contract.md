# Contract: Interactive Overlay Preview & Delta Generate

**Feature**: `002-overlay-preview`  
**Date**: 2026-10-06

## 1. UI — `OverlayPreview`

**Role**: In-app alignment surface (replaces static `PDFPreview` for pre-generate alignment).

### Props / inputs

| Input | Source |
|-------|--------|
| Main file / URL | `mainPDFAtom` |
| Marker file / URL | `markerPDFAtom` |
| Delta | `offsetAtom` `{ x, y }` in PDF points |

### Behavior

| Condition | UI |
|-----------|-----|
| Neither / only one PDF | No composite marker overlay; placeholder or main-only as appropriate |
| Both PDFs loaded | Composite page 1 main + **full** page 1 marker |
| Preview focused + ArrowLeft/Right/Up/Down | Update delta by ±1 point; move marker layer; `preventDefault` |
| Preview not focused | Ignore arrow keys |
| Either file changes | Reset delta to `{0,0}`; re-render page-1 rasters |

### Performance

- Initial composite ready for interaction within SC-001 target after both files available.
- Nudge updates must not re-invoke full PDF page render; transform/reposition marker layer only (SC-002).

### Non-goals

- No Generate-time crop in this view.
- No mouse-drag repositioning in v1.
- Does not display the final multi-page PDF.

---

## 2. State — `offsetAtom` (Alignment Delta)

```ts
{ x: number; y: number } // PDF points; default { 0, 0 }
```

| Event | Mutation |
|-------|----------|
| ArrowRight | `x += 1` |
| ArrowLeft | `x -= 1` |
| ArrowUp | `y += 1` |
| ArrowDown | `y -= 1` |
| Main or marker file replaced | `{ x: 0, y: 0 }` |

---

## 3. `generateMarkers(main, marker, delta?) → blobUrl`

### Preserved

- Throws if either PDF missing: `'Please select both main PDF and marker PDF files.'`
- Returns `URL.createObjectURL` of `application/pdf` blob.
- Per-page prepare via `prepareMarkerPageForOverlay` (crop when oversized).

### Extended

- Accept delta (default `{0,0}`).
- For each page pair:

```text
drawPage(embedded, {
  x: prepared.x + delta.x,
  y: prepared.y + delta.y,
  width: prepared.width,
  height: prepared.height,
})
```

- Same delta for all pairs.

---

## 4. Generate UX — `Settings` / App

| Step | Contract |
|------|----------|
| Click Generate | Disable/busy while running |
| Success | `window.open(blobUrl, '_blank')` from the Generate handler (same gesture chain) |
| In-app pane | Remains `OverlayPreview` with current delta |
| Optional | Still set `outputPDFAtom` to blobUrl for bookkeeping |

### Failure

- If tab cannot open, user should still have a recoverable blob URL (e.g. stored on atom) — document in implementation; no modal required by spec.

---

## 5. Keyboard focus contract

- Overlay preview root is focusable (`tabIndex={0}` or equivalent).
- Clicking inside focuses the preview.
- Only then do arrow keys mutate delta.

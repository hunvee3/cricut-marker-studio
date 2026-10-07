# Quickstart Validation: Interactive Overlay Preview

**Feature**: `002-overlay-preview`  
**Date**: 2026-10-06

## Prerequisites

- `npm install` && `npm run dev`
- Sample **main** and **marker** PDFs (page 1 with clear landmarks)
- Optional: oversized marker to confirm preview shows full page while Generate may crop

See also: [data-model.md](./data-model.md), [contracts/overlay-preview-contract.md](./contracts/overlay-preview-contract.md)

## Setup

```bash
npm install
npm run dev
```

Open the Vite URL (typically `http://localhost:5173`).

## Validation scenarios

### V1 — Composite preview without Generate (US1)

1. Upload main PDF only → confirm no fake composite overlay.
2. Upload marker PDF → confirm a single in-app overlay of **page 1 + page 1** appears without pressing Generate.
3. Confirm the marker appears as the **full** first page (not pre-cropped).

**Pass**: Interactive overlay visible before Generate; full marker page.

### V2 — Arrow-key delta (US2)

1. Click the overlay preview to focus it.
2. Press ← → ↑ ↓ several times.
3. Confirm marker moves ~1 point per press and stays responsive.
4. Click into a settings control, press arrows → marker must **not** move.
5. Re-focus preview and continue nudging.

**Pass**: Focus-gated 1-point nudges; snappy updates.

### V3 — Generate with delta → new tab (US3)

1. Nudge to a clearly visible offset (e.g. many → and ↑).
2. Press **Generate**.
3. Confirm a **new browser tab** opens with the final PDF.
4. Confirm in-app interactive preview remains (not replaced).
5. Confirm final PDF marker shift matches the preview direction/magnitude of the delta.
6. Confirm Generate shows busy/disabled while running.

**Pass**: New tab + matching shift + preview stays.

### V4 — File replace resets delta (FR-010)

1. Set a non-zero delta.
2. Re-upload main or marker.
3. Confirm delta returns to zero and preview rebuilds.

**Pass**: Fresh zero offset after replace.

### V5 — Zero delta Generate

1. Load both PDFs, do not nudge (or reset via re-upload).
2. Generate → new tab opens with default placement.

**Pass**: Still works with `{0,0}`.

## Build sanity

```bash
npm run build
```

## Out of scope for this quickstart

- Mouse drag alignment
- Multi-page interactive preview
- Matching Generate crop inside the preview (explicitly not required)

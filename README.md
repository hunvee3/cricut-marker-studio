# Cricut Marker Studio

Client-side web app for preparing print-and-play (PnP) PDFs: overlay a marker/registration PDF onto a main document, align and cut regions interactively, then generate a final PDF with optional home-printer compensation.

**Repository:** [hunvee3/cricut-marker-studio](https://github.com/hunvee3/cricut-marker-studio)

## Features

### Markers workspace

- **Main + marker PDF upload** — Load a base document and a marker/overlay PDF in the browser (no server upload).
- **Interactive overlay preview** — Page 1 composite for alignment; arrow keys nudge the marker by 1 PDF point.
- **Top-left crop on generate** — Oversized marker pages are cropped to the destination page size (not scaled), then overlaid.
- **Enable cut** — Draw rectangles on the preview; Generate removes marker content inside those regions as clear holes (main page shows through).
- **Printer compensation** — Per odd/even page: offset (mm), rotation (° about top center), and skew (mm). Applied only to the final PDF; overflow is clipped. Optional and cleared independently of marker alignment.
- **Generate** — Builds the full multi-page result and opens it in a new browser tab.

### Booklet workspace

Placeholder tab reserved for a future booklet workflow.

## Tech stack

| Area | Choice |
|------|--------|
| UI | React 19, TypeScript, Vite 7, MUI 7 |
| State | Jotai |
| PDF | pdf-lib (compose/export), pdf.js (preview rasters) |

All processing runs locally in the browser.

## Getting started

**Requirements:** Node.js 18+

```bash
npm install
npm run dev
```

Open the URL printed by Vite (typically `http://localhost:5173`).

| Script | Description |
|--------|-------------|
| `npm run dev` | Development server with HMR |
| `npm run build` | Typecheck and production build |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | ESLint |

## Typical workflow

1. Open the **Markers** tab.
2. Upload the main PDF and the marker PDF.
3. Align the marker in the overlay preview (arrow keys).
4. Optionally enable cut and draw regions; set printer compensation for duplex/home printers.
5. Click **Generate overlay** and review the PDF in the new tab.

## Project layout

```text
src/
├── components/     # UI (settings, preview, workspaces)
├── helpers/        # PDF crop, generate, cuts, printer transforms
├── store/atoms/    # Jotai state
└── theme/          # Visual accents and shared card styles
specs/              # Feature specs (Specify / Spec Kit)
docs/               # Extended feature notes
```

## License

Private project (`package.json` marks the package as private). Add an explicit license file if you publish or distribute the code.

# Cricut Marker Studio

Client-side web app for preparing print-and-play (PnP) PDFs: overlay a marker/registration PDF onto a main document, align and cut regions interactively, then generate a final PDF with optional home-printer compensation.

**Repository:** [hunvee3/cricut-marker-studio](https://github.com/hunvee3/cricut-marker-studio)

**Live app:** [hunvee3.github.io/cricut-marker-studio](https://hunvee3.github.io/cricut-marker-studio/)

## Branching and deploy

- `main` is the release branch. Every merge into `main` runs [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) and publishes GitHub Pages.
- `develop` is the release-candidate branch.
- Features start from `develop` on `feature/<name>`, merge into `develop`, then `develop` merges into `main` to release.
- Hotfixes start from `main` on `hotfix/<name>`, merge into `main` to deploy, then merge back into `develop`.

## Features

### Markers workspace

- **Main + marker PDF upload** — Load a base document and a marker/overlay PDF in the browser (no server upload).
- **Interactive overlay preview** — Page 1 composite for alignment. Arrow keys or the on-screen Move buttons nudge the marker by 1 PDF point. Rotate the main PDF and the marker PDF independently in 90° steps. Zoom and both PDF opacities are preview-only aids. The layout adapts to phone and desktop screens.
- **Main 90° / 270°** — Preview and Generate use the closer A4 orientation. Overflow is center-cropped (not scaled). A warning appears when content is cropped; Generate stays available.
- **Top-left crop on generate** — Oversized marker pages are cropped to the destination page size (not scaled), then overlaid.
- **Enable cut** — Draw rectangles on the preview; Generate removes marker content inside those regions as clear holes (main page shows through).
- **Printer compensation** — Per odd/even page: offset (mm), rotation (° about top center), and skew (mm). Applied only to the final PDF; overflow is clipped. Optional and cleared independently of marker alignment.
- **Generate** — Builds the full multi-page result and opens it in a new browser tab.

### Booklet workspace

- **Source PDF upload** — One content page per PDF page (not pre-imposed spreads); independent of Markers uploads.
- **Content height & gap (mm)** — Scale pages to a target height; gap `0` = touching, negative = overlap, positive = separate. Oversized values are clamped with a visible warning.
- **Live sheet preview** — One A4 landscape sheet (first sheet front) with gap, outer bleed indication, and cutting crosses.
- **Generate booklet** — Saddle-stitch imposition on A4 landscape for duplex printing with **short-edge flip**; pads page count to a multiple of 4; **5 mm outer bleed** only (not on gap-facing sides); cutting crosses at trim corners. Opens the result in a new tab.

## Tech stack

| Area | Choice |
|------|--------|
| UI | React 19, TypeScript, Vite 7, MUI 7 |
| State | Jotai |
| PDF | pdf-lib (compose/export), pdf.js (preview rasters) |

All processing runs locally in the browser.

Project files use the `.cmsproj` extension. Newly saved files are a compressed Cricut Marker Studio container (not a ZIP). The container stores `project.json` plus the original bytes of each loaded PDF (`main.pdf`, `marker.pdf`, `booklet.pdf` when present). Compression is lossless: opened PDFs match the files that were saved. Open restores those PDFs and settings with no PDF re-selection. Preview zoom and PDF opacities are not stored.

On GitHub Pages the app is a static site: PDF picking uses the browser file dialog, and Open/Save use a browser file picker or download of the same self-contained `.cmsproj` file. Local `npm run dev` / `npm run preview` can still pick a disk path. Older version 1 path-only `.cmsproj` files still open: PDFs load from stored paths when the local file service can read them; otherwise the app asks you to re-select each missing PDF by name. Older ZIP `.cmsproj` files from earlier saves still open.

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

### Markers

1. Open the **Markers** tab.
2. Upload the main PDF and the marker PDF.
3. Align the marker in the overlay preview (arrow keys or Move buttons). Rotate either document if needed; use zoom and PDF opacities only as visual aids.
4. Optionally enable cut and draw regions; set printer compensation for duplex/home printers.
5. Click **Generate overlay** and review the PDF in the new tab.

### Booklet

1. Open the **Booklet** tab.
2. Upload a PDF with one book page per PDF page.
3. Set content height and inter-page gap; check the live sheet preview.
4. Click **Generate booklet**. Print duplex with **short-edge flip**, then fold/stack as a booklet.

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

No license file is included yet. Add one before redistributing the code.

# PNP Studio

Client-side web app for preparing print-and-play (PnP) PDFs: overlay a marker/registration PDF onto a main document, align and cut regions interactively, then generate a final PDF with optional home-printer compensation. The interface is available in English and Spanish, with light and dark colour modes.

**Repository:** [hunvee3/pnp-studio](https://github.com/hunvee3/pnp-studio)

**Live app:** [hunvee3.github.io/pnp-studio](https://hunvee3.github.io/pnp-studio/)

## Branching and deploy

- `main` is the release branch. Every merge into `main` runs [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) and publishes GitHub Pages.
- `develop` is the release-candidate branch.
- Features start from `develop` on `feature/<name>`, merge into `develop`, then `develop` merges into `main` to release.
- Hotfixes start from `main` on `hotfix/<name>`, merge into `main` to deploy, then merge back into `develop`.

## Features

- **Language** — Switch the interface between English and Spanish from the header.
- **Dark mode** — Toggle light or dark appearance from the header.
- **Workspaces** — Tabs run in this order: Cards, Booklet, Cricut Markers. New sessions open on Cards.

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

### Cards workspace

- **Deck** — Main Cards view: choose Single-sided, Same back, or Different backs, then drop or pick front images in the cards area, set copies, select and reorder cards. Each front is a small card. After cards are added, the fronts drop zone sits next to the last card at the same size. Single-sided hides backs. Same back uses one back for every card: click any card back to add or replace it. Switching to Different backs keeps that back on each card, where it can be replaced individually. Click a front or back to replace that image.
- **Configuration windows** — Size and layout, print spacing, cut marks, back alignment, and Image cutter open as floating windows from the tabs above the deck. Windows can be dragged by the title so the deck stays visible, including when sampling a card colour. Clicking outside a window closes it.
- **Image cutter** — Load one PNG, JPEG, or PDF, set cell size, horizontal and vertical gaps, and margins in millimetres, then cut the sheet. For a PDF, choose the page to preview and the page range to cut. A lock keeps the four margins equal until you unlock them. The preview is zoomable and pannable, and cut lines can be added, moved, or deleted. After a cut, choose a ZIP download, Cards deck fronts, or both.
- **Size and layout** — The Size window keeps card size, layout mode, gaps, and grid controls on the left and a large A4 grid preview on the right. Image fit chooses Stretch (default), Crop, or Fit when a card image does not match the card size.
- **Sheet preview** — Opens on demand from **Preview sheet**, to the right of the configuration tabs. Shows a large first-sheet view with the current layout, bleed, frames, and cut marks. Zoom with the controls or the mouse wheel, and drag to pan. Bleed mode chooses Enlarge artwork (scale the image into the bleed) or Expand edges (keep trim size and stretch border pixels outward). Duplex flip chooses Long edge (back columns reverse), Short edge (back rows reverse and each back flips top-to-bottom), or No flip to match the printer. Card artwork is never mirrored left-to-right.
- **Generate cards** — Builds the print PDF and opens it in a new tab.

## Tech stack

| Area | Choice |
|------|--------|
| UI | React 19, TypeScript, Vite 7, MUI 7 |
| State | Jotai |
| PDF | pdf-lib (compose/export), pdf.js (preview rasters) |

All processing runs locally in the browser.

Project files use the `.cmsproj` extension. Newly saved files are a compressed PNP Studio container (not a ZIP). The container stores `project.json` plus the original bytes of each loaded PDF (`main.pdf`, `marker.pdf`, `booklet.pdf` when present), each Cards image, and the Image cutter source file when one is loaded. Compression is lossless: opened PDFs and card images match the files that were saved. Open restores those files, Cards deck and layout, cutter settings, and the other settings with no re-selection. Preview zoom and PDF opacities are not stored.

PDF picking uses the browser file dialog. Open uses a browser file picker. Save uses `showSaveFilePicker` when the browser provides it, otherwise a download of the same self-contained `.cmsproj` file. Older version 1 path-only `.cmsproj` files still open: the app asks you to re-select each missing PDF by name. Older ZIP `.cmsproj` files from earlier saves still open.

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

1. Open the **Cricut Markers** tab.
2. Upload the main PDF and the marker PDF.
3. Align the marker in the overlay preview (arrow keys or Move buttons). Rotate either document if needed; use zoom and PDF opacities only as visual aids.
4. Optionally enable cut and draw regions; set printer compensation for duplex/home printers.
5. Click **Generate overlay** and review the PDF in the new tab.

### Booklet

1. Open the **Booklet** tab.
2. Upload a PDF with one book page per PDF page.
3. Set content height and inter-page gap; check the live sheet preview.
4. Click **Generate booklet**. Print duplex with **short-edge flip**, then fold/stack as a booklet.

### Cards

1. Open the **Cards** tab.
2. On **Deck**, choose the sides mode, drop front images in the cards area, set copies, and select cards. Click a front or back to replace that image. For **Same back**, click any card back to add or replace the shared back. For **Different backs**, click each card back to add or replace it.
3. Open the configuration tabs for size and layout, print spacing, cut marks, back alignment, and Image cutter. Drag a window by its title if it covers the deck. On **Size**, choose the layout mode, set horizontal and vertical gaps, and check the grid example for how many cards land on the first sheet. On print spacing, choose Enlarge artwork or Expand edges for how bleed is filled, and Long edge, Short edge, or No flip to match the printer duplex flip. On **Cut marks**, choose the style and colour. On **Image cutter**, load a PNG, JPEG, or PDF, set the grid, cut, and choose ZIP, deck, or both. For a PDF, pick the preview page and the cut range.
4. Click **Preview sheet** to the right of the configuration tabs to check the first sheet. Zoom and pan the sheet as needed, then click **Generate cards**.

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

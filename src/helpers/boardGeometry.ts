import type { BoardArtworkAsset, BoardCell, BoardGeometry, BoardPageCell, BoardPageSpec, BoardRect, BoardSettings, BoardSize } from '../board/types';
import { DEFAULT_PAGE_SIZE, getLandscapePageMm, getPortraitPageMm } from './pageSize';
import type { PageSize } from './pageSize';

function nn(v: number): number {
  return Number.isFinite(v) && v >= 0 ? v : 0;
}

export function getBoardPrintablePage(settings: Pick<BoardSettings,'orientation'|'marginMm'>, pageSize: PageSize = DEFAULT_PAGE_SIZE): {pageWidthMm:number; pageHeightMm:number; printableRect:BoardRect} {
  const d = settings.orientation === 'landscape' ? getLandscapePageMm(pageSize) : getPortraitPageMm(pageSize);
  const m = nn(settings.marginMm);
  return { pageWidthMm:d.width, pageHeightMm:d.height, printableRect:{xMm:Math.min(m,d.width/2), yMm:Math.min(m,d.height/2), widthMm:Math.max(0,d.width-2*m), heightMm:Math.max(0,d.height-2*m)} };
}

export function canUseJoinedPair(settings: Pick<BoardSettings,'rows'|'cols'>): boolean {
  return settings.rows === 2 || (settings.rows === 1 && settings.cols >= 2);
}

function makeBoardCells(settings: BoardSettings, cell: BoardSize): BoardCell[] {
  const cells: BoardCell[] = [];
  for (let row = 0; row < settings.rows; row++) {
    for (let col = 0; col < settings.cols; col++) {
      cells.push({
        id: String(row) + '-' + String(col),
        row,
        col,
        boardRect: { xMm: col * cell.widthMm, yMm: row * cell.heightMm, widthMm: cell.widthMm, heightMm: cell.heightMm }
      });
    }
  }
  return cells;
}

function foldedThicknessMm(settings: BoardSettings): number {
  return settings.rows * settings.cols * nn(settings.boardThicknessMm);
}

export function computeBoardDimensions(settings: BoardSettings, pageSize: PageSize = DEFAULT_PAGE_SIZE): Pick<BoardGeometry,'cell'|'unfolded'|'folded'> {
  const B = nn(settings.bleedMm);
  const G = nn(settings.gutterMm);
  const joined = settings.pageMode === 'joined-pair' && canUseJoinedPair(settings);
  const horizontal = joined && settings.rows === 1;
  const vertical = joined && settings.rows === 2;
  const thicknessMm = foldedThicknessMm(settings);

  let widthMm: number;
  let heightMm: number;
  if (settings.sizingMode === 'custom') {
    widthMm = nn(settings.customWidthMm) / settings.cols;
    heightMm = nn(settings.customHeightMm) / settings.rows;
  } else {
    const printable = getBoardPrintablePage(settings, pageSize).printableRect;
    widthMm = Math.max(0, printable.widthMm - 2 * B - (horizontal ? G : 0)) / (horizontal ? 2 : 1);
    heightMm = Math.max(0, printable.heightMm - 2 * B - (vertical ? G : 0)) / (vertical ? 2 : 1);
  }

  const cell = { widthMm, heightMm };
  return {
    cell,
    unfolded: { widthMm: widthMm * settings.cols, heightMm: heightMm * settings.rows },
    folded: { ...cell, thicknessMm }
  };
}

export function generateBoardPages(settings: BoardSettings, cell: BoardSize, pageSize: PageSize = DEFAULT_PAGE_SIZE): BoardPageSpec[] {
  const rows = settings.rows;
  const cols = settings.cols;
  const B = nn(settings.bleedMm);
  const G = nn(settings.gutterMm);
  const cells = makeBoardCells(settings, cell);
  const joined = settings.pageMode === 'joined-pair' && canUseJoinedPair(settings);

  const groups: BoardCell[][] = [];
  if (!joined) {
    for (const boardCell of cells) {
      groups.push([boardCell]);
    }
  } else if (rows === 2) {
    for (let c = 0; c < cols; c++) {
      groups.push([cells[c], cells[c + cols]]);
    }
  } else {
    for (let c = 0; c < cols; c += 2) {
      if (c + 1 < cols) {
        groups.push([cells[c], cells[c + 1]]);
      } else {
        groups.push([cells[c]]);
      }
    }
  }

  const printable = getBoardPrintablePage(settings, pageSize);
  const pages: BoardPageSpec[] = [];

  for (let pageIndex = 0; pageIndex < groups.length; pageIndex++) {
    const group = groups[pageIndex];
    const pair = group.length === 2;
    const stacked = pair && settings.rows === 2;
    const side = pair && settings.rows === 1;
    const label = group.map(c => 'R' + (c.row + 1) + ' C' + (c.col + 1)).join(' + ');
    const tw = cell.widthMm * (side ? 2 : 1) + (side ? G : 0);
    const th = cell.heightMm * (stacked ? 2 : 1) + (stacked ? G : 0);
    const bw = tw + 2 * B;
    const bh = th + 2 * B;
    const bx = printable.printableRect.xMm + (bw > printable.printableRect.widthMm ? 0 : (printable.printableRect.widthMm - bw) / 2);
    const by = printable.printableRect.yMm + (bh > printable.printableRect.heightMm ? 0 : (printable.printableRect.heightMm - bh) / 2);
    const bleedRect: BoardRect = { xMm: bx, yMm: by, widthMm: bw, heightMm: bh };
    const trimRect: BoardRect = { xMm: bx + B, yMm: by + B, widthMm: tw, heightMm: th };

    const pageCells: BoardPageCell[] = group.map((c, i) => ({
      cellId: c.id,
      row: c.row,
      col: c.col,
      sourceRect: { ...c.boardRect },
      pageRect: {
        xMm: trimRect.xMm + (i === 1 && side ? cell.widthMm + G : 0),
        yMm: trimRect.yMm + (i === 1 && stacked ? cell.heightMm + G : 0),
        widthMm: cell.widthMm,
        heightMm: cell.heightMm
      },
      bleedMm: {
        top: stacked && i === 1 ? 0 : B,
        right: side && i === 0 ? 0 : B,
        bottom: stacked && i === 0 ? 0 : B,
        left: side && i === 1 ? 0 : B
      }
    }));

    let seam: BoardPageSpec['seam'] = null;
    if (stacked) {
      seam = { axis: 'horizontal', kind: 'valley', gutterRect: { xMm: trimRect.xMm, yMm: trimRect.yMm + cell.heightMm, widthMm: cell.widthMm, heightMm: G } };
    } else if (side) {
      seam = { axis: 'vertical', kind: 'valley', gutterRect: { xMm: trimRect.xMm + cell.widthMm, yMm: trimRect.yMm, widthMm: G, heightMm: cell.heightMm } };
    }

    const fitsPage = cell.widthMm > 0 && cell.heightMm > 0 && bw > 0
      && bleedRect.xMm >= printable.printableRect.xMm - 1e-6
      && bleedRect.yMm >= printable.printableRect.yMm - 1e-6
      && bleedRect.xMm + bleedRect.widthMm <= printable.printableRect.xMm + printable.printableRect.widthMm + 1e-6
      && bleedRect.yMm + bleedRect.heightMm <= printable.printableRect.yMm + printable.printableRect.heightMm + 1e-6;

    pages.push({
      pageIndex,
      label,
      mode: pair ? 'joined-pair' : 'single-cell',
      pageSize,
      orientation: settings.orientation,
      pageWidthMm: printable.pageWidthMm,
      pageHeightMm: printable.pageHeightMm,
      cells: pageCells,
      trimRect,
      bleedRect,
      outerBleedMm: { top: B, right: B, bottom: B, left: B },
      seam,
      fitsPage
    });
  }

  return pages;
}

export function computeBoardEffectiveDpi(artwork: Pick<BoardArtworkAsset,'widthPx'|'heightPx'> | null | undefined, unfolded: BoardSize): number | null {
  const widthPx = artwork?.widthPx;
  const heightPx = artwork?.heightPx;

  if (widthPx === undefined || heightPx === undefined
    || !Number.isFinite(widthPx) || !Number.isFinite(heightPx)
    || widthPx <= 0 || heightPx <= 0
    || unfolded.widthMm <= 0 || unfolded.heightMm <= 0) {
    return null;
  }

  const dpiWidth = widthPx / (unfolded.widthMm / 25.4);
  const dpiHeight = heightPx / (unfolded.heightMm / 25.4);
  return Math.min(dpiWidth, dpiHeight);
}

export function computeBoardGeometry(settings: BoardSettings, pageSize: PageSize = DEFAULT_PAGE_SIZE, artwork?: BoardArtworkAsset | null): BoardGeometry {
  const printable = getBoardPrintablePage(settings, pageSize);
  const dimensions = computeBoardDimensions(settings, pageSize);
  const cells = makeBoardCells(settings, dimensions.cell);
  const pages = generateBoardPages(settings, dimensions.cell, pageSize);
  const effectiveDpi = computeBoardEffectiveDpi(artwork, dimensions.unfolded);

  return {
    rows: settings.rows,
    cols: settings.cols,
    cell: dimensions.cell,
    unfolded: dimensions.unfolded,
    folded: dimensions.folded,
    pageWidthMm: printable.pageWidthMm,
    pageHeightMm: printable.pageHeightMm,
    printableRect: printable.printableRect,
    cells,
    pages,
    canUseJoinedPair: canUseJoinedPair(settings),
    fitsPage: pages.every(x => x.fitsPage),
    effectiveDpi
  };
}

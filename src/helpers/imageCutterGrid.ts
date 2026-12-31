import type {
	CutterCell,
	CutterSettings,
	CutterSourceImage,
	CutLine,
	CutLineKind,
	CutLineOrientation,
} from '../cards/imageCutterTypes';
import { mmToPx } from './imageCutterDpi';

let nextLineId = 1;

export const createCutLineId = (): string => `cut-line-${nextLineId++}`;

export type CutterGrid = {
	cells: CutterCell[];
	lines: CutLine[];
};

const clamp = (value: number, min: number, max: number): number =>
	Math.min(max, Math.max(min, value));

export const innerBounds = (
	source: CutterSourceImage,
	settings: CutterSettings
): { left: number; top: number; right: number; bottom: number } => {
	const left = clamp(mmToPx(settings.marginLeftMm, source.dpi), 0, source.pixelWidth);
	const top = clamp(mmToPx(settings.marginTopMm, source.dpi), 0, source.pixelHeight);
	const right = clamp(
		source.pixelWidth - mmToPx(settings.marginRightMm, source.dpi),
		left,
		source.pixelWidth
	);
	const bottom = clamp(
		source.pixelHeight - mmToPx(settings.marginBottomMm, source.dpi),
		top,
		source.pixelHeight
	);
	return { left, top, right, bottom };
};

const reindexCells = (cells: CutterCell[]): CutterCell[] => {
	const sorted = [...cells].sort((a, b) => a.yPx - b.yPx || a.xPx - b.xPx);
	const rowKeys = [...new Set(sorted.map((cell) => cell.yPx))].sort((a, b) => a - b);
	return sorted.map((cell) => {
		const row = rowKeys.indexOf(cell.yPx) + 1;
		const col =
			sorted.filter((other) => other.yPx === cell.yPx && other.xPx < cell.xPx).length + 1;
		return { ...cell, row, col };
	});
};

const lineKey = (orientation: CutLineOrientation, positionPx: number): string =>
	`${orientation}:${positionPx}`;

export const linesFromCells = (
	cells: readonly CutterCell[],
	previous: readonly CutLine[] = []
): CutLine[] => {
	const previousByKey = new Map(
		previous.map((line) => [lineKey(line.orientation, line.positionPx), line])
	);
	const vertical = new Map<number, CutLineKind>();
	const horizontal = new Map<number, CutLineKind>();

	const mark = (
		map: Map<number, CutLineKind>,
		position: number,
		kind: CutLineKind
	) => {
		const current = map.get(position);
		if (!current || current === 'gap-edge') map.set(position, kind);
	};

	for (const cell of cells) {
		mark(vertical, cell.xPx, 'cell-edge');
		mark(vertical, cell.xPx + cell.widthPx, 'cell-edge');
		mark(horizontal, cell.yPx, 'cell-edge');
		mark(horizontal, cell.yPx + cell.heightPx, 'cell-edge');
	}

	const lines: CutLine[] = [];
	const push = (orientation: CutLineOrientation, positionPx: number, kind: CutLineKind) => {
		const existing = previousByKey.get(lineKey(orientation, positionPx));
		lines.push({
			id: existing?.id ?? createCutLineId(),
			orientation,
			positionPx,
			kind: existing?.kind === 'added' ? 'added' : kind,
		});
	};

	for (const position of [...vertical.keys()].sort((a, b) => a - b)) {
		push('vertical', position, vertical.get(position) ?? 'cell-edge');
	}
	for (const position of [...horizontal.keys()].sort((a, b) => a - b)) {
		push('horizontal', position, horizontal.get(position) ?? 'cell-edge');
	}

	for (const line of previous) {
		if (line.kind !== 'added') continue;
		if (lines.some((item) => item.id === line.id)) continue;
		if (
			lines.some(
				(item) =>
					item.orientation === line.orientation && item.positionPx === line.positionPx
			)
		) {
			continue;
		}
		lines.push(line);
	}

	return lines;
};

export const buildRegularGrid = (
	source: CutterSourceImage,
	settings: CutterSettings
): CutterGrid => {
	const cellWidth = Math.max(1, mmToPx(settings.cellWidthMm, source.dpi));
	const cellHeight = Math.max(1, mmToPx(settings.cellHeightMm, source.dpi));
	const gapX = Math.max(0, mmToPx(settings.gapXMm, source.dpi));
	const gapY = Math.max(0, mmToPx(settings.gapYMm, source.dpi));
	const bounds = innerBounds(source, settings);
	const cells: CutterCell[] = [];

	let row = 1;
	for (let y = bounds.top; y + cellHeight <= bounds.bottom; y += cellHeight + gapY) {
		let col = 1;
		for (let x = bounds.left; x + cellWidth <= bounds.right; x += cellWidth + gapX) {
			cells.push({
				row,
				col,
				xPx: x,
				yPx: y,
				widthPx: cellWidth,
				heightPx: cellHeight,
			});
			col += 1;
		}
		if (col > 1) row += 1;
	}

	return { cells, lines: linesFromCells(cells) };
};

const validCell = (cell: CutterCell): boolean => cell.widthPx >= 1 && cell.heightPx >= 1;

export const addCutLine = (
	cells: readonly CutterCell[],
	lines: readonly CutLine[],
	orientation: CutLineOrientation,
	positionPx: number,
	source: CutterSourceImage
): CutterGrid => {
	const limit = orientation === 'vertical' ? source.pixelWidth : source.pixelHeight;
	const position = clamp(Math.round(positionPx), 0, limit);
	const nextCells: CutterCell[] = [];

	for (const cell of cells) {
		if (orientation === 'vertical') {
			if (position > cell.xPx && position < cell.xPx + cell.widthPx) {
				nextCells.push({
					...cell,
					widthPx: position - cell.xPx,
				});
				nextCells.push({
					...cell,
					xPx: position,
					widthPx: cell.xPx + cell.widthPx - position,
				});
				continue;
			}
		} else if (position > cell.yPx && position < cell.yPx + cell.heightPx) {
			nextCells.push({
				...cell,
				heightPx: position - cell.yPx,
			});
			nextCells.push({
				...cell,
				yPx: position,
				heightPx: cell.yPx + cell.heightPx - position,
			});
			continue;
		}
		nextCells.push(cell);
	}

	const added: CutLine = {
		id: createCutLineId(),
		orientation,
		positionPx: position,
		kind: 'added',
	};
	const reindexed = reindexCells(nextCells.filter(validCell));
	const nextLines = linesFromCells(reindexed, lines);
	if (
		!nextLines.some(
			(line) => line.orientation === orientation && line.positionPx === position
		)
	) {
		nextLines.push(added);
	}
	return { cells: reindexed, lines: nextLines };
};

const uniqueSorted = (values: number[]): number[] =>
	[...new Set(values)].sort((a, b) => a - b);

const overlapsCell = (
	xPx: number,
	yPx: number,
	widthPx: number,
	heightPx: number,
	cell: CutterCell
): boolean =>
	xPx < cell.xPx + cell.widthPx &&
	xPx + widthPx > cell.xPx &&
	yPx < cell.yPx + cell.heightPx &&
	yPx + heightPx > cell.yPx;

export const rebuildCellsFromLines = (
	lines: readonly CutLine[],
	previousCells: readonly CutterCell[]
): CutterCell[] => {
	const xs = uniqueSorted(
		lines.filter((line) => line.orientation === 'vertical').map((line) => line.positionPx)
	);
	const ys = uniqueSorted(
		lines.filter((line) => line.orientation === 'horizontal').map((line) => line.positionPx)
	);
	const next: CutterCell[] = [];
	for (let row = 0; row < ys.length - 1; row += 1) {
		for (let col = 0; col < xs.length - 1; col += 1) {
			const xPx = xs[col];
			const yPx = ys[row];
			const widthPx = xs[col + 1] - xPx;
			const heightPx = ys[row + 1] - yPx;
			if (widthPx < 1 || heightPx < 1) continue;
			if (
				previousCells.some((cell) => overlapsCell(xPx, yPx, widthPx, heightPx, cell))
			) {
				next.push({ row: 1, col: 1, xPx, yPx, widthPx, heightPx });
			}
		}
	}
	return reindexCells(next);
};

export const moveCutLine = (
	cells: readonly CutterCell[],
	lines: readonly CutLine[],
	lineId: string,
	positionPx: number,
	source: CutterSourceImage
): CutterGrid => {
	const line = lines.find((item) => item.id === lineId);
	if (!line) return { cells: [...cells], lines: [...lines] };
	const limit = line.orientation === 'vertical' ? source.pixelWidth : source.pixelHeight;
	const nextPos = clamp(Math.round(positionPx), 0, limit);
	const moved = lines.map((item) =>
		item.id === lineId ? { ...item, positionPx: nextPos } : item
	);
	return { cells: rebuildCellsFromLines(moved, cells), lines: moved };
};

const nextHorizontalBelow = (
	cells: readonly CutterCell[],
	y: number,
	cell: CutterCell,
	fallback: number
): number => {
	const candidates = cells
		.filter(
			(other) =>
				other.xPx < cell.xPx + cell.widthPx &&
				other.xPx + other.widthPx > cell.xPx &&
				other.yPx > y
		)
		.map((other) => other.yPx);
	return candidates.length > 0 ? Math.min(...candidates) : fallback;
};

const nextHorizontalAbove = (
	cells: readonly CutterCell[],
	y: number,
	cell: CutterCell,
	fallback: number
): number => {
	const candidates = cells
		.filter(
			(other) =>
				other.xPx < cell.xPx + cell.widthPx &&
				other.xPx + other.widthPx > cell.xPx &&
				other.yPx + other.heightPx < y
		)
		.map((other) => other.yPx + other.heightPx);
	return candidates.length > 0 ? Math.max(...candidates) : fallback;
};

const nextVerticalRight = (
	cells: readonly CutterCell[],
	x: number,
	cell: CutterCell,
	fallback: number
): number => {
	const candidates = cells
		.filter(
			(other) =>
				other.yPx < cell.yPx + cell.heightPx &&
				other.yPx + other.heightPx > cell.yPx &&
				other.xPx > x
		)
		.map((other) => other.xPx);
	return candidates.length > 0 ? Math.min(...candidates) : fallback;
};

const nextVerticalLeft = (
	cells: readonly CutterCell[],
	x: number,
	cell: CutterCell,
	fallback: number
): number => {
	const candidates = cells
		.filter(
			(other) =>
				other.yPx < cell.yPx + cell.heightPx &&
				other.yPx + other.heightPx > cell.yPx &&
				other.xPx + other.widthPx < x
		)
		.map((other) => other.xPx + other.widthPx);
	return candidates.length > 0 ? Math.max(...candidates) : fallback;
};

export const deleteCutLine = (
	cells: readonly CutterCell[],
	lines: readonly CutLine[],
	lineId: string,
	source: CutterSourceImage,
	settings: CutterSettings
): CutterGrid => {
	const line = lines.find((item) => item.id === lineId);
	if (!line) return { cells: [...cells], lines: [...lines] };
	const bounds = innerBounds(source, settings);
	const remaining = cells.map((cell) => ({ ...cell }));
	const merged: CutterCell[] = [];
	const consumed = new Set<number>();

	if (line.orientation === 'horizontal') {
		remaining.forEach((cell, index) => {
			if (consumed.has(index)) return;
			if (cell.yPx + cell.heightPx === line.positionPx) {
				const matchIndex = remaining.findIndex(
					(other, otherIndex) =>
						!consumed.has(otherIndex) &&
						other.yPx === line.positionPx &&
						other.xPx === cell.xPx &&
						other.widthPx === cell.widthPx
				);
				if (matchIndex >= 0) {
					const below = remaining[matchIndex];
					merged.push({
						...cell,
						heightPx: below.yPx + below.heightPx - cell.yPx,
					});
					consumed.add(index);
					consumed.add(matchIndex);
					return;
				}
				merged.push({
					...cell,
					heightPx:
						nextHorizontalBelow(remaining, line.positionPx, cell, bounds.bottom) -
						cell.yPx,
				});
				consumed.add(index);
				return;
			}
			if (cell.yPx === line.positionPx) {
				merged.push({
					...cell,
					yPx: nextHorizontalAbove(remaining, line.positionPx, cell, bounds.top),
					heightPx:
						cell.yPx +
						cell.heightPx -
						nextHorizontalAbove(remaining, line.positionPx, cell, bounds.top),
				});
				consumed.add(index);
			}
		});
		remaining.forEach((cell, index) => {
			if (!consumed.has(index)) merged.push(cell);
		});
	} else {
		remaining.forEach((cell, index) => {
			if (consumed.has(index)) return;
			if (cell.xPx + cell.widthPx === line.positionPx) {
				const matchIndex = remaining.findIndex(
					(other, otherIndex) =>
						!consumed.has(otherIndex) &&
						other.xPx === line.positionPx &&
						other.yPx === cell.yPx &&
						other.heightPx === cell.heightPx
				);
				if (matchIndex >= 0) {
					const right = remaining[matchIndex];
					merged.push({
						...cell,
						widthPx: right.xPx + right.widthPx - cell.xPx,
					});
					consumed.add(index);
					consumed.add(matchIndex);
					return;
				}
				merged.push({
					...cell,
					widthPx:
						nextVerticalRight(remaining, line.positionPx, cell, bounds.right) - cell.xPx,
				});
				consumed.add(index);
				return;
			}
			if (cell.xPx === line.positionPx) {
				const left = nextVerticalLeft(remaining, line.positionPx, cell, bounds.left);
				merged.push({
					...cell,
					xPx: left,
					widthPx: cell.xPx + cell.widthPx - left,
				});
				consumed.add(index);
			}
		});
		remaining.forEach((cell, index) => {
			if (!consumed.has(index)) merged.push(cell);
		});
	}

	const reindexed = reindexCells(merged.filter(validCell));
	const kept = lines.filter((item) => item.id !== lineId);
	return { cells: reindexed, lines: linesFromCells(reindexed, kept) };
};

export const viewCenterPosition = (
	orientation: CutLineOrientation,
	source: CutterSourceImage,
	viewport: { width: number; height: number },
	zoom: number,
	pan: { x: number; y: number },
	fitScale: number
): number => {
	const scale = Math.max(0.01, fitScale * zoom);
	if (orientation === 'vertical') {
		const imageLeft = viewport.width / 2 + pan.x - (source.pixelWidth * scale) / 2;
		return clamp(Math.round((viewport.width / 2 - imageLeft) / scale), 0, source.pixelWidth);
	}
	const imageTop = viewport.height / 2 + pan.y - (source.pixelHeight * scale) / 2;
	return clamp(Math.round((viewport.height / 2 - imageTop) / scale), 0, source.pixelHeight);
};

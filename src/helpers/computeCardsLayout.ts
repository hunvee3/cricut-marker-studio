import {
	A4_PORTRAIT_HEIGHT_MM,
	A4_PORTRAIT_WIDTH_MM,
	EURO_HEIGHT_MM,
	EURO_WIDTH_MM,
	POKER_HEIGHT_MM,
	POKER_WIDTH_MM,
} from '../cards/defaults';
import type {
	CardSlotRect,
	CardsLayoutSettings,
	CardsPageLayout,
} from '../cards/types';
import {
	clampCardHeightMm,
	clampCardWidthMm,
	clampGridCount,
	nonNegativeMm,
	sizeForPreset,
} from './cardSizes';
import { computeCardGrid, maxCardsAlongAxis } from './computeCardGrid';

export type CardsAdvancedSlot = CardSlotRect & { id: string };

export const DEFAULT_ADVANCED_SLOTS: CardsAdvancedSlot[] = [
	{
		id: 'advanced-poker',
		xMm: 18,
		yMm: 24,
		widthMm: POKER_WIDTH_MM,
		heightMm: POKER_HEIGHT_MM,
	},
	{
		id: 'advanced-euro',
		xMm: 110,
		yMm: 24,
		widthMm: EURO_WIDTH_MM,
		heightMm: EURO_HEIGHT_MM,
	},
];

const PAGE: CardsPageLayout = {
	pageWidthMm: A4_PORTRAIT_WIDTH_MM,
	pageHeightMm: A4_PORTRAIT_HEIGHT_MM,
	slots: [],
};

let advancedSlotsCache: CardSlotRect[] = DEFAULT_ADVANCED_SLOTS.map(toSlotRect);

function toSlotRect(slot: CardSlotRect): CardSlotRect {
	return {
		xMm: slot.xMm,
		yMm: slot.yMm,
		widthMm: slot.widthMm,
		heightMm: slot.heightMm,
	};
}

export const setCardsAdvancedSlotsCache = (
	slots: readonly CardSlotRect[]
): void => {
	advancedSlotsCache = slots.map(toSlotRect);
};

export const getCardsAdvancedSlotsCache = (): CardSlotRect[] =>
	advancedSlotsCache.map(toSlotRect);

export const sanitizeAdvancedSlot = (
	slot: CardSlotRect,
	fallback: CardSlotRect = DEFAULT_ADVANCED_SLOTS[0]
): CardSlotRect => ({
	xMm: Number.isFinite(slot.xMm) ? slot.xMm : fallback.xMm,
	yMm: Number.isFinite(slot.yMm) ? slot.yMm : fallback.yMm,
	widthMm: clampCardWidthMm(slot.widthMm, fallback.widthMm),
	heightMm: clampCardHeightMm(slot.heightMm, fallback.heightMm),
});

const resolvedCardSize = (settings: CardsLayoutSettings) =>
	sizeForPreset(
		settings.sizePreset,
		settings.cardWidthMm,
		settings.cardHeightMm
	);

const resolvedSpacing = (settings: CardsLayoutSettings) => ({
	bleedMm: nonNegativeMm(settings.bleedMm),
	marginMm: nonNegativeMm(settings.marginMm),
	gapXMm: nonNegativeMm(settings.gapXMm),
	gapYMm: nonNegativeMm(settings.gapYMm),
});

export const resolvedGridCounts = (
	settings: CardsLayoutSettings
): { rows: number; cols: number } => {
	const size = resolvedCardSize(settings);
	const spacing = resolvedSpacing(settings);
	if (settings.autoGrid) {
		return computeCardGrid({
			cardWidthMm: size.widthMm,
			cardHeightMm: size.heightMm,
			bleedMm: spacing.bleedMm,
			marginMm: spacing.marginMm,
			gapXMm: spacing.gapXMm,
			gapYMm: spacing.gapYMm,
		});
	}
	return {
		rows: clampGridCount(settings.rows),
		cols: clampGridCount(settings.cols),
	};
};

export type GutterfoldRowsResult = {
	requestedRows: number;
	rows: number;
	adjusted: boolean;
	fits: boolean;
};

export const resolveGutterfoldRows = (
	settings: CardsLayoutSettings
): GutterfoldRowsResult => {
	const size = resolvedCardSize(settings);
	const spacing = resolvedSpacing(settings);
	const maxRows = maxCardsAlongAxis(
		A4_PORTRAIT_HEIGHT_MM,
		size.heightMm,
		spacing.bleedMm,
		spacing.marginMm,
		spacing.gapYMm
	);
	const requestedRows = resolvedGridCounts(settings).rows;

	if (maxRows < 2) {
		return {
			requestedRows,
			rows: 0,
			adjusted: true,
			fits: false,
		};
	}

	const maxEven = maxRows % 2 === 0 ? maxRows : maxRows - 1;
	let rows = requestedRows;

	if (rows % 2 !== 0) {
		const down = rows - 1;
		const up = rows + 1;
		if (down >= 2 && down <= maxEven) rows = down;
		else if (up <= maxEven) rows = up;
		else rows = maxEven;
	}

	if (rows > maxEven) rows = maxEven;
	if (rows < 2) rows = maxEven;

	return {
		requestedRows,
		rows,
		adjusted: rows !== requestedRows,
		fits: true,
	};
};

const occupiedSize = (
	count: number,
	cardSizeMm: number,
	bleedMm: number,
	gapMm: number
): number => {
	if (count <= 0) return 0;
	return 2 * bleedMm + count * cardSizeMm + (count - 1) * gapMm;
};

const centeredOrigin = (pageSizeMm: number, occupiedMm: number): number =>
	(pageSizeMm - occupiedMm) / 2;

const gridSlots = (
	rows: number,
	cols: number,
	cardWidthMm: number,
	cardHeightMm: number,
	bleedMm: number,
	gapXMm: number,
	gapYMm: number,
	marginMm: number
): CardSlotRect[] => {
	if (rows <= 0 || cols <= 0) return [];

	const occupiedW = occupiedSize(cols, cardWidthMm, bleedMm, gapXMm);
	const occupiedH = occupiedSize(rows, cardHeightMm, bleedMm, gapYMm);
	const usableW = Math.max(0, A4_PORTRAIT_WIDTH_MM - 2 * marginMm);
	const usableH = Math.max(0, A4_PORTRAIT_HEIGHT_MM - 2 * marginMm);
	const originX = marginMm + centeredOrigin(usableW, occupiedW) + bleedMm;
	const originY = marginMm + centeredOrigin(usableH, occupiedH) + bleedMm;
	const slots: CardSlotRect[] = [];

	for (let row = 0; row < rows; row += 1) {
		for (let col = 0; col < cols; col += 1) {
			slots.push({
				xMm: originX + col * (cardWidthMm + gapXMm),
				yMm: originY + row * (cardHeightMm + gapYMm),
				widthMm: cardWidthMm,
				heightMm: cardHeightMm,
			});
		}
	}

	return slots;
};

const gutterfoldSlots = (settings: CardsLayoutSettings): CardSlotRect[] => {
	const size = resolvedCardSize(settings);
	const spacing = resolvedSpacing(settings);
	const { cols } = resolvedGridCounts(settings);
	const { rows } = resolveGutterfoldRows(settings);
	const all = gridSlots(
		rows,
		cols,
		size.widthMm,
		size.heightMm,
		spacing.bleedMm,
		spacing.gapXMm,
		spacing.gapYMm,
		spacing.marginMm
	);
	if (all.length === 0) return [];

	const half = rows / 2;
	const fronts: CardSlotRect[] = [];
	const backs: CardSlotRect[] = [];

	for (let row = 0; row < half; row += 1) {
		for (let col = 0; col < cols; col += 1) {
			fronts.push(all[row * cols + col]);
			const backRow = rows - 1 - row;
			const backCol = cols - 1 - col;
			backs.push(all[backRow * cols + backCol]);
		}
	}

	return [...fronts, ...backs];
};

const stackedSlot = (settings: CardsLayoutSettings): CardSlotRect[] => {
	const size = resolvedCardSize(settings);
	const spacing = resolvedSpacing(settings);
	return gridSlots(
		1,
		1,
		size.widthMm,
		size.heightMm,
		spacing.bleedMm,
		spacing.gapXMm,
		spacing.gapYMm,
		spacing.marginMm
	);
};

const advancedSlotsForLayout = (
	advancedSlots?: readonly CardSlotRect[]
): CardSlotRect[] => {
	const source =
		advancedSlots !== undefined ? advancedSlots : advancedSlotsCache;
	return source.map((slot, index) =>
		sanitizeAdvancedSlot(
			slot,
			DEFAULT_ADVANCED_SLOTS[index] ?? DEFAULT_ADVANCED_SLOTS[0]
		)
	);
};

const firstPageSlots = (
	settings: CardsLayoutSettings,
	advancedSlots?: readonly CardSlotRect[]
): CardSlotRect[] => {
	switch (settings.layoutMode) {
		case 'gutterfold':
			return gutterfoldSlots(settings);
		case 'stacked':
			return stackedSlot(settings);
		case 'advanced':
			return advancedSlotsForLayout(advancedSlots);
		case 'grid':
		default: {
			const size = resolvedCardSize(settings);
			const spacing = resolvedSpacing(settings);
			const { rows, cols } = resolvedGridCounts(settings);
			return gridSlots(
				rows,
				cols,
				size.widthMm,
				size.heightMm,
				spacing.bleedMm,
				spacing.gapXMm,
				spacing.gapYMm,
				spacing.marginMm
			);
		}
	}
};

const facesPerPage = (
	settings: CardsLayoutSettings,
	page: CardsPageLayout
): number => {
	if (settings.layoutMode === 'gutterfold') {
		return Math.floor(page.slots.length / 2);
	}
	if (settings.layoutMode === 'stacked') return 1;
	return page.slots.length;
};

const pageCountFor = (cardCount: number, perPage: number): number => {
	if (perPage <= 0) return 1;
	const faces = Math.max(0, Math.floor(cardCount));
	if (faces === 0) return 1;
	return Math.ceil(faces / perPage);
};

const pageWithSlots = (slots: CardSlotRect[]): CardsPageLayout => ({
	...PAGE,
	slots,
});

/** First A4 page of slot rectangles for the current layout mode. */
export const computeCardsLayout = (
	settings: CardsLayoutSettings,
	advancedSlots?: readonly CardSlotRect[]
): CardsPageLayout => pageWithSlots(firstPageSlots(settings, advancedSlots));

/** Every A4 page needed for `cardCount` printable faces. */
export const computeCardsLayoutPages = (
	settings: CardsLayoutSettings,
	cardCount: number,
	advancedSlots?: readonly CardSlotRect[]
): CardsPageLayout[] => {
	const first = pageWithSlots(firstPageSlots(settings, advancedSlots));
	const perPage = facesPerPage(settings, first);
	const pages = pageCountFor(cardCount, perPage);
	return Array.from({ length: pages }, () => ({
		pageWidthMm: first.pageWidthMm,
		pageHeightMm: first.pageHeightMm,
		slots: first.slots.map(toSlotRect),
	}));
};

export const computeCardsSheetLayouts = computeCardsLayoutPages;

export default computeCardsLayout;

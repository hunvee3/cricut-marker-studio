import { nonNegativeMm } from './cardSizes';
import { getPortraitPageMm, type PageSize } from './pageSize';

export type CardGridInput = {
	cardWidthMm: number;
	cardHeightMm: number;
	bleedMm: number;
	marginMm: number;
	gapXMm: number;
	gapYMm: number;
	pageWidthMm?: number;
	pageHeightMm?: number;
	pageSize?: PageSize;
};

export type CardGridResult = {
	rows: number;
	cols: number;
};

/**
 * Max cards along one axis:
 * n * cardSize + (n - 1) * gap + 2 * bleed <= pageSize - 2 * margin
 */
export const maxCardsAlongAxis = (
	pageSizeMm: number,
	cardSizeMm: number,
	bleedMm: number,
	marginMm: number,
	gapMm: number
): number => {
	const page = nonNegativeMm(pageSizeMm);
	const card = nonNegativeMm(cardSizeMm);
	const bleed = nonNegativeMm(bleedMm);
	const margin = nonNegativeMm(marginMm);
	const gap = nonNegativeMm(gapMm);
	const usable = page - 2 * margin;
	const outerBleed = 2 * bleed;
	if (card <= 0 || usable < card + outerBleed) return 0;

	const stride = card + gap;
	if (stride <= 0) return 0;

	return Math.max(0, Math.floor((usable - outerBleed + gap) / stride));
};

/** Max rows and columns that fit on A4 portrait for the given card and spacing. */
export const computeCardGrid = (input: CardGridInput): CardGridResult => {
	const dims = getPortraitPageMm(input.pageSize ?? 'A4');
	const pageWidthMm = input.pageWidthMm ?? dims.width;
	const pageHeightMm = input.pageHeightMm ?? dims.height;

	return {
		cols: maxCardsAlongAxis(
			pageWidthMm,
			input.cardWidthMm,
			input.bleedMm,
			input.marginMm,
			input.gapXMm
		),
		rows: maxCardsAlongAxis(
			pageHeightMm,
			input.cardHeightMm,
			input.bleedMm,
			input.marginMm,
			input.gapYMm
		),
	};
};

export default computeCardGrid;

import { mmToPdfPoints } from './mmToPdfPoints';
import { getLandscapePagePt, type PageSize } from './pageSize';

export const A4_LANDSCAPE_WIDTH_MM = 297;
export const A4_LANDSCAPE_HEIGHT_MM = 210;
export const BLEED_MM = 5;

export const A4_LANDSCAPE_WIDTH_PT = mmToPdfPoints(A4_LANDSCAPE_WIDTH_MM);
export const A4_LANDSCAPE_HEIGHT_PT = mmToPdfPoints(A4_LANDSCAPE_HEIGHT_MM);
export const BLEED_PT = mmToPdfPoints(BLEED_MM);

export type BookletRect = { x: number; y: number; w: number; h: number };

export type BookletLayoutInput = {
	contentHeightMm: number;
	gapMm: number;
	sourcePageWidthPt: number;
	sourcePageHeightPt: number;
	pageSize?: PageSize;
};

export type BookletLayoutResult = {
	sheetWidthPt: number;
	sheetHeightPt: number;
	contentHeightPt: number;
	gapPt: number;
	scaledWidthPt: number;
	scale: number;
	leftRect: BookletRect;
	rightRect: BookletRect;
	/** Outer trim spanning both pages + gap (for cutting crosses). */
	trimRect: BookletRect;
	bleedPt: number;
	layoutClamped: boolean;
	clampWarning: string | null;
};

const clampNumber = (n: number, min: number, max: number) =>
	Math.min(max, Math.max(min, n));

/**
 * Scale/place two pages on A4 landscape with signed gap and 5 mm outer bleed
 * reserved on outer edges only. Clamps height/gap when the layout would not fit.
 */
export const computeBookletLayout = (
	input: BookletLayoutInput
): BookletLayoutResult => {
	const pageSize: PageSize = input.pageSize ?? 'A4';
	const { width: sheetW, height: sheetH } = getLandscapePagePt(pageSize);
	const bleed = BLEED_PT;

	const sourceW = Math.max(input.sourcePageWidthPt, 1);
	const sourceH = Math.max(input.sourcePageHeightPt, 1);

	const desiredHeightPt = mmToPdfPoints(
		Number.isFinite(input.contentHeightMm) ? input.contentHeightMm : 0
	);
	const desiredGapPt = mmToPdfPoints(
		Number.isFinite(input.gapMm) ? input.gapMm : 0
	);

	let layoutClamped = false;
	const reasons: string[] = [];

	// Usable content height with top+bottom outer bleed
	const maxHeightPt = Math.max(sheetH - 2 * bleed, 1);
	let contentHeightPt = desiredHeightPt > 0 ? desiredHeightPt : maxHeightPt;
	if (contentHeightPt > maxHeightPt) {
		contentHeightPt = maxHeightPt;
		layoutClamped = true;
		reasons.push('content height');
	}

	// If pages are too wide even fully overlapped, shrink height further
	const maxWidthForSingle = Math.max(sheetW - 2 * bleed, 1);
	const heightForWidthCap = (maxWidthForSingle * sourceH) / sourceW;
	if (contentHeightPt > heightForWidthCap) {
		contentHeightPt = heightForWidthCap;
		layoutClamped = true;
		if (!reasons.includes('content height')) reasons.push('content height');
	}

	const scale = contentHeightPt / sourceH;
	const scaledWidthPt = sourceW * scale;

	const maxGapPt = sheetW - 2 * bleed - 2 * scaledWidthPt;
	const minGapPt = -scaledWidthPt; // full overlap
	let gapPt = desiredGapPt;
	if (gapPt > maxGapPt || gapPt < minGapPt) {
		gapPt = clampNumber(desiredGapPt, minGapPt, maxGapPt);
		layoutClamped = true;
		reasons.push('gap');
	}

	const pairWidth = 2 * scaledWidthPt + gapPt;
	const pairHeight = contentHeightPt;
	const blockW = pairWidth + 2 * bleed;
	const blockH = pairHeight + 2 * bleed;
	const blockX = (sheetW - blockW) / 2;
	const blockY = (sheetH - blockH) / 2;

	const leftRect: BookletRect = {
		x: blockX + bleed,
		y: blockY + bleed,
		w: scaledWidthPt,
		h: contentHeightPt,
	};
	const rightRect: BookletRect = {
		x: leftRect.x + scaledWidthPt + gapPt,
		y: leftRect.y,
		w: scaledWidthPt,
		h: contentHeightPt,
	};
	const trimRect: BookletRect = {
		x: leftRect.x,
		y: leftRect.y,
		w: pairWidth,
		h: pairHeight,
	};

	const clampWarning = layoutClamped
		? `Layout was adjusted to fit ${pageSize} landscape (${reasons.join(' and ')} clamped). Generate is still available.`
		: null;

	return {
		sheetWidthPt: sheetW,
		sheetHeightPt: sheetH,
		contentHeightPt,
		gapPt,
		scaledWidthPt,
		scale,
		leftRect,
		rightRect,
		trimRect,
		bleedPt: bleed,
		layoutClamped,
		clampWarning,
	};
};

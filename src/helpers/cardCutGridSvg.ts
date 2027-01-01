import type { CardSlotRect, CardsLayoutSettings } from '../cards/types';
import { computeCardsLayout } from './computeCardsLayout';
import type { PageSize } from './pageSize';

export const CUT_GRID_SVG_FILE_NAME = 'card-cut-grid.svg';
export const DEFAULT_CUT_GRID_RADIUS_MM = 0;

export type CutGridBounds = {
	originXMm: number;
	originYMm: number;
	widthMm: number;
	heightMm: number;
};

export type CutGridRect = {
	xMm: number;
	yMm: number;
	widthMm: number;
	heightMm: number;
	radiusMm: number;
};

export type CutGridDrawing = {
	widthMm: number;
	heightMm: number;
	rects: CutGridRect[];
	fileName: string;
	markup: string;
};

const isValidSlot = (slot: CardSlotRect): boolean =>
	Number.isFinite(slot.xMm) &&
	Number.isFinite(slot.yMm) &&
	Number.isFinite(slot.widthMm) &&
	Number.isFinite(slot.heightMm) &&
	slot.widthMm > 0 &&
	slot.heightMm > 0;

const formatMm = (value: number): string => {
	const rounded = Math.round(value * 1000) / 1000;
	return String(rounded);
};

/** First-sheet trim slots only. Deck occupancy and later sheets are ignored. */
export const firstSheetCutSlots = (
	settings: CardsLayoutSettings,
	advancedSlots?: readonly CardSlotRect[],
	pageSize: PageSize = 'A4'
): CardSlotRect[] =>
	computeCardsLayout(settings, advancedSlots, pageSize).slots.filter(isValidSlot);

export const cutGridBounds = (
	slots: readonly CardSlotRect[]
): CutGridBounds | null => {
	if (slots.length === 0) return null;

	let originXMm = Infinity;
	let originYMm = Infinity;
	let maxRightMm = -Infinity;
	let maxBottomMm = -Infinity;

	for (const slot of slots) {
		originXMm = Math.min(originXMm, slot.xMm);
		originYMm = Math.min(originYMm, slot.yMm);
		maxRightMm = Math.max(maxRightMm, slot.xMm + slot.widthMm);
		maxBottomMm = Math.max(maxBottomMm, slot.yMm + slot.heightMm);
	}

	return {
		originXMm,
		originYMm,
		widthMm: maxRightMm - originXMm,
		heightMm: maxBottomMm - originYMm,
	};
};

export const maxCutGridRadiusMm = (slots: readonly CardSlotRect[]): number => {
	if (slots.length === 0) return 0;
	return Math.min(
		...slots.map((slot) => Math.min(slot.widthMm, slot.heightMm) / 2)
	);
};

export const clampCutGridRadiusMm = (
	value: number,
	slots: readonly CardSlotRect[],
	fallback = DEFAULT_CUT_GRID_RADIUS_MM
): number => {
	if (!Number.isFinite(value) || value < 0) return fallback;
	return Math.min(value, maxCutGridRadiusMm(slots));
};

export const cutGridRects = (
	slots: readonly CardSlotRect[],
	bounds: CutGridBounds,
	radiusMm: number
): CutGridRect[] =>
	slots.map((slot) => ({
		xMm: slot.xMm - bounds.originXMm,
		yMm: slot.yMm - bounds.originYMm,
		widthMm: slot.widthMm,
		heightMm: slot.heightMm,
		radiusMm,
	}));

export const cutGridSvgMarkup = (
	widthMm: number,
	heightMm: number,
	rects: readonly CutGridRect[]
): string => {
	const body = rects
		.map(
			(rect) =>
				`  <rect x="${formatMm(rect.xMm)}" y="${formatMm(rect.yMm)}" width="${formatMm(rect.widthMm)}" height="${formatMm(rect.heightMm)}" rx="${formatMm(rect.radiusMm)}" ry="${formatMm(rect.radiusMm)}" fill="#000000" />`
		)
		.join('\n');

	return [
		`<svg xmlns="http://www.w3.org/2000/svg" width="${formatMm(widthMm)}mm" height="${formatMm(heightMm)}mm" viewBox="0 0 ${formatMm(widthMm)} ${formatMm(heightMm)}">`,
		body,
		`</svg>`,
		``,
	].join('\n');
};

export const buildCutGridDrawing = (
	settings: CardsLayoutSettings,
	advancedSlots: readonly CardSlotRect[] | undefined,
	radiusMm: number,
	pageSize: PageSize = 'A4'
): CutGridDrawing | null => {
	const slots = firstSheetCutSlots(settings, advancedSlots, pageSize);
	const bounds = cutGridBounds(slots);
	if (!bounds) return null;

	const radius = clampCutGridRadiusMm(radiusMm, slots);
	const rects = cutGridRects(slots, bounds, radius);

	return {
		widthMm: bounds.widthMm,
		heightMm: bounds.heightMm,
		rects,
		fileName: CUT_GRID_SVG_FILE_NAME,
		markup: cutGridSvgMarkup(bounds.widthMm, bounds.heightMm, rects),
	};
};

export const formatCutGridMm = formatMm;

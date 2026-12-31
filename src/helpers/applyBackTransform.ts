import { DEFAULT_CARDS_LAYOUT } from '../cards/defaults';
import type { CardSlotRect, CardsLayoutSettings } from '../cards/types';
import { finiteOr } from './cardSizes';

/** Inclusive scale bounds for back-image alignment. */
export const MIN_BACK_SCALE = 0.5;
export const MAX_BACK_SCALE = 1.5;

export type BackAlignSettings = Pick<
	CardsLayoutSettings,
	'backScale' | 'backRotationDeg' | 'backOffsetXMm' | 'backOffsetYMm'
>;

/**
 * Axis-aligned draw box for a back image, plus rotation around that box centre.
 *
 * Coordinate system (same as `computeCardsLayout` slot rects):
 * - Origin at the top-left of the A4 page
 * - `+x` to the right, `+y` down, units in millimetres
 * - Positive `offsetXMm` moves the image right; positive `offsetYMm` moves it down
 * - `rotationDeg` is clockwise-positive in this Y-down space
 */
export type TransformedBackRect = CardSlotRect & {
	rotationDeg: number;
};

const clampNumber = (
	value: number,
	min: number,
	max: number,
	fallback: number
): number => Math.min(max, Math.max(min, finiteOr(value, fallback)));

export const clampBackScale = (
	value: number,
	fallback = DEFAULT_CARDS_LAYOUT.backScale
): number => clampNumber(value, MIN_BACK_SCALE, MAX_BACK_SCALE, fallback);

export const clampBackRotationDeg = (
	value: number,
	fallback = DEFAULT_CARDS_LAYOUT.backRotationDeg
): number => finiteOr(value, fallback);

export const clampBackOffsetMm = (value: number, fallback = 0): number =>
	finiteOr(value, fallback);

export const clampBackAlignSettings = (
	settings: BackAlignSettings
): BackAlignSettings => ({
	backScale: clampBackScale(settings.backScale),
	backRotationDeg: clampBackRotationDeg(settings.backRotationDeg),
	backOffsetXMm: clampBackOffsetMm(
		settings.backOffsetXMm,
		DEFAULT_CARDS_LAYOUT.backOffsetXMm
	),
	backOffsetYMm: clampBackOffsetMm(
		settings.backOffsetYMm,
		DEFAULT_CARDS_LAYOUT.backOffsetYMm
	),
});

/**
 * Scale a back slot around its centre, then shift by the layout offsets.
 * Rotation is not baked into the axis-aligned rect; consumers rotate the
 * image around the returned draw-rect centre.
 */
export const applyBackTransform = (
	slot: CardSlotRect,
	settings: BackAlignSettings
): TransformedBackRect => {
	const aligned = clampBackAlignSettings(settings);
	const widthMm = finiteOr(slot.widthMm, 0) * aligned.backScale;
	const heightMm = finiteOr(slot.heightMm, 0) * aligned.backScale;
	const centerXMm = finiteOr(slot.xMm, 0) + finiteOr(slot.widthMm, 0) / 2;
	const centerYMm = finiteOr(slot.yMm, 0) + finiteOr(slot.heightMm, 0) / 2;

	return {
		xMm: centerXMm - widthMm / 2 + aligned.backOffsetXMm,
		yMm: centerYMm - heightMm / 2 + aligned.backOffsetYMm,
		widthMm,
		heightMm,
		rotationDeg: aligned.backRotationDeg,
	};
};

/**
 * Reverse columns within each row of a row-major slot list.
 *
 * Long-edge duplex flips the sheet left-to-right, so the front card in the
 * left column lands on the right column of the back page. Pair faces in deck
 * order with this mirrored slot list. Incomplete last rows reverse only the
 * slots present in that row. `cols < 1` returns a shallow copy.
 */
export const mirrorBackSlotsForLongEdge = (
	slots: readonly CardSlotRect[],
	cols: number
): CardSlotRect[] => {
	const columnCount = Math.floor(finiteOr(cols, 0));
	if (columnCount < 1) return slots.slice();

	const mirrored: CardSlotRect[] = [];
	for (let start = 0; start < slots.length; start += columnCount) {
		const row = slots.slice(start, start + columnCount);
		row.reverse();
		mirrored.push(...row);
	}
	return mirrored;
};

/**
 * Reverse rows of a row-major slot list.
 *
 * Short-edge duplex flips the sheet top-to-bottom, so the front card in the
 * top row lands on the bottom row of the back page. Incomplete last rows stay
 * together and move as a group. `cols < 1` returns a shallow copy.
 */
export const mirrorBackSlotsForShortEdge = (
	slots: readonly CardSlotRect[],
	cols: number
): CardSlotRect[] => {
	const columnCount = Math.floor(finiteOr(cols, 0));
	if (columnCount < 1) return slots.slice();

	const rows: CardSlotRect[][] = [];
	for (let start = 0; start < slots.length; start += columnCount) {
		rows.push(slots.slice(start, start + columnCount));
	}
	return rows.reverse().flat();
};

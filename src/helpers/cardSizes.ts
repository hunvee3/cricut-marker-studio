import {
	A4_PORTRAIT_HEIGHT_MM,
	A4_PORTRAIT_WIDTH_MM,
	EURO_HEIGHT_MM,
	EURO_WIDTH_MM,
	POKER_HEIGHT_MM,
	POKER_WIDTH_MM,
} from '../cards/defaults';
import type { CardSizePreset } from '../cards/types';

export const MIN_CARD_SIZE_MM = 10;
export const MAX_CARD_WIDTH_MM = A4_PORTRAIT_WIDTH_MM;
export const MAX_CARD_HEIGHT_MM = A4_PORTRAIT_HEIGHT_MM;
export const MIN_GRID_COUNT = 1;

export type CardSizeMm = {
	widthMm: number;
	heightMm: number;
};

export const CARD_SIZE_PRESETS: Record<
	Exclude<CardSizePreset, 'custom'>,
	CardSizeMm & { label: string }
> = {
	poker: { widthMm: POKER_WIDTH_MM, heightMm: POKER_HEIGHT_MM, label: 'Poker' },
	euro: { widthMm: EURO_WIDTH_MM, heightMm: EURO_HEIGHT_MM, label: 'Euro' },
};

export const finiteOr = (value: number, fallback: number): number =>
	Number.isFinite(value) ? value : fallback;

export const nonNegativeMm = (value: number, fallback = 0): number =>
	Math.max(0, finiteOr(value, fallback));

const clampMm = (value: number, min: number, max: number, fallback: number): number =>
	Math.min(max, Math.max(min, finiteOr(value, fallback)));

export const clampCardWidthMm = (
	value: number,
	fallback = POKER_WIDTH_MM
): number => clampMm(value, MIN_CARD_SIZE_MM, MAX_CARD_WIDTH_MM, fallback);

export const clampCardHeightMm = (
	value: number,
	fallback = POKER_HEIGHT_MM
): number => clampMm(value, MIN_CARD_SIZE_MM, MAX_CARD_HEIGHT_MM, fallback);

export const clampGridCount = (value: number, fallback = MIN_GRID_COUNT): number => {
	const n = finiteOr(value, fallback);
	return Math.max(MIN_GRID_COUNT, Math.floor(n));
};

export const sizeForPreset = (
	preset: CardSizePreset,
	widthMm: number,
	heightMm: number
): CardSizeMm => {
	if (preset === 'poker' || preset === 'euro') {
		const presetSize = CARD_SIZE_PRESETS[preset];
		return { widthMm: presetSize.widthMm, heightMm: presetSize.heightMm };
	}
	return {
		widthMm: clampCardWidthMm(widthMm),
		heightMm: clampCardHeightMm(heightMm),
	};
};

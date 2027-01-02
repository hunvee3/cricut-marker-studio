import type { BoardSettings } from './types';

export const DEFAULT_BOARD_SETTINGS: Readonly<BoardSettings> = {
	rows: 2, cols: 2, orientation: 'portrait',
	pageMode: 'single-cell', sizingMode: 'max-fit',
	customWidthMm: 400, customHeightMm: 560, // unused unless custom
	imageFit: 'stretch', // Cards convention
	bleedMm: 3, bleedMode: 'expand', marginMm: 5,
	gutterMm: 2, boardThicknessMm: 2,
};
export const DEFAULT_BOARD_ARTWORK: null = null;

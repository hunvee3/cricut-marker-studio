import type { CardsLayoutSettings } from './types';

export const A4_PORTRAIT_WIDTH_MM = 210;
export const A4_PORTRAIT_HEIGHT_MM = 297;

export const POKER_WIDTH_MM = 63.5;
export const POKER_HEIGHT_MM = 88.9;
export const EURO_WIDTH_MM = 59;
export const EURO_HEIGHT_MM = 92;

export const DEFAULT_CARDS_LAYOUT: CardsLayoutSettings = {
	sizePreset: 'poker',
	cardWidthMm: POKER_WIDTH_MM,
	cardHeightMm: POKER_HEIGHT_MM,
	imageFit: 'stretch',
	cardRotation: 0,
	autoGrid: true,
	rows: 3,
	cols: 3,
	bleedMm: 3,
	bleedMode: 'scale',
	marginMm: 5,
	gapXMm: 0,
	gapYMm: 0,
	outerFrame: false,
	backgroundColor: '#ffffff',
	cutMarks: 'normal',
	cutMarkColor: '#8c8c8c',
	cutGridRadiusMm: 0,
	layoutMode: 'grid',
	duplexMode: 'same-back',
	duplexFlip: 'long-edge',
	sharedBack: null,
	backScale: 1,
	backRotationDeg: 0,
	backOffsetXMm: 0,
	backOffsetYMm: 0,
};

export const createCardId = (): string =>
	`card-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

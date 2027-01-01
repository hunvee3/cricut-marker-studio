import type { QuarterTurn } from '../helpers/quarterTurn';
/** Shared Cards workspace types. Feature branches extend behavior, not these shapes. */

export type CardSizePreset = 'poker' | 'euro' | 'custom';

/** How to place artwork when the image proportions differ from the card size. */
export type CardImageFit = 'stretch' | 'crop' | 'fit';

/**
 * How bleed is filled past the trim.
 * `scale` enlarges the artwork into the bleed box.
 * `expand` keeps the card at trim size and stretches edge pixels outward.
 */
export type CardBleedMode = 'scale' | 'expand';

export type DuplexMode = 'single' | 'same-back' | 'different-backs';

/** Printer duplex flip. Long edge is the current default for portrait sheets. */
export type DuplexFlip = 'long-edge' | 'short-edge' | 'none';

export type CutMarkStyle = 'none' | 'normal' | 'cross' | 'perforation' | 'to-edge';

export type LayoutMode = 'grid' | 'gutterfold' | 'stacked' | 'advanced';

export type CardImageAsset = {
	id: string;
	fileName: string;
	url: string;
	file: File;
};

export type CardDeckItem = {
	id: string;
	front: CardImageAsset | null;
	back: CardImageAsset | null;
	copies: number;
};

export type CardsLayoutSettings = {
	sizePreset: CardSizePreset;
	cardWidthMm: number;
	cardHeightMm: number;
	imageFit: CardImageFit;
	cardRotation: QuarterTurn;
	autoGrid: boolean;
	rows: number;
	cols: number;
	bleedMm: number;
	bleedMode: CardBleedMode;
	marginMm: number;
	/** Horizontal gap between cards, in mm. */
	gapXMm: number;
	/** Vertical gap between cards, in mm. */
	gapYMm: number;
	outerFrame: boolean;
	backgroundColor: string;
	cutMarks: CutMarkStyle;
	cutMarkColor: string;
	/** Corner radius of the plotter cut SVG, in millimetres. */
	cutGridRadiusMm: number;
	layoutMode: LayoutMode;
	duplexMode: DuplexMode;
	duplexFlip: DuplexFlip;
	/** Shared back used by same-back. */
	sharedBack: CardImageAsset | null;
	backScale: number;
	backRotationDeg: number;
	backOffsetXMm: number;
	backOffsetYMm: number;
};

export type CardSlotRect = {
	xMm: number;
	yMm: number;
	widthMm: number;
	heightMm: number;
};

export type CardsPageLayout = {
	pageWidthMm: number;
	pageHeightMm: number;
	slots: CardSlotRect[];
};

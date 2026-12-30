/** Shared Cards workspace types. Feature branches extend behavior, not these shapes. */

export type CardSizePreset = 'poker' | 'euro' | 'custom';

export type DuplexMode =
	| 'single'
	| 'same-back'
	| 'different-backs'
	| 'one-front-n-backs'
	| 'n-fronts-one-back';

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
	autoGrid: boolean;
	rows: number;
	cols: number;
	bleedMm: number;
	marginMm: number;
	gapMm: number;
	outerFrame: boolean;
	backgroundColor: string;
	cutMarks: CutMarkStyle;
	layoutMode: LayoutMode;
	duplexMode: DuplexMode;
	/** Shared back used by same-back and n-fronts-one-back. */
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

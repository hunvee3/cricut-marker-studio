export type CutterMimeType = 'image/png' | 'image/jpeg' | 'application/pdf';

export type CutterSourceImage = {
	file: File;
	url: string;
	fileName: string;
	mimeType: CutterMimeType;
	pixelWidth: number;
	pixelHeight: number;
	dpi: number;
	dpiFromMetadata?: boolean;
	pageCount: number;
	previewPage: number;
	cutFrom: number;
	cutTo: number;
};

export type CutterSettings = {
	cellWidthMm: number;
	cellHeightMm: number;
	gapXMm: number;
	gapYMm: number;
	marginTopMm: number;
	marginRightMm: number;
	marginBottomMm: number;
	marginLeftMm: number;
	marginsLocked: boolean;
};

export type CutLineOrientation = 'horizontal' | 'vertical';
export type CutLineKind = 'cell-edge' | 'gap-edge' | 'added';

export type CutLine = {
	id: string;
	orientation: CutLineOrientation;
	positionPx: number;
	kind: CutLineKind;
};

export type CutterCell = {
	row: number;
	col: number;
	xPx: number;
	yPx: number;
	widthPx: number;
	heightPx: number;
};

export type CutPiece = {
	file: File;
	fileName: string;
	row: number;
	col: number;
	page: number;
};

export type CutterSourceRef = {
	fileName: string;
	mimeType: CutterMimeType;
	entry: string;
	previewPage: number;
	cutFrom: number;
	cutTo: number;
	dpi?: number;
};

export type CutterProjectState = {
	settings: CutterSettings;
	lines: CutLine[];
	cells: CutterCell[];
	source: CutterSourceRef | null;
};

export type ImageCutterSession = {
	source: CutterSourceImage | null;
	settings: CutterSettings;
	lines: CutLine[];
	cells: CutterCell[];
	pieces: CutPiece[];
};

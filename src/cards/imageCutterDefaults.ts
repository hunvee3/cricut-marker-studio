import { POKER_HEIGHT_MM, POKER_WIDTH_MM } from './defaults';
import type { CutterMimeType, CutterSettings, ImageCutterSession } from './imageCutterTypes';

export const DEFAULT_CUTTER_DPI = 300;

export const DEFAULT_CUTTER_SETTINGS: CutterSettings = {
	cellWidthMm: POKER_WIDTH_MM,
	cellHeightMm: POKER_HEIGHT_MM,
	gapXMm: 0,
	gapYMm: 0,
	marginTopMm: 0,
	marginRightMm: 0,
	marginBottomMm: 0,
	marginLeftMm: 0,
	marginsLocked: true,
};

export const createDefaultCutterSession = (): ImageCutterSession => ({
	source: null,
	settings: { ...DEFAULT_CUTTER_SETTINGS },
	lines: [],
	cells: [],
	pieces: [],
});

export const cutterArchiveEntry = (mimeType: CutterMimeType): string => {
	if (mimeType === 'image/jpeg') return 'cutter.jpg';
	if (mimeType === 'application/pdf') return 'cutter.pdf';
	return 'cutter.png';
};

export const clampCutterPage = (page: number, pageCount: number): number =>
	Math.min(pageCount, Math.max(1, Math.round(page)));

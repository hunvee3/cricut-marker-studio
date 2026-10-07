import type { CutRectangle } from '../store/atoms/cutRegionsAtom';

export type CssBox = {
	left: number;
	top: number;
	width: number;
	height: number;
};

/** Map a stored PDF cut rectangle to CSS box on the preview stage. */
export const pdfCutRectToCssBox = (
	rect: CutRectangle,
	displayScale: number,
	mainHeightPts: number
): CssBox => {
	const topPts = mainHeightPts - rect.y - rect.height;
	return {
		left: rect.x * displayScale,
		top: topPts * displayScale,
		width: rect.width * displayScale,
		height: rect.height * displayScale,
	};
};

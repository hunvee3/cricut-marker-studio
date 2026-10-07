import type { CutRectangle } from '../store/atoms/cutRegionsAtom';

const MIN_SIZE_PTS = 3;

export type CssDragRect = {
	left: number;
	top: number;
	width: number;
	height: number;
};

/**
 * Convert a CSS drag rect on the preview stage to a PDF cut rectangle
 * (main-page points, bottom-left origin). Returns null if too small after clamp.
 */
export const cssRectToPdfCutRect = (
	css: CssDragRect,
	displayScale: number,
	mainWidthPts: number,
	mainHeightPts: number,
	id: string
): CutRectangle | null => {
	if (displayScale <= 0) return null;

	let leftPts = css.left / displayScale;
	let topPts = css.top / displayScale;
	let widthPts = css.width / displayScale;
	let heightPts = css.height / displayScale;

	// Normalize negative drag directions
	if (widthPts < 0) {
		leftPts += widthPts;
		widthPts = -widthPts;
	}
	if (heightPts < 0) {
		topPts += heightPts;
		heightPts = -heightPts;
	}

	let x = leftPts;
	let yTop = topPts;
	let width = widthPts;
	let height = heightPts;

	// Clamp to page bounds (CSS top-left space first)
	if (x < 0) {
		width += x;
		x = 0;
	}
	if (yTop < 0) {
		height += yTop;
		yTop = 0;
	}
	if (x + width > mainWidthPts) {
		width = mainWidthPts - x;
	}
	if (yTop + height > mainHeightPts) {
		height = mainHeightPts - yTop;
	}

	if (width < MIN_SIZE_PTS || height < MIN_SIZE_PTS) return null;

	const y = mainHeightPts - yTop - height;

	return { id, x, y, width, height };
};

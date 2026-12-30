import {
	concatTransformationMatrix,
	popGraphicsState,
	pushGraphicsState,
	type PDFEmbeddedPage,
	type PDFPage,
} from 'pdf-lib';
import type { QuarterTurn } from './quarterTurn';

/**
 * Draw `embedded` centered on `dest`, rotated counter-clockwise by `turn`
 * around the page center. Destination page bounds clip overflow.
 */
export const drawPageRotatedCentered = (
	dest: PDFPage,
	embedded: PDFEmbeddedPage,
	turn: QuarterTurn,
	destWidth: number,
	destHeight: number
) => {
	const srcW = embedded.width;
	const srcH = embedded.height;
	const rad = (turn * Math.PI) / 180;
	const cos = Math.cos(rad);
	const sin = Math.sin(rad);
	const cx = destWidth / 2;
	const cy = destHeight / 2;

	dest.pushOperators(
		pushGraphicsState(),
		concatTransformationMatrix(1, 0, 0, 1, cx, cy),
		concatTransformationMatrix(cos, sin, -sin, cos, 0, 0),
		concatTransformationMatrix(1, 0, 0, 1, -srcW / 2, -srcH / 2)
	);
	dest.drawPage(embedded, {
		x: 0,
		y: 0,
		width: srcW,
		height: srcH,
	});
	dest.pushOperators(popGraphicsState());
};

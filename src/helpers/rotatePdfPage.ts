import { PDFDocument, type PDFPage } from 'pdf-lib';
import { drawPageRotatedCentered } from './drawRotatedPage';
import { rotatedPageSize, type QuarterTurn } from './quarterTurn';

/**
 * Return a page whose content is `page` rotated CCW about center.
 * Identity turn returns the original page. Other turns bake rotation into a
 * new page whose size is the rotated AABB, so later crops use visual axes.
 */
export const rotatePdfPage = async (
	page: PDFPage,
	turn: QuarterTurn
): Promise<PDFPage> => {
	if (turn === 0) return page;

	const srcW = page.getWidth();
	const srcH = page.getHeight();
	const rotated = rotatedPageSize({ width: srcW, height: srcH }, turn);

	const scratch = await PDFDocument.create();
	const embedded = await scratch.embedPage(page);
	const dest = scratch.addPage([rotated.width, rotated.height]);
	drawPageRotatedCentered(dest, embedded, turn, rotated.width, rotated.height);

	const bytes = await scratch.save();
	const loaded = await PDFDocument.load(bytes);
	return loaded.getPages()[0];
};

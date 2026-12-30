import type { PDFDocument, PDFEmbeddedPage, PDFPage } from 'pdf-lib';
import { computeTopLeftCropBox } from './computeTopLeftCropBox';
import { rotatePdfPage } from './rotatePdfPage';
import type { QuarterTurn } from './quarterTurn';

export type PreparedMarkerDraw = {
	embeddedPage: PDFEmbeddedPage;
	x: number;
	y: number;
	width: number;
	height: number;
};

export type DestPageSize = {
	width: number;
	height: number;
};

/**
 * Prepares a marker page for overlay onto a destination main page.
 * Rotates the marker about center first, then crops to a top-left
 * destination-sized region when the rotated marker is oversized.
 */
export const prepareMarkerPageForOverlay = async (
	destPdfDoc: PDFDocument,
	markerPage: PDFPage,
	destSize: DestPageSize,
	markerRotation: QuarterTurn = 0
): Promise<PreparedMarkerDraw> => {
	const rotatedPage = await rotatePdfPage(markerPage, markerRotation);
	const markerSize = {
		width: rotatedPage.getWidth(),
		height: rotatedPage.getHeight(),
	};

	const cropBox = computeTopLeftCropBox(destSize, markerSize);

	const embeddedPage =
		cropBox == null
			? await destPdfDoc.embedPage(rotatedPage)
			: await destPdfDoc.embedPage(rotatedPage, cropBox);

	return {
		embeddedPage,
		x: 0,
		y: 0,
		width: embeddedPage.width,
		height: embeddedPage.height,
	};
};

export default prepareMarkerPageForOverlay;

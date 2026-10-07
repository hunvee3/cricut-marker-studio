import type { PDFDocument, PDFEmbeddedPage, PDFPage } from 'pdf-lib';
import { computeTopLeftCropBox } from './computeTopLeftCropBox';

export type PreparedMarkerDraw = {
	embeddedPage: PDFEmbeddedPage;
	x: number;
	y: number;
	width: number;
	height: number;
};

/**
 * Prepares a marker page for overlay onto a main page.
 * Crops to a top-left main-sized region when the marker is oversized; otherwise embeds the full page.
 */
export const prepareMarkerPageForOverlay = async (
	mainPdfDoc: PDFDocument,
	markerPage: PDFPage,
	mainPage: PDFPage
): Promise<PreparedMarkerDraw> => {
	const mainSize = {
		width: mainPage.getWidth(),
		height: mainPage.getHeight(),
	};
	const markerSize = {
		width: markerPage.getWidth(),
		height: markerPage.getHeight(),
	};

	const cropBox = computeTopLeftCropBox(mainSize, markerSize);

	const embeddedPage =
		cropBox == null
			? await mainPdfDoc.embedPage(markerPage)
			: await mainPdfDoc.embedPage(markerPage, cropBox);

	return {
		embeddedPage,
		x: 0,
		y: 0,
		width: embeddedPage.width,
		height: embeddedPage.height,
	};
};

export default prepareMarkerPageForOverlay;

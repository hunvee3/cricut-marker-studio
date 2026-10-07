import * as pdfjsLib from 'pdfjs-dist';
import type { RenderParameters } from 'pdfjs-dist/types/src/display/api';

export type RenderedPdfPage = {
	canvas: HTMLCanvasElement;
	widthPts: number;
	heightPts: number;
};

/**
 * Renders a single PDF page to a canvas via pdf.js (no Generate-time crop).
 * `pageIndex` is 0-based. Sizes are returned in PDF points (scale 1 viewport).
 */
export const renderPdfPage = async (
	source: File | ArrayBuffer,
	pageIndex = 0,
	renderScale = 2
): Promise<RenderedPdfPage> => {
	const buffer =
		source instanceof File ? await source.arrayBuffer() : source.slice(0);
	const pdf = await pdfjsLib.getDocument({ data: buffer.slice(0) }).promise;
	const page = await pdf.getPage(pageIndex + 1);
	const baseViewport = page.getViewport({ scale: 1 });
	const viewport = page.getViewport({ scale: renderScale });

	const canvas = document.createElement('canvas');
	canvas.width = viewport.width;
	canvas.height = viewport.height;
	const context = canvas.getContext('2d');
	if (!context) {
		throw new Error('Could not get canvas 2D context');
	}

	const renderContext = {
		canvasContext: context,
		viewport,
	} as RenderParameters;

	await page.render(renderContext).promise;

	return {
		canvas,
		widthPts: baseViewport.width,
		heightPts: baseViewport.height,
	};
};

export default renderPdfPage;

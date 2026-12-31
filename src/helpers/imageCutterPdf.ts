import * as pdfjsLib from 'pdfjs-dist';
import type { RenderParameters } from 'pdfjs-dist/types/src/display/api';
import { DEFAULT_CUTTER_DPI } from '../cards/imageCutterDefaults';

export type CutterPdfPage = {
	blob: Blob;
	url: string;
	pixelWidth: number;
	pixelHeight: number;
	pageCount: number;
};

const loadPdf = async (file: File) => {
	const buffer = await file.arrayBuffer();
	return pdfjsLib.getDocument({ data: buffer.slice(0) }).promise;
};

export const readCutterPdfPageCount = async (file: File): Promise<number> => {
	const pdf = await loadPdf(file);
	if (pdf.numPages < 1) throw new Error('unreadable');
	return pdf.numPages;
};

export const renderCutterPdfPage = async (
	file: File,
	pageNumber: number,
	dpi = DEFAULT_CUTTER_DPI
): Promise<CutterPdfPage> => {
	const pdf = await loadPdf(file);
	if (pdf.numPages < 1) throw new Error('unreadable');
	const pageIndex = Math.min(pdf.numPages, Math.max(1, Math.round(pageNumber)));
	const page = await pdf.getPage(pageIndex);
	const viewport = page.getViewport({ scale: dpi / 72 });
	const canvas = document.createElement('canvas');
	canvas.width = Math.max(1, Math.round(viewport.width));
	canvas.height = Math.max(1, Math.round(viewport.height));
	const context = canvas.getContext('2d');
	if (!context) throw new Error('unreadable');
	await page.render({
		canvasContext: context,
		viewport,
	} as RenderParameters).promise;
	const blob = await new Promise<Blob>((resolve, reject) => {
		canvas.toBlob((value) => {
			if (!value) {
				reject(new Error('unreadable'));
				return;
			}
			resolve(value);
		}, 'image/png');
	});
	return {
		blob,
		url: URL.createObjectURL(blob),
		pixelWidth: canvas.width,
		pixelHeight: canvas.height,
		pageCount: pdf.numPages,
	};
};

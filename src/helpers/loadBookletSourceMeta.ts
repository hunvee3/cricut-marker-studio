import * as pdfjsLib from 'pdfjs-dist';

export type BookletSourceMeta = {
	pageCount: number;
	pageWidthPt: number;
	pageHeightPt: number;
};

/** Load page count and first-page size for a booklet source PDF (pdf.js). */
export const loadBookletSourceMeta = async (
	file: File
): Promise<BookletSourceMeta> => {
	const buffer = await file.arrayBuffer();
	const pdf = await pdfjsLib.getDocument({ data: buffer.slice(0) }).promise;
	if (pdf.numPages < 1) {
		throw new Error('PDF has no pages.');
	}
	const page = await pdf.getPage(1);
	const viewport = page.getViewport({ scale: 1 });
	return {
		pageCount: pdf.numPages,
		pageWidthPt: viewport.width,
		pageHeightPt: viewport.height,
	};
};

export default loadBookletSourceMeta;

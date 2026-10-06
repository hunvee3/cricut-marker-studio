import { PDFDocument } from 'pdf-lib';
import { detectVisibleContentBoundingBoxes } from './detectVisibleContentBoundingBoxes';

const loadPdf = async (
	file: File
): Promise<
	[
		PDFDocument,
		({
			minX: number;
			minY: number;
			maxX: number;
			maxY: number;
		} | null)[]
	]
> => {
	try {
		const buffer = await file.arrayBuffer();
		const bufferForPdfjs = buffer.slice(0);
		const bufferForPdfLib = buffer.slice(0);

		const contentBoxes = await detectVisibleContentBoundingBoxes(
			bufferForPdfjs
		);
		const pdfDoc = await PDFDocument.load(bufferForPdfLib);
		return [pdfDoc, contentBoxes];
	} catch (error) {
		console.error('Error loading pdf');
		console.error(error);
        return Promise.reject(error);
	}
};

export default loadPdf;

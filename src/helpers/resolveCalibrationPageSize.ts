import { PDFDocument } from 'pdf-lib';
import type { MainPDF } from '../store/atoms/mainPDFAtom';
import { MM_TO_PT } from './mmToPdfPoints';
import type { CalibrationPageSize } from './calibrationTypes';

const PT_TO_MM = 1 / MM_TO_PT;

export const resolveCalibrationPageSize = async (
	mainPdf: MainPDF | undefined
): Promise<CalibrationPageSize | null> => {
	if (!mainPdf?.file) return null;

	try {
		const buffer = await mainPdf.file.arrayBuffer();
		const doc = await PDFDocument.load(buffer.slice(0));
		const pages = doc.getPages();
		if (pages.length === 0) return null;

		const page = pages[0];
		const widthPt = page.getWidth();
		const heightPt = page.getHeight();
		if (!(widthPt > 0) || !(heightPt > 0)) return null;

		return {
			widthPt,
			heightPt,
			widthMm: widthPt * PT_TO_MM,
			heightMm: heightPt * PT_TO_MM,
		};
	} catch {
		return null;
	}
};

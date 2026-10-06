import type { MainPDF } from '../store/atoms/mainPDFAtom';
import type { MarkerPDF } from '../store/atoms/markerPDFAtom';
import loadPdf from './loadPdf';

const generateMarkers = async (mainPdf?: MainPDF, markerPdf?: MarkerPDF) => {
	if (mainPdf == null || markerPdf == null) {
		throw new Error('Please select both main PDF and marker PDF files.');
	}

	const [mainPdfDoc] = await loadPdf(mainPdf.file);
	const [markerPdfDoc] = await loadPdf(markerPdf.file);

	const [embeddedPage] = await mainPdfDoc.embedPdf(markerPdfDoc, [0]);

	// draw the embedded page over each page of the main PDF
	const pages = mainPdfDoc.getPages();
	pages.forEach((page) => {
		page.drawPage(embeddedPage, {
				x:0,
				y:0,
				width: embeddedPage.width,
				height: embeddedPage.height,
			});
	});

	const pdfBytes = await mainPdfDoc.save() as BlobPart;
	const blob = new Blob([pdfBytes], { type: 'application/pdf' });
	return URL.createObjectURL(blob);
};
export default generateMarkers;

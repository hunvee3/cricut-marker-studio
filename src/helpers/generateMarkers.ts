import {
	clipEvenOdd,
	endPath,
	popGraphicsState,
	pushGraphicsState,
	rectangle,
} from 'pdf-lib';
import type { MainPDF } from '../store/atoms/mainPDFAtom';
import type { MarkerPDF } from '../store/atoms/markerPDFAtom';
import type { AlignmentDelta } from '../store/atoms/offsetAtom';
import type { CutRectangle } from '../store/atoms/cutRegionsAtom';
import type { PrinterCompensationSettings } from '../store/atoms/printerTransformAtom';
import { defaultPrinterCompensation } from '../store/atoms/printerTransformAtom';
import loadPdf from './loadPdf';
import { prepareMarkerPageForOverlay } from './prepareMarkerPageForOverlay';
import { applyPrinterCompensation } from './applyPrinterCompensation';

export type GenerateProgress = (percent: number) => void;

export type GenerateOptions = {
	enableCut?: boolean;
	cutRegions?: CutRectangle[];
	printerCompensation?: PrinterCompensationSettings;
};

const generateMarkers = async (
	mainPdf?: MainPDF,
	markerPdf?: MarkerPDF,
	delta: AlignmentDelta = { x: 0, y: 0 },
	onProgress?: GenerateProgress,
	options: GenerateOptions = {}
) => {
	if (mainPdf == null || markerPdf == null) {
		throw new Error('Please select both main PDF and marker PDF files.');
	}

	const enableCut = options.enableCut === true;
	const cutRegions = options.cutRegions ?? [];
	const applyCuts = enableCut && cutRegions.length > 0;
	const printerCompensation =
		options.printerCompensation ?? defaultPrinterCompensation();

	onProgress?.(8);
	const [mainPdfDoc] = await loadPdf(mainPdf.file);
	onProgress?.(28);
	const [markerPdfDoc] = await loadPdf(markerPdf.file);
	onProgress?.(40);

	const mainPages = mainPdfDoc.getPages();
	const markerPages = markerPdfDoc.getPages();

	// Page pairing: main[i] ↔ marker[i] when both exist.
	// Extra main pages reuse the last marker page; extra marker pages are ignored.
	// Default placement pins the prepared marker’s top-left to the main page’s top-left.
	for (let i = 0; i < mainPages.length; i++) {
		const mainPage = mainPages[i];
		const markerIndex = Math.min(i, markerPages.length - 1);
		const markerPage = markerPages[markerIndex];

		const prepared = await prepareMarkerPageForOverlay(
			mainPdfDoc,
			markerPage,
			mainPage
		);

		const topLeftY = mainPage.getHeight() - prepared.height;
		const drawX = prepared.x + delta.x;
		const drawY = topLeftY + prepared.y + delta.y;

		if (applyCuts) {
			const pageWidth = mainPage.getWidth();
			const pageHeight = mainPage.getHeight();
			mainPage.pushOperators(
				pushGraphicsState(),
				rectangle(0, 0, pageWidth, pageHeight),
				...cutRegions.flatMap((r) => [rectangle(r.x, r.y, r.width, r.height)]),
				clipEvenOdd(),
				endPath()
			);
		}

		mainPage.drawPage(prepared.embeddedPage, {
			x: drawX,
			y: drawY,
			width: prepared.width,
			height: prepared.height,
		});

		if (applyCuts) {
			mainPage.pushOperators(popGraphicsState());
		}

		const span = mainPages.length || 1;
		onProgress?.(40 + Math.round(((i + 1) / span) * 40));
	}

	onProgress?.(85);
	const compensated = await applyPrinterCompensation(
		mainPdfDoc,
		printerCompensation
	);
	onProgress?.(92);
	const pdfBytes = (await compensated.save()) as BlobPart;
	onProgress?.(100);
	const blob = new Blob([pdfBytes], { type: 'application/pdf' });
	return URL.createObjectURL(blob);
};

export default generateMarkers;

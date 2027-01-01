import {
	clipEvenOdd,
	endPath,
	PDFDocument,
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
import { destinationMainPage } from './a4Destination';
import { drawPageRotatedCentered } from './drawRotatedPage';
import type { PageSize } from './pageSize';
import type { QuarterTurn } from './quarterTurn';
import { DEFAULT_TARGET_DPI, type TargetDpi } from './targetDpi';
import { rasterizePdfBytesAtDpi } from './rasterizePdfAtDpi';

export type GenerateProgress = (percent: number) => void;

export type GenerateOptions = {
	enableCut?: boolean;
	cutRegions?: CutRectangle[];
	printerCompensation?: PrinterCompensationSettings;
	mainRotation?: QuarterTurn;
	markerRotation?: QuarterTurn;
	pageSize?: PageSize;
	targetDpi?: TargetDpi;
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
	const mainRotation = options.mainRotation ?? 0;
	const markerRotation = options.markerRotation ?? 0;
	const pageSize: PageSize = options.pageSize ?? 'A4';
	const targetDpi: TargetDpi = options.targetDpi ?? DEFAULT_TARGET_DPI;

	onProgress?.(8);
	const [mainPdfDoc] = await loadPdf(mainPdf.file);
	onProgress?.(28);
	const [markerPdfDoc] = await loadPdf(markerPdf.file);
	onProgress?.(40);

	const mainPages = mainPdfDoc.getPages();
	const markerPages = markerPdfDoc.getPages();
	const outputDoc = await PDFDocument.create();

	// Page pairing: main[i] ↔ marker[i] when both exist.
	// Extra main pages reuse the last marker page; extra marker pages are ignored.
	// Default placement pins the prepared marker’s top-left to the destination
	// page’s top-left. Destination is original main size, or A4 after 90°/270°.
	for (let i = 0; i < mainPages.length; i++) {
		const mainPage = mainPages[i];
		const markerIndex = Math.min(i, markerPages.length - 1);
		const markerPage = markerPages[markerIndex];

		const dest = destinationMainPage(
			{ width: mainPage.getWidth(), height: mainPage.getHeight() },
			mainRotation,
			pageSize
		);
		const destPage = outputDoc.addPage([dest.widthPts, dest.heightPts]);
		const embeddedMain = await outputDoc.embedPage(mainPage);
		drawPageRotatedCentered(
			destPage,
			embeddedMain,
			mainRotation,
			dest.widthPts,
			dest.heightPts
		);

		const prepared = await prepareMarkerPageForOverlay(
			outputDoc,
			markerPage,
			{ width: dest.widthPts, height: dest.heightPts },
			markerRotation
		);

		const topLeftY = destPage.getHeight() - prepared.height;
		const drawX = prepared.x + delta.x;
		const drawY = topLeftY + prepared.y + delta.y;

		if (applyCuts) {
			const pageWidth = destPage.getWidth();
			const pageHeight = destPage.getHeight();
			destPage.pushOperators(
				pushGraphicsState(),
				rectangle(0, 0, pageWidth, pageHeight),
				...cutRegions.flatMap((r) => [rectangle(r.x, r.y, r.width, r.height)]),
				clipEvenOdd(),
				endPath()
			);
		}

		destPage.drawPage(prepared.embeddedPage, {
			x: drawX,
			y: drawY,
			width: prepared.width,
			height: prepared.height,
		});

		if (applyCuts) {
			destPage.pushOperators(popGraphicsState());
		}

		const span = mainPages.length || 1;
		onProgress?.(40 + Math.round(((i + 1) / span) * 40));
	}

	onProgress?.(85);
	const compensated = await applyPrinterCompensation(
		outputDoc,
		printerCompensation
	);
	onProgress?.(92);
	let pdfBytes: Uint8Array = await compensated.save();
	if (targetDpi !== DEFAULT_TARGET_DPI) {
		pdfBytes = await rasterizePdfBytesAtDpi(pdfBytes, targetDpi, { format: 'jpeg', quality: 0.92, onProgress: f => onProgress?.(92 + Math.floor(f * 7)) });
	}
	onProgress?.(100);
	const blob = new Blob([pdfBytes as BlobPart], { type: 'application/pdf' });
	return URL.createObjectURL(blob);
};

export default generateMarkers;

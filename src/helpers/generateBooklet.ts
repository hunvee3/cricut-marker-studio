import { PDFDocument, rgb, type PDFPage } from 'pdf-lib';
import type { BookletSourcePdf } from '../store/atoms/bookletSourcePdfAtom';
import {
	computeBookletLayout,
	type BookletLayoutResult,
	type BookletRect,
} from './computeBookletLayout';
import type { PageSize } from './pageSize';
import {
	buildBookletImposition,
	slotsForSheetSide,
	type BookletSheetSide,
} from './bookletImposition';
import { drawBookletPageWithBleed } from './drawBookletPageWithBleed';
import {
	CUTTING_CROSS_ARM_PT,
	CUTTING_CROSS_GAP_PT,
	CUTTING_CROSS_RGB,
	CUTTING_CROSS_STROKE_PT,
} from './bookletMarks';
import { DEFAULT_TARGET_DPI, type TargetDpi } from './targetDpi';
import { rasterizePdfBytesAtDpi } from './rasterizePdfAtDpi';

export type BookletGenerateProgress = (percent: number) => void;

const crossColor = rgb(
	CUTTING_CROSS_RGB.r,
	CUTTING_CROSS_RGB.g,
	CUTTING_CROSS_RGB.b
);

const drawCrosshair = (
	page: PDFPage,
	x: number,
	y: number,
	outwardX: number,
	outwardY: number
) => {
	const ox = outwardX >= 0 ? 1 : -1;
	const oy = outwardY >= 0 ? 1 : -1;
	page.drawLine({
		start: { x: x + ox * CUTTING_CROSS_GAP_PT, y },
		end: { x: x + ox * (CUTTING_CROSS_GAP_PT + CUTTING_CROSS_ARM_PT), y },
		thickness: CUTTING_CROSS_STROKE_PT,
		color: crossColor,
	});
	page.drawLine({
		start: { x, y: y + oy * CUTTING_CROSS_GAP_PT },
		end: { x, y: y + oy * (CUTTING_CROSS_GAP_PT + CUTTING_CROSS_ARM_PT) },
		thickness: CUTTING_CROSS_STROKE_PT,
		color: crossColor,
	});
};

const drawCuttingCrosses = (page: PDFPage, trim: BookletRect) => {
	const { x, y, w, h } = trim;
	drawCrosshair(page, x, y + h, -1, 1);
	drawCrosshair(page, x + w, y + h, 1, 1);
	drawCrosshair(page, x, y, -1, -1);
	drawCrosshair(page, x + w, y, 1, -1);
};

const drawSheetSide = async (
	outDoc: PDFDocument,
	sourceDoc: PDFDocument,
	layout: BookletLayoutResult,
	leftPageNumber: number | null,
	rightPageNumber: number | null
) => {
	const page = outDoc.addPage([layout.sheetWidthPt, layout.sheetHeightPt]);

	if (leftPageNumber != null) {
		const src = sourceDoc.getPage(leftPageNumber - 1);
		await drawBookletPageWithBleed(
			outDoc,
			page,
			src,
			layout.leftRect,
			layout.bleedPt,
			{ left: true, top: true, bottom: true }
		);
	}

	if (rightPageNumber != null) {
		const src = sourceDoc.getPage(rightPageNumber - 1);
		await drawBookletPageWithBleed(
			outDoc,
			page,
			src,
			layout.rightRect,
			layout.bleedPt,
			{ right: true, top: true, bottom: true }
		);
	}

	drawCuttingCrosses(page, layout.trimRect);
};

/**
 * Build an A4 landscape saddle-stitch booklet PDF (short-edge duplex order).
 * Does not apply Markers cuts or printer compensation.
 */
const generateBooklet = async (
	source: BookletSourcePdf,
	contentHeightMm: number,
	gapMm: number,
	onProgress?: BookletGenerateProgress,
	pageSize: PageSize = 'A4',
	targetDpi: TargetDpi = DEFAULT_TARGET_DPI
): Promise<string> => {
	onProgress?.(6);
	const bytes = await source.file.arrayBuffer();
	const sourceDoc = await PDFDocument.load(bytes.slice(0));
	onProgress?.(18);

	const layout = computeBookletLayout({
		contentHeightMm,
		gapMm,
		sourcePageWidthPt: source.pageWidthPt,
		sourcePageHeightPt: source.pageHeightPt,
		pageSize,
	});

	const { sheetCount, slots } = buildBookletImposition(source.pageCount);
	const outDoc = await PDFDocument.create();

	const sides: BookletSheetSide[] = ['front', 'back'];
	let done = 0;
	const total = sheetCount * 2;

	for (let i = 0; i < sheetCount; i++) {
		for (const side of sides) {
			const { left, right } = slotsForSheetSide(slots, i, side);
			await drawSheetSide(
				outDoc,
				sourceDoc,
				layout,
				left.sourcePageNumber,
				right.sourcePageNumber
			);
			done += 1;
			onProgress?.(18 + Math.round((done / total) * 75));
		}
	}

	onProgress?.(96);
	let pdfBytes: Uint8Array = await outDoc.save();
	if (targetDpi !== DEFAULT_TARGET_DPI) {
		pdfBytes = await rasterizePdfBytesAtDpi(pdfBytes, targetDpi, { format: 'jpeg', quality: 0.92, onProgress: f => onProgress?.(96 + Math.floor(f * 3)) });
	}
	onProgress?.(100);
	const blob = new Blob([pdfBytes as BlobPart], { type: 'application/pdf' });
	return URL.createObjectURL(blob);
};

export default generateBooklet;

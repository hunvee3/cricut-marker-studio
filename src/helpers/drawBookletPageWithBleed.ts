import { PDFDocument, type PDFPage } from 'pdf-lib';
import type { BookletRect } from './computeBookletLayout';
import { BLEED_EDGE_STRIP_PT } from './bookletMarks';

export type OuterBleedSides = {
	left?: boolean;
	right?: boolean;
	top?: boolean;
	bottom?: boolean;
};

/**
 * Draw a source page into `rect`, then extend outer edges by stretching a thin
 * edge strip outward (perpendicular to each border) into the bleed band.
 * Does not bleed on sides omitted from `sides` (e.g. gap-facing).
 */
export const drawBookletPageWithBleed = async (
	outDoc: PDFDocument,
	page: PDFPage,
	srcPage: PDFPage,
	rect: BookletRect,
	bleedPt: number,
	sides: OuterBleedSides
): Promise<void> => {
	const sw = srcPage.getWidth();
	const sh = srcPage.getHeight();
	const strip = Math.min(BLEED_EDGE_STRIP_PT, sw / 8, sh / 8);

	const full = await outDoc.embedPage(srcPage);
	page.drawPage(full, {
		x: rect.x,
		y: rect.y,
		width: rect.w,
		height: rect.h,
	});

	if (bleedPt <= 0) return;

	if (sides.left) {
		const edge = await outDoc.embedPage(srcPage, {
			left: 0,
			right: strip,
			bottom: 0,
			top: sh,
		});
		page.drawPage(edge, {
			x: rect.x - bleedPt,
			y: rect.y,
			width: bleedPt,
			height: rect.h,
		});
	}

	if (sides.right) {
		const edge = await outDoc.embedPage(srcPage, {
			left: Math.max(0, sw - strip),
			right: sw,
			bottom: 0,
			top: sh,
		});
		page.drawPage(edge, {
			x: rect.x + rect.w,
			y: rect.y,
			width: bleedPt,
			height: rect.h,
		});
	}

	if (sides.top) {
		const edge = await outDoc.embedPage(srcPage, {
			left: 0,
			right: sw,
			bottom: Math.max(0, sh - strip),
			top: sh,
		});
		page.drawPage(edge, {
			x: rect.x,
			y: rect.y + rect.h,
			width: rect.w,
			height: bleedPt,
		});
	}

	if (sides.bottom) {
		const edge = await outDoc.embedPage(srcPage, {
			left: 0,
			right: sw,
			bottom: 0,
			top: strip,
		});
		page.drawPage(edge, {
			x: rect.x,
			y: rect.y - bleedPt,
			width: rect.w,
			height: bleedPt,
		});
	}

	// Corner pixels stretched into bleed×bleed squares (both axes)
	if (sides.left && sides.top) {
		const corner = await outDoc.embedPage(srcPage, {
			left: 0,
			right: strip,
			bottom: Math.max(0, sh - strip),
			top: sh,
		});
		page.drawPage(corner, {
			x: rect.x - bleedPt,
			y: rect.y + rect.h,
			width: bleedPt,
			height: bleedPt,
		});
	}
	if (sides.left && sides.bottom) {
		const corner = await outDoc.embedPage(srcPage, {
			left: 0,
			right: strip,
			bottom: 0,
			top: strip,
		});
		page.drawPage(corner, {
			x: rect.x - bleedPt,
			y: rect.y - bleedPt,
			width: bleedPt,
			height: bleedPt,
		});
	}
	if (sides.right && sides.top) {
		const corner = await outDoc.embedPage(srcPage, {
			left: Math.max(0, sw - strip),
			right: sw,
			bottom: Math.max(0, sh - strip),
			top: sh,
		});
		page.drawPage(corner, {
			x: rect.x + rect.w,
			y: rect.y + rect.h,
			width: bleedPt,
			height: bleedPt,
		});
	}
	if (sides.right && sides.bottom) {
		const corner = await outDoc.embedPage(srcPage, {
			left: Math.max(0, sw - strip),
			right: sw,
			bottom: 0,
			top: strip,
		});
		page.drawPage(corner, {
			x: rect.x + rect.w,
			y: rect.y - bleedPt,
			width: bleedPt,
			height: bleedPt,
		});
	}
};

import {
	PDFDocument,
	StandardFonts,
	rgb,
	type PDFFont,
	type PDFPage,
} from 'pdf-lib';
import type { CardBleedMode } from '../cards/types';
import type {
	BoardArtworkAsset,
	BoardPageCell,
	BoardPageSpec,
	BoardRect,
	BoardSettings,
	BoardSize,
} from '../board/types';
import { computeBoardGeometry } from './boardGeometry';
import { CUT_MARK_STROKE_MM } from './cardCutMarks';
import {
	fitImageRect,
	normalizeCardBleedMode,
	normalizeCardImageFit,
} from './composeCardsSheets';
import { mmToPdfPoints } from './mmToPdfPoints';
import {
	DEFAULT_PAGE_SIZE,
	getLandscapePagePt,
	getPortraitPagePt,
	type PageSize,
} from './pageSize';
import { DEFAULT_TARGET_DPI, type TargetDpi } from './targetDpi';

export type BoardGenerateProgress = (percent: number) => void;

export type BoardSliceEdge = 'exterior' | 'interior' | 'none';

export type BoardCellSlicePlan = {
	dstRectMm: BoardRect;
	sampleRectMm: BoardRect;
	pixelWidth: number;
	pixelHeight: number;
	bleedMode: CardBleedMode;
	unfolded: BoardSize;
	artworkRectMm: BoardRect;
	edges: {
		top: BoardSliceEdge;
		right: BoardSliceEdge;
		bottom: BoardSliceEdge;
		left: BoardSliceEdge;
	};
};

export type BoardCellSliceRenderer = (
	plan: BoardCellSlicePlan,
	artwork: BoardArtworkAsset
) => Uint8Array | Promise<Uint8Array>;

export type GenerateBoardPdfOptions = {
	artwork: BoardArtworkAsset;
	settings: BoardSettings;
	pageSize?: PageSize;
	targetDpi?: TargetDpi;
	onProgress?: BoardGenerateProgress;
	renderCellSlice?: BoardCellSliceRenderer;
};

const MAX_SLICE_PX = 16384;
const EDGE_EPS_MM = 1e-6;
const CUT_MARK_TICK_MM = 4;
const FOLD_TICK_MM = 4;
const FOLD_EDGE_TICK_MM = 2.5;
const LABEL_SIZE_PT = 7;
const LABEL_MIN_BASELINE_PT = 4;
const MARK_COLOR = rgb(0.2, 0.2, 0.2);
const LABEL_COLOR = rgb(0.4, 0.4, 0.4);

const nn = (value: number): number =>
	Number.isFinite(value) && value >= 0 ? value : 0;

const clamp = (value: number, min: number, max: number): number =>
	Math.min(max, Math.max(min, value));

const pagePtFor = (
	pageSize: PageSize,
	orientation: BoardSettings['orientation']
): { width: number; height: number } =>
	orientation === 'landscape'
		? getLandscapePagePt(pageSize)
		: getPortraitPagePt(pageSize);

const mmYFromTop = (pageHeightPt: number, yMm: number): number =>
	pageHeightPt - mmToPdfPoints(yMm);

const sliceEdge = (
	bleedMm: number,
	onOuterBoundary: boolean
): BoardSliceEdge => {
	if (!(bleedMm > 0)) return 'none';
	return onOuterBoundary ? 'exterior' : 'interior';
};

const clampSlicePixels = (
	widthPx: number,
	heightPx: number
): { pixelWidth: number; pixelHeight: number } => {
	let pixelWidth = Math.max(1, widthPx);
	let pixelHeight = Math.max(1, heightPx);
	const maxSide = Math.max(pixelWidth, pixelHeight);
	if (maxSide > MAX_SLICE_PX) {
		const scale = MAX_SLICE_PX / maxSide;
		pixelWidth = Math.max(1, Math.round(pixelWidth * scale));
		pixelHeight = Math.max(1, Math.round(pixelHeight * scale));
		if (pixelWidth > MAX_SLICE_PX) pixelWidth = MAX_SLICE_PX;
		if (pixelHeight > MAX_SLICE_PX) pixelHeight = MAX_SLICE_PX;
	}
	return { pixelWidth, pixelHeight };
};

const artworkRectForPlan = (
	bleedMode: CardBleedMode,
	unfolded: BoardSize,
	settings: BoardSettings,
	imageWidthPx: number,
	imageHeightPx: number
): BoardRect => {
	const imageFit = normalizeCardImageFit(settings.imageFit);
	if (bleedMode === 'expand') {
		return fitImageRect(
			imageWidthPx,
			imageHeightPx,
			{
				xMm: 0,
				yMm: 0,
				widthMm: unfolded.widthMm,
				heightMm: unfolded.heightMm,
			},
			imageFit
		);
	}
	const bleedMm = nn(settings.bleedMm);
	return fitImageRect(
		imageWidthPx,
		imageHeightPx,
		{
			xMm: -bleedMm,
			yMm: -bleedMm,
			widthMm: unfolded.widthMm + 2 * bleedMm,
			heightMm: unfolded.heightMm + 2 * bleedMm,
		},
		imageFit
	);
};

export function computeBoardCellSlicePlan(
	cell: BoardPageCell,
	unfolded: BoardSize,
	settings: BoardSettings,
	options?: {
		targetDpi?: TargetDpi;
		imageWidthPx?: number;
		imageHeightPx?: number;
	}
): BoardCellSlicePlan {
	const targetDpi = options?.targetDpi ?? DEFAULT_TARGET_DPI;
	const imageWidthPx = options?.imageWidthPx ?? 0;
	const imageHeightPx = options?.imageHeightPx ?? 0;
	const bleedMode = normalizeCardBleedMode(settings.bleedMode);

	const dstRectMm: BoardRect = {
		xMm: cell.pageRect.xMm - cell.bleedMm.left,
		yMm: cell.pageRect.yMm - cell.bleedMm.top,
		widthMm:
			cell.pageRect.widthMm + cell.bleedMm.left + cell.bleedMm.right,
		heightMm:
			cell.pageRect.heightMm + cell.bleedMm.top + cell.bleedMm.bottom,
	};

	const sampleRectMm: BoardRect = {
		xMm: cell.sourceRect.xMm - cell.bleedMm.left,
		yMm: cell.sourceRect.yMm - cell.bleedMm.top,
		widthMm: dstRectMm.widthMm,
		heightMm: dstRectMm.heightMm,
	};

	const rawWidth = Math.max(
		1,
		Math.round((dstRectMm.widthMm / 25.4) * targetDpi)
	);
	const rawHeight = Math.max(
		1,
		Math.round((dstRectMm.heightMm / 25.4) * targetDpi)
	);
	const { pixelWidth, pixelHeight } = clampSlicePixels(rawWidth, rawHeight);

	const sourceRight = cell.sourceRect.xMm + cell.sourceRect.widthMm;
	const sourceBottom = cell.sourceRect.yMm + cell.sourceRect.heightMm;

	return {
		dstRectMm,
		sampleRectMm,
		pixelWidth,
		pixelHeight,
		bleedMode,
		unfolded: { widthMm: unfolded.widthMm, heightMm: unfolded.heightMm },
		artworkRectMm: artworkRectForPlan(
			bleedMode,
			unfolded,
			settings,
			imageWidthPx,
			imageHeightPx
		),
		edges: {
			top: sliceEdge(
				cell.bleedMm.top,
				Math.abs(cell.sourceRect.yMm) <= EDGE_EPS_MM
			),
			right: sliceEdge(
				cell.bleedMm.right,
				Math.abs(sourceRight - unfolded.widthMm) <= EDGE_EPS_MM
			),
			bottom: sliceEdge(
				cell.bleedMm.bottom,
				Math.abs(sourceBottom - unfolded.heightMm) <= EDGE_EPS_MM
			),
			left: sliceEdge(
				cell.bleedMm.left,
				Math.abs(cell.sourceRect.xMm) <= EDGE_EPS_MM
			),
		},
	};
}

const createSliceCanvas = (
	width: number,
	height: number
): HTMLCanvasElement => {
	if (typeof document === 'undefined' || !document.createElement) {
		throw new Error('Board PDF export needs a document canvas.');
	}
	const canvas = document.createElement('canvas');
	canvas.width = Math.max(1, width);
	canvas.height = Math.max(1, height);
	return canvas;
};

const releaseCanvas = (canvas: HTMLCanvasElement | undefined) => {
	if (!canvas) return;
	canvas.width = 0;
	canvas.height = 0;
};

const canvasToPngBytes = async (canvas: HTMLCanvasElement): Promise<Uint8Array> => {
	if (typeof canvas.toBlob !== 'function') {
		throw new Error('Could not encode a board slice as PNG.');
	}
	const blob = await new Promise<Blob>((resolve, reject) => {
		canvas.toBlob((next) => {
			if (next) resolve(next);
			else reject(new Error('Could not encode a board slice as PNG.'));
		}, 'image/png');
	});
	return new Uint8Array(await blob.arrayBuffer());
};

const intersectRect = (a: BoardRect, b: BoardRect): BoardRect | null => {
	const xMm = Math.max(a.xMm, b.xMm);
	const yMm = Math.max(a.yMm, b.yMm);
	const right = Math.min(a.xMm + a.widthMm, b.xMm + b.widthMm);
	const bottom = Math.min(a.yMm + a.heightMm, b.yMm + b.heightMm);
	const widthMm = right - xMm;
	const heightMm = bottom - yMm;
	if (!(widthMm > EDGE_EPS_MM) || !(heightMm > EDGE_EPS_MM)) return null;
	return { xMm, yMm, widthMm, heightMm };
};

const boardRectMm = (unfolded: BoardSize): BoardRect => ({
	xMm: 0,
	yMm: 0,
	widthMm: unfolded.widthMm,
	heightMm: unfolded.heightMm,
});

const drawArtworkInSample = (
	ctx: CanvasRenderingContext2D,
	bitmap: ImageBitmap,
	plan: BoardCellSlicePlan,
	clip: BoardRect
) => {
	const sample = plan.sampleRectMm;
	if (!(sample.widthMm > 0) || !(sample.heightMm > 0)) return;
	const sx = plan.pixelWidth / sample.widthMm;
	const sy = plan.pixelHeight / sample.heightMm;
	const art = plan.artworkRectMm;
	ctx.save();
	ctx.beginPath();
	ctx.rect(
		(clip.xMm - sample.xMm) * sx,
		(clip.yMm - sample.yMm) * sy,
		clip.widthMm * sx,
		clip.heightMm * sy
	);
	ctx.clip();
	ctx.drawImage(
		bitmap,
		(art.xMm - sample.xMm) * sx,
		(art.yMm - sample.yMm) * sy,
		art.widthMm * sx,
		art.heightMm * sy
	);
	ctx.restore();
};

const drawClippedStrip = (
	ctx: CanvasRenderingContext2D,
	source: CanvasImageSource,
	sx: number,
	sy: number,
	sw: number,
	sh: number,
	dx: number,
	dy: number,
	dw: number,
	dh: number
) => {
	if (!(dw > 0) || !(dh > 0) || !(sw > 0) || !(sh > 0)) return;
	ctx.save();
	ctx.beginPath();
	ctx.rect(dx, dy, dw, dh);
	ctx.clip();
	ctx.drawImage(source, sx, sy, sw, sh, dx, dy, dw, dh);
	ctx.restore();
};

const renderExpandSlice = (
	ctx: CanvasRenderingContext2D,
	bitmap: ImageBitmap,
	plan: BoardCellSlicePlan
) => {
	const sample = plan.sampleRectMm;
	const board = boardRectMm(plan.unfolded);
	const inBounds = intersectRect(sample, board);
	if (!inBounds) return;

	const sx = plan.pixelWidth / sample.widthMm;
	const sy = plan.pixelHeight / sample.heightMm;
	const temp = createSliceCanvas(
		Math.max(1, Math.round(inBounds.widthMm * sx)),
		Math.max(1, Math.round(inBounds.heightMm * sy))
	);
	try {
		const tempCtx = temp.getContext('2d');
		if (!tempCtx) {
			throw new Error('Could not get a canvas context for board PDF export.');
		}
		tempCtx.imageSmoothingEnabled = true;
		tempCtx.imageSmoothingQuality = 'high';

		const art = plan.artworkRectMm;
		tempCtx.drawImage(
			bitmap,
			((art.xMm - inBounds.xMm) / inBounds.widthMm) * temp.width,
			((art.yMm - inBounds.yMm) / inBounds.heightMm) * temp.height,
			(art.widthMm / inBounds.widthMm) * temp.width,
			(art.heightMm / inBounds.heightMm) * temp.height
		);

		const destX = (inBounds.xMm - sample.xMm) * sx;
		const destY = (inBounds.yMm - sample.yMm) * sy;
		const destW = inBounds.widthMm * sx;
		const destH = inBounds.heightMm * sy;
		ctx.drawImage(temp, destX, destY, destW, destH);

		const leftBleed = sample.xMm < -EDGE_EPS_MM;
		const topBleed = sample.yMm < -EDGE_EPS_MM;
		const rightBleed =
			sample.xMm + sample.widthMm > plan.unfolded.widthMm + EDGE_EPS_MM;
		const bottomBleed =
			sample.yMm + sample.heightMm > plan.unfolded.heightMm + EDGE_EPS_MM;

		const leftW = leftBleed ? destX : 0;
		const topH = topBleed ? destY : 0;
		const rightW = rightBleed ? plan.pixelWidth - (destX + destW) : 0;
		const bottomH = bottomBleed ? plan.pixelHeight - (destY + destH) : 0;
		const lastX = temp.width - 1;
		const lastY = temp.height - 1;

		if (leftBleed) {
			drawClippedStrip(ctx, temp, 0, 0, 1, temp.height, 0, destY, leftW, destH);
		}
		if (rightBleed) {
			drawClippedStrip(
				ctx,
				temp,
				lastX,
				0,
				1,
				temp.height,
				destX + destW,
				destY,
				rightW,
				destH
			);
		}
		if (topBleed) {
			drawClippedStrip(ctx, temp, 0, 0, temp.width, 1, destX, 0, destW, topH);
		}
		if (bottomBleed) {
			drawClippedStrip(
				ctx,
				temp,
				0,
				lastY,
				temp.width,
				1,
				destX,
				destY + destH,
				destW,
				bottomH
			);
		}
		if (leftBleed && topBleed) {
			drawClippedStrip(ctx, temp, 0, 0, 1, 1, 0, 0, leftW, topH);
		}
		if (rightBleed && topBleed) {
			drawClippedStrip(
				ctx,
				temp,
				lastX,
				0,
				1,
				1,
				destX + destW,
				0,
				rightW,
				topH
			);
		}
		if (leftBleed && bottomBleed) {
			drawClippedStrip(
				ctx,
				temp,
				0,
				lastY,
				1,
				1,
				0,
				destY + destH,
				leftW,
				bottomH
			);
		}
		if (rightBleed && bottomBleed) {
			drawClippedStrip(
				ctx,
				temp,
				lastX,
				lastY,
				1,
				1,
				destX + destW,
				destY + destH,
				rightW,
				bottomH
			);
		}
	} finally {
		releaseCanvas(temp);
	}
};

const renderBrowserCellSlice = async (
	plan: BoardCellSlicePlan,
	bitmap: ImageBitmap
): Promise<Uint8Array> => {
	const canvas = createSliceCanvas(plan.pixelWidth, plan.pixelHeight);
	try {
		const ctx = canvas.getContext('2d');
		if (!ctx) {
			throw new Error('Could not get a canvas context for board PDF export.');
		}
		ctx.imageSmoothingEnabled = true;
		ctx.imageSmoothingQuality = 'high';

		if (plan.bleedMode === 'expand') {
			renderExpandSlice(ctx, bitmap, plan);
		} else {
			drawArtworkInSample(ctx, bitmap, plan, plan.sampleRectMm);
		}

		return await canvasToPngBytes(canvas);
	} finally {
		releaseCanvas(canvas);
	}
};

const drawMmLine = (
	page: PDFPage,
	pageHeightPt: number,
	x1Mm: number,
	y1Mm: number,
	x2Mm: number,
	y2Mm: number,
	thicknessPt: number
) => {
	page.drawLine({
		start: { x: mmToPdfPoints(x1Mm), y: mmYFromTop(pageHeightPt, y1Mm) },
		end: { x: mmToPdfPoints(x2Mm), y: mmYFromTop(pageHeightPt, y2Mm) },
		thickness: thicknessPt,
		color: MARK_COLOR,
	});
};

const drawCornerCutMarks = (
	page: PDFPage,
	spec: BoardPageSpec,
	pageHeightPt: number
) => {
	const half = CUT_MARK_STROKE_MM / 2;
	const thickness = mmToPdfPoints(CUT_MARK_STROKE_MM);
	const pageW = spec.pageWidthMm;
	const pageH = spec.pageHeightMm;
	const trim = spec.trimRect;
	const bleed = spec.bleedRect;
	const minX = half;
	const maxX = pageW - half;
	const minY = half;
	const maxY = pageH - half;

	const corners: Array<{ xMm: number; yMm: number; dirX: -1 | 1; dirY: -1 | 1 }> =
		[
			{ xMm: trim.xMm, yMm: trim.yMm, dirX: -1, dirY: -1 },
			{ xMm: trim.xMm + trim.widthMm, yMm: trim.yMm, dirX: 1, dirY: -1 },
			{ xMm: trim.xMm, yMm: trim.yMm + trim.heightMm, dirX: -1, dirY: 1 },
			{
				xMm: trim.xMm + trim.widthMm,
				yMm: trim.yMm + trim.heightMm,
				dirX: 1,
				dirY: 1,
			},
		];

	for (const corner of corners) {
		const yMm = clamp(corner.yMm, minY, maxY);
		const xMm = clamp(corner.xMm, minX, maxX);
		const hStart =
			corner.dirX < 0
				? clamp(bleed.xMm, minX, maxX)
				: clamp(bleed.xMm + bleed.widthMm, minX, maxX);
		const hLimit =
			corner.dirX < 0
				? minX
				: maxX;
		const hEnd = clamp(
			hStart + corner.dirX * CUT_MARK_TICK_MM,
			corner.dirX < 0 ? hLimit : hStart,
			corner.dirX < 0 ? hStart : hLimit
		);
		if (Math.abs(hEnd - hStart) > EDGE_EPS_MM) {
			drawMmLine(page, pageHeightPt, hStart, yMm, hEnd, yMm, thickness);
		}

		const vStart =
			corner.dirY < 0
				? clamp(bleed.yMm, minY, maxY)
				: clamp(bleed.yMm + bleed.heightMm, minY, maxY);
		const vLimit = corner.dirY < 0 ? minY : maxY;
		const vEnd = clamp(
			vStart + corner.dirY * CUT_MARK_TICK_MM,
			corner.dirY < 0 ? vLimit : vStart,
			corner.dirY < 0 ? vStart : vLimit
		);
		if (Math.abs(vEnd - vStart) > EDGE_EPS_MM) {
			drawMmLine(page, pageHeightPt, xMm, vStart, xMm, vEnd, thickness);
		}
	}
};

const drawFoldTicks = (
	page: PDFPage,
	spec: BoardPageSpec,
	pageHeightPt: number,
	gutterMm: number
) => {
	const seam = spec.seam;
	if (!seam) return;
	const half = CUT_MARK_STROKE_MM / 2;
	const thickness = mmToPdfPoints(CUT_MARK_STROKE_MM);
	const pageW = spec.pageWidthMm;
	const pageH = spec.pageHeightMm;
	const bleed = spec.bleedRect;
	const minX = half;
	const maxX = pageW - half;
	const minY = half;
	const maxY = pageH - half;
	const gutter = seam.gutterRect;

	if (seam.axis === 'horizontal') {
		const ys = [gutter.yMm + gutter.heightMm / 2];
		if (gutterMm > 0) {
			ys.push(gutter.yMm, gutter.yMm + gutter.heightMm);
		}
		const leftStart = clamp(bleed.xMm, minX, maxX);
		const rightStart = clamp(bleed.xMm + bleed.widthMm, minX, maxX);
		for (let i = 0; i < ys.length; i += 1) {
			const yMm = clamp(ys[i], minY, maxY);
			const tick = i === 0 ? FOLD_TICK_MM : FOLD_EDGE_TICK_MM;
			const leftEnd = clamp(leftStart - tick, minX, leftStart);
			const rightEnd = clamp(rightStart + tick, rightStart, maxX);
			if (leftStart - leftEnd > EDGE_EPS_MM) {
				drawMmLine(page, pageHeightPt, leftStart, yMm, leftEnd, yMm, thickness);
			}
			if (rightEnd - rightStart > EDGE_EPS_MM) {
				drawMmLine(
					page,
					pageHeightPt,
					rightStart,
					yMm,
					rightEnd,
					yMm,
					thickness
				);
			}
		}
		return;
	}

	const xs = [gutter.xMm + gutter.widthMm / 2];
	if (gutterMm > 0) {
		xs.push(gutter.xMm, gutter.xMm + gutter.widthMm);
	}
	const topStart = clamp(bleed.yMm, minY, maxY);
	const bottomStart = clamp(bleed.yMm + bleed.heightMm, minY, maxY);
	for (let i = 0; i < xs.length; i += 1) {
		const xMm = clamp(xs[i], minX, maxX);
		const tick = i === 0 ? FOLD_TICK_MM : FOLD_EDGE_TICK_MM;
		const topEnd = clamp(topStart - tick, minY, topStart);
		const bottomEnd = clamp(bottomStart + tick, bottomStart, maxY);
		if (topStart - topEnd > EDGE_EPS_MM) {
			drawMmLine(page, pageHeightPt, xMm, topStart, xMm, topEnd, thickness);
		}
		if (bottomEnd - bottomStart > EDGE_EPS_MM) {
			drawMmLine(
				page,
				pageHeightPt,
				xMm,
				bottomStart,
				xMm,
				bottomEnd,
				thickness
			);
		}
	}
};

const drawPageLabel = (
	page: PDFPage,
	font: PDFFont,
	spec: BoardPageSpec,
	pageWidthPt: number,
	pageHeightPt: number
) => {
	const textWidth = font.widthOfTextAtSize(spec.label, LABEL_SIZE_PT);
	const x = (pageWidthPt - textWidth) / 2;
	const bleedBottomPt =
		pageHeightPt -
		mmToPdfPoints(spec.bleedRect.yMm + spec.bleedRect.heightMm);
	let y = LABEL_MIN_BASELINE_PT;
	if (bleedBottomPt - LABEL_SIZE_PT >= LABEL_MIN_BASELINE_PT) {
		const centered = (bleedBottomPt - LABEL_SIZE_PT) / 2;
		y = Math.max(LABEL_MIN_BASELINE_PT, centered);
		if (y + LABEL_SIZE_PT > bleedBottomPt + 0.01) {
			y = LABEL_MIN_BASELINE_PT;
		}
	}
	page.drawText(spec.label, {
		x,
		y,
		size: LABEL_SIZE_PT,
		font,
		color: LABEL_COLOR,
	});
};

export async function generateBoardPdf(
	options: GenerateBoardPdfOptions
): Promise<Uint8Array> {
	const { artwork, settings, onProgress, renderCellSlice } = options;
	const pageSize = options.pageSize ?? DEFAULT_PAGE_SIZE;
	const targetDpi = options.targetDpi ?? DEFAULT_TARGET_DPI;

	onProgress?.(0);

	const geometry = computeBoardGeometry(settings, pageSize, artwork);
	const doc = await PDFDocument.create();
	const font = await doc.embedFont(StandardFonts.Helvetica);

	let bitmap: ImageBitmap | undefined;

	try {
		if (!renderCellSlice) {
			if (typeof createImageBitmap !== 'function') {
				throw new Error('Board PDF export needs createImageBitmap.');
			}
			bitmap = await createImageBitmap(artwork.file);
		}

		const imageWidthPx = bitmap
			? bitmap.width
			: (artwork.widthPx ?? 0);
		const imageHeightPx = bitmap
			? bitmap.height
			: (artwork.heightPx ?? 0);

		const pageCount = geometry.pages.length;
		for (let pageIndex = 0; pageIndex < pageCount; pageIndex += 1) {
			const spec = geometry.pages[pageIndex];
			const pagePt = pagePtFor(pageSize, spec.orientation);
			const page = doc.addPage([pagePt.width, pagePt.height]);

			for (const cell of spec.cells) {
				const plan = computeBoardCellSlicePlan(
					cell,
					geometry.unfolded,
					settings,
					{
						targetDpi,
						imageWidthPx,
						imageHeightPx,
					}
				);
				const pngBytes = renderCellSlice
					? await renderCellSlice(plan, artwork)
					: await renderBrowserCellSlice(plan, bitmap as ImageBitmap);
				const image = await doc.embedPng(pngBytes);
				page.drawImage(image, {
					x: mmToPdfPoints(plan.dstRectMm.xMm),
					y:
						pagePt.height -
						mmToPdfPoints(
							plan.dstRectMm.yMm + plan.dstRectMm.heightMm
						),
					width: mmToPdfPoints(plan.dstRectMm.widthMm),
					height: mmToPdfPoints(plan.dstRectMm.heightMm),
				});
			}

			drawCornerCutMarks(page, spec, pagePt.height);
			drawFoldTicks(page, spec, pagePt.height, nn(settings.gutterMm));
			drawPageLabel(page, font, spec, pagePt.width, pagePt.height);

			onProgress?.(
				Math.round(((pageIndex + 1) / Math.max(1, pageCount)) * 99)
			);
		}

		const pdfBytes = await doc.save();
		onProgress?.(100);
		return pdfBytes;
	} finally {
		bitmap?.close();
	}
}

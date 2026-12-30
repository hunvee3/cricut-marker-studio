import {
	clip,
	endPath,
	PDFDocument,
	popGraphicsState,
	pushGraphicsState,
	rectangle,
	rgb,
	rotateDegrees,
	scale,
	translate,
	type PDFImage,
	type PDFPage,
} from 'pdf-lib';
import type {
	CardDeckItem,
	CardImageAsset,
	CardSlotRect,
	CardsLayoutSettings,
} from '../cards/types';
import {
	CUT_MARK_RGB,
	CUT_MARK_STROKE_MM,
} from './cardCutMarks';
import {
	bleedBox,
	composeCardsSheets,
	coverFitRect,
	hexToRgb01,
	type CardsComposedPage,
	type CardsSheetPlacement,
} from './composeCardsSheets';
import { mmToPdfPoints } from './mmToPdfPoints';

export type CardsGenerateProgress = (percent: number) => void;

const FRAME_STROKE_MM = 0.2;
const FRAME_RGB = { r: 0.2, g: 0.2, b: 0.2 };

const isPng = (bytes: Uint8Array): boolean =>
	bytes.length >= 8 &&
	bytes[0] === 0x89 &&
	bytes[1] === 0x50 &&
	bytes[2] === 0x4e &&
	bytes[3] === 0x47;

const isJpeg = (bytes: Uint8Array): boolean =>
	bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;

const canvasToPngBytes = async (file: Blob): Promise<Uint8Array> => {
	const bitmap = await createImageBitmap(file);
	try {
		const canvas = document.createElement('canvas');
		canvas.width = Math.max(1, bitmap.width);
		canvas.height = Math.max(1, bitmap.height);
		const ctx = canvas.getContext('2d');
		if (!ctx) {
			throw new Error('Could not decode a card image for the PDF.');
		}
		ctx.drawImage(bitmap, 0, 0);
		const blob = await new Promise<Blob>((resolve, reject) => {
			canvas.toBlob((next) => {
				if (next) resolve(next);
				else reject(new Error('Could not encode a card image as PNG.'));
			}, 'image/png');
		});
		return new Uint8Array(await blob.arrayBuffer());
	} finally {
		bitmap.close();
	}
};

const embedCardImage = async (
	doc: PDFDocument,
	asset: CardImageAsset
): Promise<PDFImage> => {
	const bytes = new Uint8Array(await asset.file.arrayBuffer());
	const mime = asset.file.type.toLowerCase();
	if (mime === 'image/png' || isPng(bytes)) {
		return doc.embedPng(bytes);
	}
	if (
		mime === 'image/jpeg' ||
		mime === 'image/jpg' ||
		isJpeg(bytes)
	) {
		return doc.embedJpg(bytes);
	}
	const pngBytes = await canvasToPngBytes(asset.file);
	return doc.embedPng(pngBytes);
};

const mmX = (mm: number): number => mmToPdfPoints(mm);

const mmYFromTop = (pageHeightMm: number, yMm: number, heightMm = 0): number =>
	mmToPdfPoints(pageHeightMm - yMm - heightMm);

const clipRect = (
	page: PDFPage,
	box: CardSlotRect,
	pageHeightMm: number
) => {
	page.pushOperators(
		rectangle(
			mmX(box.xMm),
			mmYFromTop(pageHeightMm, box.yMm, box.heightMm),
			mmX(box.widthMm),
			mmToPdfPoints(box.heightMm)
		),
		clip(),
		endPath()
	);
};

const drawPlacement = (
	page: PDFPage,
	placement: CardsSheetPlacement,
	image: PDFImage | undefined,
	pageWidthMm: number,
	pageHeightMm: number
) => {
	if (!image) return;

	const clipBox = bleedBox(
		placement.draw,
		placement.bleedMm,
		pageWidthMm,
		pageHeightMm
	);
	if (clipBox.widthMm <= 0 || clipBox.heightMm <= 0) return;

	const fitted = coverFitRect(image.width, image.height, clipBox);
	const cx = mmX(clipBox.xMm + clipBox.widthMm / 2);
	const cy = mmYFromTop(
		pageHeightMm,
		clipBox.yMm + clipBox.heightMm / 2
	);
	const rotationDeg = placement.draw.rotationDeg;
	const needsTransform =
		placement.mirrorX || Math.abs(rotationDeg) > 1e-6;

	page.pushOperators(pushGraphicsState());
	if (needsTransform) {
		page.pushOperators(translate(cx, cy));
		if (placement.mirrorX) page.pushOperators(scale(-1, 1));
		// Layout rotation is clockwise in Y-down space; PDF rotate is CCW in Y-up.
		if (Math.abs(rotationDeg) > 1e-6) {
			page.pushOperators(rotateDegrees(-rotationDeg));
		}
		page.pushOperators(translate(-cx, -cy));
	}
	clipRect(page, clipBox, pageHeightMm);
	page.drawImage(image, {
		x: mmX(fitted.xMm),
		y: mmYFromTop(pageHeightMm, fitted.yMm, fitted.heightMm),
		width: mmX(fitted.widthMm),
		height: mmToPdfPoints(fitted.heightMm),
	});
	page.pushOperators(popGraphicsState());
};

const drawFrames = (
	page: PDFPage,
	composed: CardsComposedPage
) => {
	if (!composed.outerFrame) return;
	const color = rgb(FRAME_RGB.r, FRAME_RGB.g, FRAME_RGB.b);
	const thickness = mmToPdfPoints(FRAME_STROKE_MM);
	for (const placement of composed.placements) {
		const trim = placement.trim;
		if (trim.widthMm <= 0 || trim.heightMm <= 0) continue;
		page.drawRectangle({
			x: mmX(trim.xMm),
			y: mmYFromTop(composed.pageHeightMm, trim.yMm, trim.heightMm),
			width: mmX(trim.widthMm),
			height: mmToPdfPoints(trim.heightMm),
			borderColor: color,
			borderWidth: thickness,
		});
	}
};

const drawCutMarks = (page: PDFPage, composed: CardsComposedPage) => {
	const color = rgb(CUT_MARK_RGB.r, CUT_MARK_RGB.g, CUT_MARK_RGB.b);
	const thickness = mmToPdfPoints(CUT_MARK_STROKE_MM);
	for (const mark of composed.cutMarks) {
		page.drawLine({
			start: {
				x: mmX(mark.x1Mm),
				y: mmYFromTop(composed.pageHeightMm, mark.y1Mm),
			},
			end: {
				x: mmX(mark.x2Mm),
				y: mmYFromTop(composed.pageHeightMm, mark.y2Mm),
			},
			thickness,
			color,
		});
	}
};

const drawPage = (
	doc: PDFDocument,
	composed: CardsComposedPage,
	images: Map<string, PDFImage>
) => {
	const page = doc.addPage([
		mmToPdfPoints(composed.pageWidthMm),
		mmToPdfPoints(composed.pageHeightMm),
	]);
	const bg = hexToRgb01(composed.backgroundColor);
	page.drawRectangle({
		x: 0,
		y: 0,
		width: mmToPdfPoints(composed.pageWidthMm),
		height: mmToPdfPoints(composed.pageHeightMm),
		color: rgb(bg.r, bg.g, bg.b),
	});

	for (const placement of composed.placements) {
		const image = placement.asset
			? images.get(placement.asset.id)
			: undefined;
		drawPlacement(
			page,
			placement,
			image,
			composed.pageWidthMm,
			composed.pageHeightMm
		);
	}

	drawFrames(page, composed);
	drawCutMarks(page, composed);
};

const collectAssets = (pages: CardsComposedPage[]): CardImageAsset[] => {
	const seen = new Set<string>();
	const assets: CardImageAsset[] = [];
	for (const page of pages) {
		for (const placement of page.placements) {
			const asset = placement.asset;
			if (!asset || seen.has(asset.id)) continue;
			seen.add(asset.id);
			assets.push(asset);
		}
	}
	return assets;
};

/**
 * Build a multi-page A4 cards PDF and return a blob URL.
 * Front sheets are followed by matching back sheets when duplex is on.
 */
const generateCardsPdf = async (
	deck: CardDeckItem[],
	layout: CardsLayoutSettings,
	advancedSlots?: readonly CardSlotRect[],
	onProgress?: CardsGenerateProgress
): Promise<string> => {
	onProgress?.(6);
	const composition = composeCardsSheets(deck, layout, advancedSlots);
	if (composition.frontCount <= 0) {
		throw new Error(
			'Add at least one card with copies greater than 0 before generating.'
		);
	}
	onProgress?.(16);

	const doc = await PDFDocument.create();
	const assets = collectAssets(composition.pages);
	const images = new Map<string, PDFImage>();

	for (let i = 0; i < assets.length; i += 1) {
		const asset = assets[i];
		images.set(asset.id, await embedCardImage(doc, asset));
		onProgress?.(16 + Math.round(((i + 1) / Math.max(1, assets.length)) * 34));
	}

	const total = Math.max(1, composition.pages.length);
	for (let i = 0; i < composition.pages.length; i += 1) {
		drawPage(doc, composition.pages[i], images);
		onProgress?.(50 + Math.round(((i + 1) / total) * 42));
	}

	onProgress?.(96);
	const pdfBytes = (await doc.save()) as BlobPart;
	onProgress?.(100);
	const blob = new Blob([pdfBytes], { type: 'application/pdf' });
	return URL.createObjectURL(blob);
};

export default generateCardsPdf;

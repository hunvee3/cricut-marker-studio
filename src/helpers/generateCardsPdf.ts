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
	CardBleedMode,
	CardDeckItem,
	CardImageAsset,
	CardSlotRect,
	CardsLayoutSettings,
} from '../cards/types';
import { CUT_MARK_STROKE_MM } from './cardCutMarks';
import {
	buildCardBleedStripBytes,
	expandBleedInsets,
	rotatedPlacementGeometry,
	type CardBleedStripBytes,
	type ExpandBleedInsets,
} from './cardBleedStrips';
import {
	composeCardsSheets,
	fitImageRect,
	hexToRgb01,
	normalizeCardBleedMode,
	normalizeCardImageFit,
	type CardsComposedPage,
	type CardsSheetPlacement,
} from './composeCardsSheets';
import { mmToPdfPoints } from './mmToPdfPoints';
import type { PageSize } from './pageSize';
import { normalizeQuarterTurn } from './quarterTurn';
import { DEFAULT_TARGET_DPI, type TargetDpi } from './targetDpi';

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

const maxDrawnBox = (
	pages: CardsComposedPage[],
	assetId: string,
	imageWidth: number,
	imageHeight: number,
	imageFit: CardsLayoutSettings['imageFit'],
	bleedMode: CardBleedMode,
	rotated = false
): { widthMm: number; heightMm: number } | undefined => {
	let maxW = 0;
	let maxH = 0;
	for (const page of pages) {
		for (const placement of page.placements) {
			if (!placement.asset || placement.asset.id !== assetId) continue;
			if (
				placement.clipBox.widthMm <= 0 ||
				placement.clipBox.heightMm <= 0 ||
				placement.fitBox.widthMm <= 0 ||
				placement.fitBox.heightMm <= 0
			) {
				continue;
			}
			const expand = bleedMode === 'expand' && placement.bleedMm > 0;
			let base: CardSlotRect;
			if (rotated) {
				const geom = rotatedPlacementGeometry(placement);
				base = expand ? geom.draw : geom.fitBox;
			} else {
				base = expand ? placement.draw : placement.fitBox;
			}
			const fitted = fitImageRect(
				imageWidth,
				imageHeight,
				base,
				normalizeCardImageFit(imageFit)
			);
			maxW = Math.max(maxW, fitted.widthMm);
			maxH = Math.max(maxH, fitted.heightMm);
		}
	}
	if (maxW === 0 && maxH === 0) return undefined;
	return { widthMm: maxW, heightMm: maxH };
};

const embedCardImageAtDpi = async (
	doc: PDFDocument,
	asset: CardImageAsset,
	pages: CardsComposedPage[],
	layout: CardsLayoutSettings,
	bleedMode: CardBleedMode,
	targetDpi: TargetDpi = DEFAULT_TARGET_DPI,
	rotated = false
): Promise<PDFImage> => {
	let bitmap: ImageBitmap;
	try {
		bitmap = await createImageBitmap(asset.file);
	} catch {
		return embedCardImage(doc, asset);
	}

	let canvas: HTMLCanvasElement | undefined;
	try {
		const naturalWidth = bitmap.width;
		const naturalHeight = bitmap.height;
		const max = maxDrawnBox(
			pages,
			asset.id,
			naturalWidth,
			naturalHeight,
			layout.imageFit,
			bleedMode,
			rotated
		);
		if (!max) return await embedCardImage(doc, asset);

		const targetW = Math.max(
			1,
			Math.round((max.widthMm / 25.4) * targetDpi)
		);
		const targetH = Math.max(
			1,
			Math.round((max.heightMm / 25.4) * targetDpi)
		);

		if (!(naturalWidth > targetW || naturalHeight > targetH)) {
			return await embedCardImage(doc, asset);
		}

		const ratio = Math.min(
			1,
			Math.max(targetW / naturalWidth, targetH / naturalHeight)
		);
		const width = Math.min(
			naturalWidth,
			Math.max(1, Math.round(naturalWidth * ratio))
		);
		const height = Math.min(
			naturalHeight,
			Math.max(1, Math.round(naturalHeight * ratio))
		);

		if (width === naturalWidth && height === naturalHeight) {
			return await embedCardImage(doc, asset);
		}

		canvas = document.createElement('canvas');
		canvas.width = width;
		canvas.height = height;

		const ctx = canvas.getContext('2d');
		if (!ctx) throw new Error('Could not decode a card image for the PDF.');

		ctx.imageSmoothingEnabled = true;
		ctx.imageSmoothingQuality = 'high';
		ctx.drawImage(bitmap, 0, 0, width, height);

		const bytes = new Uint8Array(await asset.file.arrayBuffer());
		const mime = asset.file.type.toLowerCase();
		const png = mime === 'image/png' || isPng(bytes);
		const jpeg = !png && (mime === 'image/jpeg' || mime === 'image/jpg' || isJpeg(bytes));

		const targetCanvas = canvas;
		const blob = await new Promise<Blob>((resolve, reject) => {
			const callback: BlobCallback = (next) => {
				if (next) resolve(next);
				else reject(new Error('Could not encode a card image as PNG.'));
			};
			if (jpeg) targetCanvas.toBlob(callback, 'image/jpeg', 0.92);
			else targetCanvas.toBlob(callback, 'image/png');
		});
		const blobBytes = new Uint8Array(await blob.arrayBuffer());
		return jpeg ? await doc.embedJpg(blobBytes) : await doc.embedPng(blobBytes);
	} finally {
		bitmap.close();
		if (canvas) {
			canvas.width = 0;
			canvas.height = 0;
		}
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

type EmbeddedBleedStrips = {
	left: PDFImage;
	right: PDFImage;
	top: PDFImage;
	bottom: PDFImage;
	topLeft: PDFImage;
	topRight: PDFImage;
	bottomLeft: PDFImage;
	bottomRight: PDFImage;
};

const drawImageBox = (
	page: PDFPage,
	image: PDFImage,
	box: CardSlotRect,
	pageHeightMm: number
) => {
	if (box.widthMm <= 0 || box.heightMm <= 0) return;
	page.drawImage(image, {
		x: mmX(box.xMm),
		y: mmYFromTop(pageHeightMm, box.yMm, box.heightMm),
		width: mmX(box.widthMm),
		height: mmToPdfPoints(box.heightMm),
	});
};

const drawExpandBleed = (
	page: PDFPage,
	placement: CardsSheetPlacement,
	image: PDFImage,
	strips: EmbeddedBleedStrips | undefined,
	pageHeightMm: number,
	imageFit: CardsLayoutSettings['imageFit'],
	rotated = false
) => {
	let draw: CardSlotRect;
	let insets: ExpandBleedInsets;
	if (rotated) {
		const geom = rotatedPlacementGeometry(placement);
		draw = geom.draw;
		insets = geom.insets;
	} else {
		draw = placement.draw;
		insets = expandBleedInsets(draw, placement.clipBox);
	}
	const fitted = fitImageRect(
		image.width,
		image.height,
		draw,
		normalizeCardImageFit(imageFit)
	);
	drawImageBox(page, image, fitted, pageHeightMm);
	if (!strips) return;

	drawImageBox(
		page,
		strips.left,
		{
			xMm: draw.xMm - insets.left,
			yMm: draw.yMm,
			widthMm: insets.left,
			heightMm: draw.heightMm,
		},
		pageHeightMm
	);
	drawImageBox(
		page,
		strips.right,
		{
			xMm: draw.xMm + draw.widthMm,
			yMm: draw.yMm,
			widthMm: insets.right,
			heightMm: draw.heightMm,
		},
		pageHeightMm
	);
	drawImageBox(
		page,
		strips.top,
		{
			xMm: draw.xMm,
			yMm: draw.yMm - insets.top,
			widthMm: draw.widthMm,
			heightMm: insets.top,
		},
		pageHeightMm
	);
	drawImageBox(
		page,
		strips.bottom,
		{
			xMm: draw.xMm,
			yMm: draw.yMm + draw.heightMm,
			widthMm: draw.widthMm,
			heightMm: insets.bottom,
		},
		pageHeightMm
	);
	drawImageBox(
		page,
		strips.topLeft,
		{
			xMm: draw.xMm - insets.left,
			yMm: draw.yMm - insets.top,
			widthMm: insets.left,
			heightMm: insets.top,
		},
		pageHeightMm
	);
	drawImageBox(
		page,
		strips.topRight,
		{
			xMm: draw.xMm + draw.widthMm,
			yMm: draw.yMm - insets.top,
			widthMm: insets.right,
			heightMm: insets.top,
		},
		pageHeightMm
	);
	drawImageBox(
		page,
		strips.bottomLeft,
		{
			xMm: draw.xMm - insets.left,
			yMm: draw.yMm + draw.heightMm,
			widthMm: insets.left,
			heightMm: insets.bottom,
		},
		pageHeightMm
	);
	drawImageBox(
		page,
		strips.bottomRight,
		{
			xMm: draw.xMm + draw.widthMm,
			yMm: draw.yMm + draw.heightMm,
			widthMm: insets.right,
			heightMm: insets.bottom,
		},
		pageHeightMm
	);
};

const drawPlacement = (
	page: PDFPage,
	placement: CardsSheetPlacement,
	image: PDFImage | undefined,
	pageHeightMm: number,
	imageFit: CardsLayoutSettings['imageFit'],
	bleedMode: CardBleedMode,
	strips: EmbeddedBleedStrips | undefined,
	rotated = false
) => {
	if (!image) return;

	const clipBox = placement.clipBox;
	const fitBox = placement.fitBox;
	if (clipBox.widthMm <= 0 || clipBox.heightMm <= 0) return;
	if (fitBox.widthMm <= 0 || fitBox.heightMm <= 0) return;

	const cx = mmX(placement.draw.xMm + placement.draw.widthMm / 2);
	const cy = mmYFromTop(
		pageHeightMm,
		placement.draw.yMm + placement.draw.heightMm / 2
	);
	const rotationDeg = placement.draw.rotationDeg;
	const needsTransform =
		placement.mirrorX ||
		placement.mirrorY ||
		Math.abs(rotationDeg) > 1e-6;
	const expand = bleedMode === 'expand' && placement.bleedMm > 0;

	page.pushOperators(pushGraphicsState());
	clipRect(page, clipBox, pageHeightMm);
	if (needsTransform) {
		page.pushOperators(translate(cx, cy));
		if (placement.mirrorX) page.pushOperators(scale(-1, 1));
		if (placement.mirrorY) page.pushOperators(scale(1, -1));
		// Layout rotation is clockwise in Y-down space; PDF rotate is CCW in Y-up.
		if (Math.abs(rotationDeg) > 1e-6) {
			page.pushOperators(rotateDegrees(-rotationDeg));
		}
		page.pushOperators(translate(-cx, -cy));
	}
	if (expand) {
		drawExpandBleed(page, placement, image, strips, pageHeightMm, imageFit, rotated);
	} else {
		const fitted = fitImageRect(
			image.width,
			image.height,
			rotated ? rotatedPlacementGeometry(placement).fitBox : fitBox,
			normalizeCardImageFit(imageFit)
		);
		drawImageBox(page, image, fitted, pageHeightMm);
	}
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
	const markColor = hexToRgb01(composed.cutMarkColor);
	const color = rgb(markColor.r, markColor.g, markColor.b);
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
	images: Map<string, PDFImage>,
	imageFit: CardsLayoutSettings['imageFit'],
	bleedMode: CardBleedMode,
	strips: Map<string, EmbeddedBleedStrips>,
	rotated = false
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
			composed.pageHeightMm,
			imageFit,
			bleedMode,
			placement.asset ? strips.get(placement.asset.id) : undefined,
			rotated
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
	onProgress?: CardsGenerateProgress,
	pageSize: PageSize = 'A4',
	targetDpi: TargetDpi = DEFAULT_TARGET_DPI
): Promise<string> => {
	onProgress?.(6);
	const composition = composeCardsSheets(deck, layout, advancedSlots, pageSize);
	if (composition.frontCount <= 0) {
		throw new Error(
			'Add at least one card with copies greater than 0 before generating.'
		);
	}
	onProgress?.(16);

	const doc = await PDFDocument.create();
	const assets = collectAssets(composition.pages);
	const images = new Map<string, PDFImage>();
	const strips = new Map<string, EmbeddedBleedStrips>();
	const bleedMode = normalizeCardBleedMode(layout.bleedMode);
	const expandBleed = bleedMode === 'expand' && layout.bleedMm > 0;
	const rotated = normalizeQuarterTurn(layout.cardRotation) !== 0;

	for (let i = 0; i < assets.length; i += 1) {
		const asset = assets[i];
		images.set(asset.id, await embedCardImageAtDpi(
			doc,
			asset,
			composition.pages,
			layout,
			bleedMode,
			targetDpi,
			rotated
		));
		if (expandBleed) {
			const bytes: CardBleedStripBytes = await buildCardBleedStripBytes(
				asset.file,
				normalizeCardImageFit(layout.imageFit),
				layout.backgroundColor,
				layout.cardWidthMm,
				layout.cardHeightMm,
				targetDpi
			);
			strips.set(asset.id, {
				left: await doc.embedPng(bytes.left),
				right: await doc.embedPng(bytes.right),
				top: await doc.embedPng(bytes.top),
				bottom: await doc.embedPng(bytes.bottom),
				topLeft: await doc.embedPng(bytes.topLeft),
				topRight: await doc.embedPng(bytes.topRight),
				bottomLeft: await doc.embedPng(bytes.bottomLeft),
				bottomRight: await doc.embedPng(bytes.bottomRight),
			});
		}
		onProgress?.(16 + Math.round(((i + 1) / Math.max(1, assets.length)) * 34));
	}

	const total = Math.max(1, composition.pages.length);
	for (let i = 0; i < composition.pages.length; i += 1) {
		drawPage(
			doc,
			composition.pages[i],
			images,
			layout.imageFit,
			bleedMode,
			strips,
			rotated
		);
		onProgress?.(50 + Math.round(((i + 1) / total) * 42));
	}

	onProgress?.(96);
	const pdfBytes = (await doc.save()) as BlobPart;
	onProgress?.(100);
	const blob = new Blob([pdfBytes], { type: 'application/pdf' });
	return URL.createObjectURL(blob);
};

export default generateCardsPdf;

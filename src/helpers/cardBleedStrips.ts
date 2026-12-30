import type { CardImageFit, CardSlotRect } from '../cards/types';
import { fitImageRect, normalizeCardImageFit } from './composeCardsSheets';

export type ExpandBleedInsets = {
	left: number;
	right: number;
	top: number;
	bottom: number;
};

/** How far the visible bleed box extends past each side of the trim/draw box. */
export const expandBleedInsets = (
	draw: CardSlotRect,
	clip: CardSlotRect
): ExpandBleedInsets => ({
	left: Math.max(0, draw.xMm - clip.xMm),
	top: Math.max(0, draw.yMm - clip.yMm),
	right: Math.max(0, clip.xMm + clip.widthMm - (draw.xMm + draw.widthMm)),
	bottom: Math.max(0, clip.yMm + clip.heightMm - (draw.yMm + draw.heightMm)),
});

export type CardBleedStripUrls = {
	left: string;
	right: string;
	top: string;
	bottom: string;
	topLeft: string;
	topRight: string;
	bottomLeft: string;
	bottomRight: string;
};

export type CardBleedStripBytes = {
	left: Uint8Array;
	right: Uint8Array;
	top: Uint8Array;
	bottom: Uint8Array;
	topLeft: Uint8Array;
	topRight: Uint8Array;
	bottomLeft: Uint8Array;
	bottomRight: Uint8Array;
};

const STRIP_MAX_PX = 768;

const canvasSizeForTrim = (trimWidthMm: number, trimHeightMm: number) => {
	const widthMm = Math.max(trimWidthMm, 1);
	const heightMm = Math.max(trimHeightMm, 1);
	if (widthMm >= heightMm) {
		return {
			width: STRIP_MAX_PX,
			height: Math.max(1, Math.round((STRIP_MAX_PX * heightMm) / widthMm)),
		};
	}
	return {
		width: Math.max(1, Math.round((STRIP_MAX_PX * widthMm) / heightMm)),
		height: STRIP_MAX_PX,
	};
};

const loadImage = (src: string): Promise<HTMLImageElement> =>
	new Promise((resolve, reject) => {
		const image = new Image();
		image.onload = () => resolve(image);
		image.onerror = () => reject(new Error('Could not read a card image for bleed.'));
		image.src = src;
	});

const sliceCanvas = (
	source: HTMLCanvasElement,
	sx: number,
	sy: number,
	sw: number,
	sh: number
): HTMLCanvasElement => {
	const canvas = document.createElement('canvas');
	canvas.width = Math.max(1, Math.round(sw));
	canvas.height = Math.max(1, Math.round(sh));
	const ctx = canvas.getContext('2d');
	if (!ctx) return canvas;
	ctx.drawImage(source, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
	return canvas;
};

const canvasToPngBytes = async (canvas: HTMLCanvasElement): Promise<Uint8Array> => {
	const blob = await new Promise<Blob>((resolve, reject) => {
		canvas.toBlob((next) => {
			if (next) resolve(next);
			else reject(new Error('Could not encode a bleed strip.'));
		}, 'image/png');
	});
	return new Uint8Array(await blob.arrayBuffer());
};

const renderFittedTrim = async (
	src: string,
	imageFit: CardImageFit,
	backgroundColor: string,
	trimWidthMm: number,
	trimHeightMm: number
): Promise<HTMLCanvasElement> => {
	const image = await loadImage(src);
	const size = canvasSizeForTrim(trimWidthMm, trimHeightMm);
	const canvas = document.createElement('canvas');
	canvas.width = size.width;
	canvas.height = size.height;
	const ctx = canvas.getContext('2d');
	if (!ctx) {
		throw new Error('Could not prepare card bleed.');
	}
	ctx.fillStyle = backgroundColor || '#ffffff';
	ctx.fillRect(0, 0, canvas.width, canvas.height);
	const fitted = fitImageRect(
		image.naturalWidth || image.width,
		image.naturalHeight || image.height,
		{ xMm: 0, yMm: 0, widthMm: canvas.width, heightMm: canvas.height },
		normalizeCardImageFit(imageFit)
	);
	ctx.drawImage(image, fitted.xMm, fitted.yMm, fitted.widthMm, fitted.heightMm);
	return canvas;
};

const stripsFromCanvas = (canvas: HTMLCanvasElement) => {
	const w = canvas.width;
	const h = canvas.height;
	return {
		left: sliceCanvas(canvas, 0, 0, 1, h),
		right: sliceCanvas(canvas, w - 1, 0, 1, h),
		top: sliceCanvas(canvas, 0, 0, w, 1),
		bottom: sliceCanvas(canvas, 0, h - 1, w, 1),
		topLeft: sliceCanvas(canvas, 0, 0, 1, 1),
		topRight: sliceCanvas(canvas, w - 1, 0, 1, 1),
		bottomLeft: sliceCanvas(canvas, 0, h - 1, 1, 1),
		bottomRight: sliceCanvas(canvas, w - 1, h - 1, 1, 1),
	};
};

export const buildCardBleedStripUrls = async (
	src: string,
	imageFit: CardImageFit,
	backgroundColor: string,
	trimWidthMm: number,
	trimHeightMm: number
): Promise<CardBleedStripUrls> => {
	const canvas = await renderFittedTrim(
		src,
		imageFit,
		backgroundColor,
		trimWidthMm,
		trimHeightMm
	);
	const strips = stripsFromCanvas(canvas);
	return {
		left: strips.left.toDataURL('image/png'),
		right: strips.right.toDataURL('image/png'),
		top: strips.top.toDataURL('image/png'),
		bottom: strips.bottom.toDataURL('image/png'),
		topLeft: strips.topLeft.toDataURL('image/png'),
		topRight: strips.topRight.toDataURL('image/png'),
		bottomLeft: strips.bottomLeft.toDataURL('image/png'),
		bottomRight: strips.bottomRight.toDataURL('image/png'),
	};
};

export const buildCardBleedStripBytes = async (
	file: Blob,
	imageFit: CardImageFit,
	backgroundColor: string,
	trimWidthMm: number,
	trimHeightMm: number
): Promise<CardBleedStripBytes> => {
	const url = URL.createObjectURL(file);
	try {
		const canvas = await renderFittedTrim(
			url,
			imageFit,
			backgroundColor,
			trimWidthMm,
			trimHeightMm
		);
		const strips = stripsFromCanvas(canvas);
		return {
			left: await canvasToPngBytes(strips.left),
			right: await canvasToPngBytes(strips.right),
			top: await canvasToPngBytes(strips.top),
			bottom: await canvasToPngBytes(strips.bottom),
			topLeft: await canvasToPngBytes(strips.topLeft),
			topRight: await canvasToPngBytes(strips.topRight),
			bottomLeft: await canvasToPngBytes(strips.bottomLeft),
			bottomRight: await canvasToPngBytes(strips.bottomRight),
		};
	} finally {
		URL.revokeObjectURL(url);
	}
};

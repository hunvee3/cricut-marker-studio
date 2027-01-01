import * as pdfjsLib from 'pdfjs-dist';
import type { PDFPageProxy, RenderParameters } from 'pdfjs-dist/types/src/display/api';
import { PDFDocument, type PDFImage, type PDFPage } from 'pdf-lib';
import { arrayBufferBytes } from './arrayBufferBytes';
import { DEFAULT_TARGET_DPI, type TargetDpi } from './targetDpi';

const MAX_CANVAS_AREA = 16_777_216;
const MAX_CANVAS_SIDE = 8192;
const TILE_OVERLAP_PX = 64;

type RasterizeFormat = 'png' | 'jpeg';

type RasterizePdfAtDpiOptions = {
	format?: RasterizeFormat;
	quality?: number;
	onProgress?: (fraction: number) => void;
};

const pageFitsCanvas = (width: number, height: number): boolean =>
	width <= MAX_CANVAS_SIDE &&
	height <= MAX_CANVAS_SIDE &&
	width * height <= MAX_CANVAS_AREA;

const tileSizeForPage = (
	fullW: number,
	fullH: number
): { tileW: number; tileH: number } => {
	const tileW =
		fullW <= MAX_CANVAS_SIDE
			? fullW
			: MAX_CANVAS_SIDE - 2 * TILE_OVERLAP_PX;
	const maxCanvasW =
		fullW <= tileW
			? fullW
			: Math.min(MAX_CANVAS_SIDE, tileW + 2 * TILE_OVERLAP_PX);
	const maxCanvasH = Math.min(
		MAX_CANVAS_SIDE,
		Math.floor(MAX_CANVAS_AREA / maxCanvasW)
	);
	const tileH =
		fullH <= maxCanvasH
			? fullH
			: Math.max(1, maxCanvasH - 2 * TILE_OVERLAP_PX);
	return { tileW, tileH };
};

const encodeCanvas = (
	canvas: HTMLCanvasElement,
	format: RasterizeFormat,
	quality: number
): Promise<Uint8Array> =>
	new Promise((resolve, reject) => {
		const onBlob = (blob: Blob | null) => {
			if (!blob) {
				reject(new Error('Could not encode rasterized PDF page.'));
				return;
			}
			blob.arrayBuffer().then(
				(buffer) => {
					resolve(new Uint8Array(buffer));
				},
				reject
			);
		};
		if (format === 'jpeg') {
			canvas.toBlob(onBlob, 'image/jpeg', quality);
			return;
		}
		canvas.toBlob(onBlob, 'image/png');
	});

const paintPageRegion = async (
	page: PDFPageProxy,
	canvas: HTMLCanvasElement,
	scale: number,
	offsetX: number,
	offsetY: number
): Promise<void> => {
	const context = canvas.getContext('2d');
	if (!context) {
		throw new Error('Could not get canvas 2D context');
	}
	context.fillStyle = '#ffffff';
	context.fillRect(0, 0, canvas.width, canvas.height);
	const viewport = page.getViewport({ scale, offsetX, offsetY });
	await page.render({
		canvasContext: context,
		viewport,
	} as RenderParameters).promise;
};

const embedRaster = async (
	doc: PDFDocument,
	bytes: Uint8Array,
	format: RasterizeFormat
): Promise<PDFImage> => {
	if (format === 'jpeg') {
		return doc.embedJpg(bytes);
	}
	return doc.embedPng(bytes);
};

const rasterizeRegion = async (
	page: PDFPageProxy,
	outDoc: PDFDocument,
	outPage: PDFPage,
	scale: number,
	format: RasterizeFormat,
	quality: number,
	offsetX: number,
	offsetY: number,
	pixelWidth: number,
	pixelHeight: number,
	pdfX: number,
	pdfY: number,
	pdfWidth: number,
	pdfHeight: number
): Promise<void> => {
	const canvas = document.createElement('canvas');
	canvas.width = pixelWidth;
	canvas.height = pixelHeight;
	try {
		await paintPageRegion(page, canvas, scale, offsetX, offsetY);
		const bytes = await encodeCanvas(canvas, format, quality);
		const image = await embedRaster(outDoc, bytes, format);
		outPage.drawImage(image, {
			x: pdfX,
			y: pdfY,
			width: pdfWidth,
			height: pdfHeight,
		});
	} finally {
		canvas.width = 0;
		canvas.height = 0;
	}
};

/**
 * Rasterize every page of `pdfBytes` at `targetDpi` and rebuild a PDF whose
 * pages keep the original point size, with each page drawn as a bitmap.
 */
export async function rasterizePdfBytesAtDpi(
	pdfBytes: Uint8Array,
	targetDpi: TargetDpi = DEFAULT_TARGET_DPI,
	options?: RasterizePdfAtDpiOptions
): Promise<Uint8Array> {
	const format = options?.format ?? 'png';
	const quality = options?.quality ?? 0.92;
	const scale = targetDpi / 72;
	const loadingTask = pdfjsLib.getDocument({
		data: arrayBufferBytes(pdfBytes),
	});

	try {
		const pdf = await loadingTask.promise;
		const outputDoc = await PDFDocument.create();

		for (let i = 1; i <= pdf.numPages; i++) {
			const page = await pdf.getPage(i);
			try {
				const base = page.getViewport({ scale: 1 });
				const widthPt = base.width;
				const heightPt = base.height;
				const viewport = page.getViewport({ scale });
				const fullW = Math.ceil(viewport.width);
				const fullH = Math.ceil(viewport.height);
				const outPage = outputDoc.addPage([widthPt, heightPt]);

				if (pageFitsCanvas(fullW, fullH)) {
					await rasterizeRegion(
						page,
						outputDoc,
						outPage,
						scale,
						format,
						quality,
						0,
						0,
						fullW,
						fullH,
						0,
						0,
						widthPt,
						heightPt
					);
				} else {
					const { tileW, tileH } = tileSizeForPage(fullW, fullH);
					for (let y0 = 0; y0 < fullH; y0 += tileH) {
						const y1 = Math.min(y0 + tileH, fullH);
						const y0e = Math.max(0, y0 - TILE_OVERLAP_PX);
						const y1e = Math.min(fullH, y1 + TILE_OVERLAP_PX);
						const pdfTop = heightPt - (y0e / fullH) * heightPt;
						const pdfBottom = heightPt - (y1e / fullH) * heightPt;
						for (let x0 = 0; x0 < fullW; x0 += tileW) {
							const x1 = Math.min(x0 + tileW, fullW);
							const x0e = Math.max(0, x0 - TILE_OVERLAP_PX);
							const x1e = Math.min(fullW, x1 + TILE_OVERLAP_PX);
							const pdfLeft = (x0e / fullW) * widthPt;
							const pdfRight = (x1e / fullW) * widthPt;
							await rasterizeRegion(
								page,
								outputDoc,
								outPage,
								scale,
								format,
								quality,
								-x0e,
								-y0e,
								x1e - x0e,
								y1e - y0e,
								pdfLeft,
								pdfBottom,
								pdfRight - pdfLeft,
								pdfTop - pdfBottom
							);
						}
					}
				}

				options?.onProgress?.(i / pdf.numPages);
			} finally {
				page.cleanup();
			}
		}

		return await outputDoc.save();
	} finally {
		await loadingTask.destroy();
	}
}

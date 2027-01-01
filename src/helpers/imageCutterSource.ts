import {
	clampCutterPage,
	DEFAULT_CUTTER_DPI,
} from '../cards/imageCutterDefaults';
import type { CutterMimeType, CutterSourceImage } from '../cards/imageCutterTypes';
import { readImageDpiInfo } from './imageCutterDpi';
import { renderCutterPdfPage } from './imageCutterPdf';

export const CUTTER_IMAGE_ACCEPT =
	'image/png,image/jpeg,application/pdf,.png,.jpg,.jpeg,.pdf';

const PNG_TYPES = new Set(['image/png']);
const JPEG_TYPES = new Set(['image/jpeg', 'image/jpg']);
const PDF_TYPES = new Set(['application/pdf']);

const extensionOf = (fileName: string): string => {
	const dot = fileName.lastIndexOf('.');
	return dot >= 0 ? fileName.slice(dot).toLowerCase() : '';
};

export const cutterMimeType = (file: File): CutterMimeType | null => {
	const type = file.type.toLowerCase();
	const ext = extensionOf(file.name);
	if (PNG_TYPES.has(type) || ext === '.png') return 'image/png';
	if (JPEG_TYPES.has(type) || ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
	if (PDF_TYPES.has(type) || ext === '.pdf') return 'application/pdf';
	return null;
};

const decodeImage = (url: string): Promise<HTMLImageElement> =>
	new Promise((resolve, reject) => {
		const image = new Image();
		image.onload = () => resolve(image);
		image.onerror = () => reject(new Error('unreadable'));
		image.src = url;
	});

const imagePageFields = {
	pageCount: 1,
	previewPage: 1,
	cutFrom: 1,
	cutTo: 1,
};

export const loadCutterPdfPreview = async (
	file: File,
	previewPage: number,
	cutFrom: number,
	cutTo: number,
	dpi: number = DEFAULT_CUTTER_DPI
): Promise<CutterSourceImage> => {
	const rendered = await renderCutterPdfPage(file, previewPage, dpi);
	const page = clampCutterPage(previewPage, rendered.pageCount);
	const from = clampCutterPage(Math.min(cutFrom, cutTo), rendered.pageCount);
	const to = clampCutterPage(Math.max(cutFrom, cutTo), rendered.pageCount);
	return {
		file,
		url: rendered.url,
		fileName: file.name,
		mimeType: 'application/pdf',
		pixelWidth: rendered.pixelWidth,
		pixelHeight: rendered.pixelHeight,
		dpi,
		pageCount: rendered.pageCount,
		previewPage: page,
		cutFrom: from,
		cutTo: to,
		dpiFromMetadata: false,
	};
};

export const loadCutterSource = async (file: File, dpi: number = DEFAULT_CUTTER_DPI): Promise<CutterSourceImage> => {
	const mimeType = cutterMimeType(file);
	if (!mimeType) {
		throw new Error('unsupported');
	}
	if (mimeType === 'application/pdf') {
		return loadCutterPdfPreview(file, 1, 1, Number.MAX_SAFE_INTEGER, dpi);
	}
	const url = URL.createObjectURL(file);
	try {
		const image = await decodeImage(url);
		if (image.naturalWidth < 1 || image.naturalHeight < 1) {
			throw new Error('unreadable');
		}
		return {
			file,
			url,
			fileName: file.name,
			mimeType,
			pixelWidth: image.naturalWidth,
			pixelHeight: image.naturalHeight,
			...(await readImageDpiInfo(file, dpi)),
			...imagePageFields,
		};
	} catch (error) {
		URL.revokeObjectURL(url);
		throw error;
	}
};

export const restoreCutterSource = async (
	file: File,
	mimeType: CutterMimeType,
	pages?: { previewPage: number; cutFrom: number; cutTo: number },
	dpi: number = DEFAULT_CUTTER_DPI
): Promise<CutterSourceImage> => {
	const typed =
		file.type === mimeType ? file : new File([file], file.name, { type: mimeType });
	if (mimeType === 'application/pdf') {
		return loadCutterPdfPreview(
			typed,
			pages?.previewPage ?? 1,
			pages?.cutFrom ?? 1,
			pages?.cutTo ?? Number.MAX_SAFE_INTEGER,
			dpi
		);
	}
	return loadCutterSource(typed, dpi);
};

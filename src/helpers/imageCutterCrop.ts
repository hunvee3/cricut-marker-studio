import type {
	CutterCell,
	CutterSettings,
	CutterSourceImage,
	CutPiece,
} from '../cards/imageCutterTypes';
import { buildRegularGrid } from './imageCutterGrid';
import { renderCutterPdfPage } from './imageCutterPdf';

const decodeSource = (url: string): Promise<HTMLImageElement> =>
	new Promise((resolve, reject) => {
		const image = new Image();
		image.onload = () => resolve(image);
		image.onerror = () => reject(new Error('unreadable'));
		image.src = url;
	});

const canvasToFile = (
	canvas: HTMLCanvasElement,
	fileName: string,
	mimeType: 'image/png' | 'image/jpeg'
): Promise<File> =>
	new Promise((resolve, reject) => {
		canvas.toBlob(
			(blob) => {
				if (!blob) {
					reject(new Error('crop failed'));
					return;
				}
				resolve(new File([blob], fileName, { type: mimeType }));
			},
			mimeType,
			mimeType === 'image/jpeg' ? 0.92 : undefined
		);
	});

export const pieceFileName = (
	row: number,
	col: number,
	mimeType: CutterSourceImage['mimeType'],
	page = 1
): string => {
	const ext = mimeType === 'image/jpeg' ? 'jpg' : 'png';
	if (mimeType === 'application/pdf') return `cut-p${page}-r${row}-c${col}.${ext}`;
	return `cut-r${row}-c${col}.${ext}`;
};

const cropFromDrawable = async (
	drawable: CanvasImageSource,
	cells: readonly CutterCell[],
	mimeType: 'image/png' | 'image/jpeg',
	page: number,
	sourceMime: CutterSourceImage['mimeType']
): Promise<CutPiece[]> => {
	const pieces: CutPiece[] = [];
	for (const cell of cells) {
		const canvas = document.createElement('canvas');
		canvas.width = Math.max(1, cell.widthPx);
		canvas.height = Math.max(1, cell.heightPx);
		const context = canvas.getContext('2d');
		if (!context) throw new Error('crop failed');
		context.drawImage(
			drawable,
			cell.xPx,
			cell.yPx,
			cell.widthPx,
			cell.heightPx,
			0,
			0,
			cell.widthPx,
			cell.heightPx
		);
		const fileName = pieceFileName(cell.row, cell.col, sourceMime, page);
		pieces.push({
			file: await canvasToFile(canvas, fileName, mimeType),
			fileName,
			row: cell.row,
			col: cell.col,
			page,
		});
	}
	return pieces;
};

export const cropCutterPieces = async (
	source: CutterSourceImage,
	cells: readonly CutterCell[],
	settings: CutterSettings
): Promise<CutPiece[]> => {
	if (source.mimeType !== 'application/pdf') {
		const image = await decodeSource(source.url);
		return cropFromDrawable(image, cells, source.mimeType, 1, source.mimeType);
	}

	const pieces: CutPiece[] = [];
	for (let page = source.cutFrom; page <= source.cutTo; page += 1) {
		const rendered = await renderCutterPdfPage(source.file, page, source.dpi);
		try {
			const pageSource: CutterSourceImage = {
				...source,
				url: rendered.url,
				pixelWidth: rendered.pixelWidth,
				pixelHeight: rendered.pixelHeight,
				previewPage: page,
			};
			const pageCells =
				rendered.pixelWidth === source.pixelWidth &&
				rendered.pixelHeight === source.pixelHeight
					? cells
					: buildRegularGrid(pageSource, settings).cells;
			const image = await decodeSource(rendered.url);
			pieces.push(
				...(await cropFromDrawable(image, pageCells, 'image/png', page, source.mimeType))
			);
		} finally {
			URL.revokeObjectURL(rendered.url);
		}
	}
	return pieces;
};

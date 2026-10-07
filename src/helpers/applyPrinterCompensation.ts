import {
	PDFDocument,
	clip,
	concatTransformationMatrix,
	endPath,
	popGraphicsState,
	pushGraphicsState,
	rectangle,
} from 'pdf-lib';
import type { PrinterCompensationSettings } from '../store/atoms/printerTransformAtom';
import {
	buildPageTransformMatrix,
	isIdentityPageTransform,
} from './pageTransformMatrix';

const isIdentitySettings = (settings: PrinterCompensationSettings): boolean =>
	isIdentityPageTransform(settings.odd) &&
	isIdentityPageTransform(settings.even);

/**
 * Re-emit composed pages into a new document of the same page sizes,
 * applying odd/even printer CTMs and clipping overflow to the page box.
 * Returns the input document unchanged when both transforms are identity.
 *
 * Important: the composed doc is saved and reloaded before embedding. Drawing
 * marker Form XObjects onto pages and then embedding those pages into another
 * document without a round-trip can drop the newly added overlay content in
 * pdf-lib — which looked like “markers disappear whenever compensation ≠ 0”.
 */
export const applyPrinterCompensation = async (
	composed: PDFDocument,
	settings: PrinterCompensationSettings
): Promise<PDFDocument> => {
	if (isIdentitySettings(settings)) {
		return composed;
	}

	// Flush all content streams + resource refs so embedPages copies overlays.
	const composedBytes = await composed.save();
	const source = await PDFDocument.load(composedBytes);
	const output = await PDFDocument.create();
	const pages = source.getPages();

	for (let i = 0; i < pages.length; i++) {
		const src = pages[i];
		const w = src.getWidth();
		const h = src.getHeight();
		const pageNumber = i + 1;
		const transform =
			pageNumber % 2 === 1 ? settings.odd : settings.even;

		const embedded = await output.embedPage(src);
		const page = output.addPage([w, h]);

		const matrix = buildPageTransformMatrix(transform, w, h);
		const [a, b, c, d, e, f] = matrix;
		const needsCtm = !isIdentityPageTransform(transform);

		page.pushOperators(
			pushGraphicsState(),
			rectangle(0, 0, w, h),
			clip(),
			endPath(),
			...(needsCtm ? [concatTransformationMatrix(a, b, c, d, e, f)] : [])
		);

		page.drawPage(embedded, {
			x: 0,
			y: 0,
			width: w,
			height: h,
		});

		page.pushOperators(popGraphicsState());
	}

	return output;
};

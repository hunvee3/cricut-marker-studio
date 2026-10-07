export type BookletSheetSide = 'front' | 'back';
export type BookletSheetPosition = 'left' | 'right';

export type BookletSheetSlot = {
	sheetIndex: number;
	side: BookletSheetSide;
	position: BookletSheetPosition;
	/** 1-based source page number, or null for a blank pad page. */
	sourcePageNumber: number | null;
};

/** Pad page count up to the next multiple of 4 (booklet sheet math). */
export const padBookletPageCount = (pageCount: number): number => {
	if (pageCount <= 0) return 4;
	return Math.ceil(pageCount / 4) * 4;
};

/**
 * Short-edge duplex saddle-stitch slots for `realPageCount` source pages.
 * 1-based formula (N = padded count, sheet i):
 *   Front: N−2i | 2i+1
 *   Back:  2i+2 | N−2i−1
 * Pages beyond `realPageCount` become null (blank pads).
 */
export const buildBookletImposition = (
	realPageCount: number
): { paddedPageCount: number; sheetCount: number; slots: BookletSheetSlot[] } => {
	const N = padBookletPageCount(realPageCount);
	const sheetCount = N / 4;
	const slots: BookletSheetSlot[] = [];

	const resolve = (pageNumber: number): number | null =>
		pageNumber >= 1 && pageNumber <= realPageCount ? pageNumber : null;

	for (let i = 0; i < sheetCount; i++) {
		slots.push(
			{
				sheetIndex: i,
				side: 'front',
				position: 'left',
				sourcePageNumber: resolve(N - 2 * i),
			},
			{
				sheetIndex: i,
				side: 'front',
				position: 'right',
				sourcePageNumber: resolve(2 * i + 1),
			},
			{
				sheetIndex: i,
				side: 'back',
				position: 'left',
				sourcePageNumber: resolve(2 * i + 2),
			},
			{
				sheetIndex: i,
				side: 'back',
				position: 'right',
				sourcePageNumber: resolve(N - 2 * i - 1),
			}
		);
	}

	return { paddedPageCount: N, sheetCount, slots };
};

export const slotsForSheetSide = (
	slots: BookletSheetSlot[],
	sheetIndex: number,
	side: BookletSheetSide
): { left: BookletSheetSlot; right: BookletSheetSlot } => {
	const left = slots.find(
		(s) => s.sheetIndex === sheetIndex && s.side === side && s.position === 'left'
	);
	const right = slots.find(
		(s) => s.sheetIndex === sheetIndex && s.side === side && s.position === 'right'
	);
	if (!left || !right) {
		throw new Error(`Missing booklet slots for sheet ${sheetIndex} ${side}`);
	}
	return { left, right };
};

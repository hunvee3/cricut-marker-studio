import { atom, useAtom } from 'jotai';

/** Booklet-only source PDF (isolated from Markers main/marker atoms). */
export type BookletSourcePdf = {
	file: File;
	url: string;
	pageCount: number;
	/** First page width in PDF points (used for uniform layout scale). */
	pageWidthPt: number;
	/** First page height in PDF points. */
	pageHeightPt: number;
};

const bookletSourcePdfAtom = atom<BookletSourcePdf | undefined>(undefined);

export const useBookletSourcePdfAtom = () => useAtom(bookletSourcePdfAtom);

export default bookletSourcePdfAtom;

import { atom, useAtom } from 'jotai';

/**
 * Default content height (mm) that fits A4 landscape (210 mm) minus 5 mm
 * outer bleed top and bottom → ~200 mm usable; use 190 for comfortable margin.
 */
export const DEFAULT_BOOKLET_CONTENT_HEIGHT_MM = 190;

const bookletContentHeightMmAtom = atom<number>(DEFAULT_BOOKLET_CONTENT_HEIGHT_MM);

export const useBookletContentHeightMmAtom = () => useAtom(bookletContentHeightMmAtom);

export default bookletContentHeightMmAtom;

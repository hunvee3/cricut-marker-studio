import { atom, useAtom } from 'jotai';

/** Signed gap mm: negative = overlap, 0 = touch, positive = separate. */
export const DEFAULT_BOOKLET_GAP_MM = 0;

const bookletGapMmAtom = atom<number>(DEFAULT_BOOKLET_GAP_MM);

export const useBookletGapMmAtom = () => useAtom(bookletGapMmAtom);

export default bookletGapMmAtom;

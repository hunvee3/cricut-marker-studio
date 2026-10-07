import { atom, useAtom } from 'jotai';

/** Cut rectangle in main-page PDF points (bottom-left origin). */
export type CutRectangle = {
	id: string;
	x: number;
	y: number;
	width: number;
	height: number;
};

const cutRegionsAtom = atom<CutRectangle[]>([]);

export const useCutRegionsAtom = () => useAtom(cutRegionsAtom);

export default cutRegionsAtom;

import { atom, useAtom } from 'jotai';

export const DEFAULT_MAIN_OPACITY = 1;

export const clampMainOpacity = (value: number): number =>
	Math.min(1, Math.max(0, value));

const mainOpacityAtom = atom<number>(DEFAULT_MAIN_OPACITY);

export const useMainOpacityAtom = () => useAtom(mainOpacityAtom);

export default mainOpacityAtom;

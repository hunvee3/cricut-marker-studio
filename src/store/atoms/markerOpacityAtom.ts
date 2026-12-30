import { atom, useAtom } from 'jotai';

export const DEFAULT_MARKER_OPACITY = 0.85;

export const clampMarkerOpacity = (value: number): number =>
	Math.min(1, Math.max(0, value));

const markerOpacityAtom = atom<number>(DEFAULT_MARKER_OPACITY);

export const useMarkerOpacityAtom = () => useAtom(markerOpacityAtom);

export default markerOpacityAtom;

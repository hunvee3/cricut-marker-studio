import { atom, useAtom } from 'jotai';
import type { QuarterTurn } from '../../helpers/quarterTurn';

const markerRotationAtom = atom<QuarterTurn>(0);

export const useMarkerRotationAtom = () => useAtom(markerRotationAtom);

export default markerRotationAtom;

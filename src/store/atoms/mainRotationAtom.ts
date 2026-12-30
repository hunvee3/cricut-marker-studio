import { atom, useAtom } from 'jotai';
import type { QuarterTurn } from '../../helpers/quarterTurn';

const mainRotationAtom = atom<QuarterTurn>(0);

export const useMainRotationAtom = () => useAtom(mainRotationAtom);

export default mainRotationAtom;

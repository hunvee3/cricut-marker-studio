import { atom, useAtom } from 'jotai';

/** Alignment delta in PDF points (1 arrow key = ±1). ↑ increases y. */
export type AlignmentDelta = { x: number; y: number };

const offsetAtom = atom<AlignmentDelta>({ x: 0, y: 0 });

export const useOffsetAtom = () => useAtom(offsetAtom);

export default offsetAtom;

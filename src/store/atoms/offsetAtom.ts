import { atom, useAtom } from "jotai";

const offsetAtom = atom<{x:number, y:number}>({ x: 0, y: 0 });

export const useOffsetAtom = () => useAtom(offsetAtom);

export default offsetAtom;
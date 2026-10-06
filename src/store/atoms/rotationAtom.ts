import { atom, useAtom } from "jotai";

const rotationAtom = atom<number>(0);

export const useRotationAtom = () => useAtom(rotationAtom);

export default rotationAtom;
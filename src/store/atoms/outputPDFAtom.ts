import { atom, useAtom } from 'jotai';


const outputPDFAtom = atom<string>();

export const useOutputPDFAtom = () => useAtom(outputPDFAtom);
export default outputPDFAtom;

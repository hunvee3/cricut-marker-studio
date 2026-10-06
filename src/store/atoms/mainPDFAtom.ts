import { atom, useAtom } from 'jotai';

export type MainPDF = { file: File; url: string } ;

const mainPDFAtom = atom<MainPDF>();

export const useMainPDFAtom = () => useAtom(mainPDFAtom);
export default mainPDFAtom;

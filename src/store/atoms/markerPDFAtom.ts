import { atom, useAtom } from 'jotai';

export type MarkerPDF = { file: File; url: string };

const markerPDFAtom = atom<MarkerPDF>();

export const useMarkerPDFAtom = () => useAtom(markerPDFAtom);
export default markerPDFAtom;

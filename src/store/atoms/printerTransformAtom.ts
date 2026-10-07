import { atom, useAtom } from 'jotai';

/** Printer compensation for one page group (odd or even). Units: mm / degrees. */
export type PageTransform = {
	offsetXMm: number;
	offsetYMm: number;
	rotationDeg: number;
	skewMm: number;
};

export type PrinterCompensationSettings = {
	odd: PageTransform;
	even: PageTransform;
};

export const zeroPageTransform = (): PageTransform => ({
	offsetXMm: 0,
	offsetYMm: 0,
	rotationDeg: 0,
	skewMm: 0,
});

export const defaultPrinterCompensation = (): PrinterCompensationSettings => ({
	odd: zeroPageTransform(),
	even: zeroPageTransform(),
});

const printerTransformAtom = atom<PrinterCompensationSettings>(
	defaultPrinterCompensation()
);

export const usePrinterTransformAtom = () => useAtom(printerTransformAtom);

export default printerTransformAtom;

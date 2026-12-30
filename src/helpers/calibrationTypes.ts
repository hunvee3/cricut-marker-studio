/** Duplex flip chosen before printing the calibration page. */
export type FlipStyle = 'long-edge' | 'short-edge' | 'refeed';

export type CalibrationPageSize = {
	widthPt: number;
	heightPt: number;
	widthMm: number;
	heightMm: number;
};
import { mmToPdfPoints } from './mmToPdfPoints';
import { rotatedPageSize, type QuarterTurn } from './quarterTurn';

export type A4Destination = {
	widthMm: 210 | 297;
	heightMm: 210 | 297;
	widthPts: number;
	heightPts: number;
	cropOverflow: boolean;
};

/**
 * Closest A4 orientation for a rotated main page.
 * Portrait when rotated height >= width; otherwise landscape.
 */
export const a4Destination = (rotated: {
	width: number;
	height: number;
}): A4Destination => {
	const portrait = rotated.height >= rotated.width;
	const widthMm = portrait ? 210 : 297;
	const heightMm = portrait ? 297 : 210;
	const widthPts = mmToPdfPoints(widthMm);
	const heightPts = mmToPdfPoints(heightMm);
	return {
		widthMm,
		heightMm,
		widthPts,
		heightPts,
		cropOverflow: rotated.width > widthPts + 0.01 || rotated.height > heightPts + 0.01,
	};
};

export type DestinationMainPage = {
	widthPts: number;
	heightPts: number;
	cropOverflow: boolean;
	usesA4: boolean;
};

/**
 * Destination page after applying main rotation.
 * 0°/180° keep the original page size. 90°/270° use closest A4.
 */
export const destinationMainPage = (
	mainSize: { width: number; height: number },
	mainRotation: QuarterTurn
): DestinationMainPage => {
	if (mainRotation === 90 || mainRotation === 270) {
		const a4 = a4Destination(rotatedPageSize(mainSize, mainRotation));
		return {
			widthPts: a4.widthPts,
			heightPts: a4.heightPts,
			cropOverflow: a4.cropOverflow,
			usesA4: true,
		};
	}
	return {
		widthPts: mainSize.width,
		heightPts: mainSize.height,
		cropOverflow: false,
		usesA4: false,
	};
};

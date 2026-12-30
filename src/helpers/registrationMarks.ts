import { mmToPdfPoints } from './mmToPdfPoints';

/** Inset from page edges to mark centers (mm). */
export const MARK_INSET_MM = 15;

/** Outer circle radius (mm) — thin ring, not a filled disk. */
export const MARK_RADIUS_MM = 4;

/** Half-length of each crosshair arm from center (mm); slightly past the circle. */
export const MARK_CROSS_HALF_MM = 8;

/** Solid center-dot radius (mm) — the intended measurement point. */
export const MARK_DOT_RADIUS_MM = 0.55;

/** Stroke width for ring and crosshair lines (mm). */
export const MARK_STROKE_MM = 0.35;

export type RegistrationMark = {
	id: string;
	row: number;
	col: number;
	/** mm from sheet left */
	xMm: number;
	/** mm from sheet top (Y-down) */
	yMm: number;
};

/**
 * Exactly nine marks in a 3×3 grid (ids M00…M22), shared by PDF draw + analysis.
 * Ideal center = intersection of crosshair / center of ring / center of dot.
 */
export const buildRegistrationMarks = (
	pageWidthMm: number,
	pageHeightMm: number
): RegistrationMark[] => {
	const inset = MARK_INSET_MM;
	const spanX = pageWidthMm - 2 * inset;
	const spanY = pageHeightMm - 2 * inset;
	const marks: RegistrationMark[] = [];
	for (let row = 0; row < 3; row++) {
		for (let col = 0; col < 3; col++) {
			const tX = col / 2;
			const tY = row / 2;
			marks.push({
				id: `M${row}${col}`,
				row,
				col,
				xMm: inset + tX * spanX,
				yMm: inset + tY * spanY,
			});
		}
	}
	return marks;
};

/** Top-left Y-down mm → PDF user space (origin bottom-left). */
export const markCenterPdfPoints = (
	mark: Pick<RegistrationMark, 'xMm' | 'yMm'>,
	pageHeightMm: number
): { x: number; y: number } => ({
	x: mmToPdfPoints(mark.xMm),
	y: mmToPdfPoints(pageHeightMm - mark.yMm),
});

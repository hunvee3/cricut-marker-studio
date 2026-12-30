export type QuarterTurn = 0 | 90 | 180 | 270;

export const QUARTER_TURNS: QuarterTurn[] = [0, 90, 180, 270];

export const isQuarterTurn = (value: number): value is QuarterTurn =>
	value === 0 || value === 90 || value === 180 || value === 270;

/** Snap any finite degree value to the nearest quarter turn. Default 0. */
export const normalizeQuarterTurn = (value: unknown): QuarterTurn => {
	if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
	const wrapped = ((value % 360) + 360) % 360;
	const snapped = (Math.round(wrapped / 90) * 90) % 360;
	return isQuarterTurn(snapped) ? snapped : 0;
};

export const addQuarterTurn = (current: QuarterTurn, delta: 90 | -90): QuarterTurn =>
	normalizeQuarterTurn(current + delta);

export const rotatedPageSize = (
	size: { width: number; height: number },
	turn: QuarterTurn
): { width: number; height: number } =>
	turn === 90 || turn === 270
		? { width: size.height, height: size.width }
		: { width: size.width, height: size.height };

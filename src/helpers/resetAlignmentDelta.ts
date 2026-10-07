import type { AlignmentDelta } from '../store/atoms/offsetAtom';

export const ZERO_ALIGNMENT_DELTA: AlignmentDelta = { x: 0, y: 0 };

export const resetAlignmentDelta = (): AlignmentDelta => ({
	...ZERO_ALIGNMENT_DELTA,
});

export default resetAlignmentDelta;

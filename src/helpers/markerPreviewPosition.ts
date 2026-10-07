export type AlignmentDelta = { x: number; y: number };

/**
 * CSS position (PDF points, before displayScale) for the marker layer.
 * Delta 0 pins the marker’s top-left to the main page’s top-left.
 * Delta is pdf-lib space (↑ increases y). CSS Y is top-down, so visual ↑
 * decreases `top`.
 */
export const computeMarkerPreviewOffsetPts = (
	delta: AlignmentDelta
): { left: number; top: number } => ({
	left: delta.x,
	top: -delta.y,
});

export default computeMarkerPreviewOffsetPts;

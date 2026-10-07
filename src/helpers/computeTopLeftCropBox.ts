export type PageSize = {
	width: number;
	height: number;
};

export type TopLeftCropBox = {
	left: number;
	right: number;
	bottom: number;
	top: number;
};

/**
 * Computes a pdf-lib bounding box for a visual top-left crop of `marker`
 * matching `main` page size. Returns null when the marker already fits.
 *
 * PDF user space is bottom-left origin; this box still keeps the visual
 * top-left of the marker page (top = marker.height, bottom = marker.height - main.height).
 */
export const computeTopLeftCropBox = (
	main: PageSize,
	marker: PageSize
): TopLeftCropBox | null => {
	if (marker.width <= main.width && marker.height <= main.height) {
		return null;
	}

	const left = 0;
	const right = Math.min(main.width, marker.width);
	const top = marker.height;
	const bottom = Math.max(0, marker.height - main.height);

	return {
		left,
		right: Math.min(right, marker.width),
		bottom: Math.min(bottom, marker.height),
		top: Math.min(top, marker.height),
	};
};

export default computeTopLeftCropBox;

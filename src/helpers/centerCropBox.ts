export type CenterPlacement = {
	/** PDF points: left of the rotated content on the destination page. */
	x: number;
	/** PDF points: bottom of the rotated content on the destination page. */
	y: number;
	cropOverflow: boolean;
};

/**
 * Center `content` on `dest`. Overflow is cropped equally on opposite edges
 * by the destination page bounds. Smaller content stays centered with margin.
 */
export const centerPlacement = (
	content: { width: number; height: number },
	dest: { width: number; height: number }
): CenterPlacement => ({
	x: (dest.width - content.width) / 2,
	y: (dest.height - content.height) / 2,
	cropOverflow:
		content.width > dest.width + 0.01 || content.height > dest.height + 0.01,
});

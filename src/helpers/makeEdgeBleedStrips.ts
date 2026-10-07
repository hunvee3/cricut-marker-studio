export type EdgeBleedStrips = {
	/** Full page image data URL. */
	page: string;
	left?: string;
	right?: string;
	top?: string;
	bottom?: string;
	topLeft?: string;
	topRight?: string;
	bottomLeft?: string;
	bottomRight?: string;
};

export type EdgeBleedSides = {
	left?: boolean;
	right?: boolean;
	top?: boolean;
	bottom?: boolean;
};

/**
 * Sample 1px border columns/rows from a rendered page canvas and export
 * stretchable strip images for preview bleed (perpendicular edge extension).
 */
export const makeEdgeBleedStrips = (
	canvas: HTMLCanvasElement,
	sides: EdgeBleedSides
): EdgeBleedStrips => {
	const w = canvas.width;
	const h = canvas.height;
	const page = canvas.toDataURL('image/png');

	const slice = (
		sx: number,
		sy: number,
		sw: number,
		sh: number
	): string => {
		const c = document.createElement('canvas');
		c.width = Math.max(1, Math.round(sw));
		c.height = Math.max(1, Math.round(sh));
		const ctx = c.getContext('2d');
		if (!ctx) return page;
		ctx.drawImage(canvas, sx, sy, sw, sh, 0, 0, c.width, c.height);
		return c.toDataURL('image/png');
	};

	const result: EdgeBleedStrips = { page };

	if (sides.left) result.left = slice(0, 0, 1, h);
	if (sides.right) result.right = slice(w - 1, 0, 1, h);
	if (sides.top) result.top = slice(0, 0, w, 1);
	if (sides.bottom) result.bottom = slice(0, h - 1, w, 1);

	if (sides.left && sides.top) result.topLeft = slice(0, 0, 1, 1);
	if (sides.right && sides.top) result.topRight = slice(w - 1, 0, 1, 1);
	if (sides.left && sides.bottom) result.bottomLeft = slice(0, h - 1, 1, 1);
	if (sides.right && sides.bottom) result.bottomRight = slice(w - 1, h - 1, 1, 1);

	return result;
};

import { useEffect, useState, type RefObject } from 'react';

/**
 * Tracks an element's content width via ResizeObserver (for fitting previews).
 * Pass `observeKey` so the observer rebinds when the measured node remounts
 * (e.g. empty state → preview stage).
 */
export const useElementWidth = (
	ref: RefObject<HTMLElement | null>,
	observeKey?: unknown,
	fallback = 320
): number => {
	const [width, setWidth] = useState(fallback);

	useEffect(() => {
		const el = ref.current;
		if (!el) return;

		const update = () => {
			const next = el.clientWidth;
			if (next > 0) setWidth(next);
		};

		update();
		const ro = new ResizeObserver(update);
		ro.observe(el);
		return () => ro.disconnect();
	}, [ref, observeKey]);

	return width;
};

/**
 * Tracks an element's content width and height via ResizeObserver.
 * Pass `observeKey` so the observer rebinds when the measured node remounts.
 */
export const useElementSize = (
	ref: RefObject<HTMLElement | null>,
	observeKey?: unknown,
	fallback = { width: 320, height: 240 }
): { width: number; height: number } => {
	const [size, setSize] = useState(fallback);

	useEffect(() => {
		const el = ref.current;
		if (!el) return;

		const update = () => {
			const width = el.clientWidth;
			const height = el.clientHeight;
			if (width > 0 || height > 0) {
				setSize((prev) => ({
					width: width > 0 ? width : prev.width,
					height: height > 0 ? height : prev.height,
				}));
			}
		};

		update();
		const ro = new ResizeObserver(update);
		ro.observe(el);
		return () => ro.disconnect();
	}, [ref, observeKey]);

	return size;
};

export default useElementWidth;

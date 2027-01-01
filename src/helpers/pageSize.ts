import { mmToPdfPoints } from './mmToPdfPoints';

export type PageSize = 'A4' | 'A3';
export const DEFAULT_PAGE_SIZE: PageSize = 'A4';

const PAGE_DIMENSIONS_MM: Record<PageSize, { width: number; height: number }> = {
	A4: { width: 210, height: 297 },
	A3: { width: 297, height: 420 },
};

export function getPortraitPageMm(
	size: PageSize = DEFAULT_PAGE_SIZE
): { width: number; height: number } {
	const dims = PAGE_DIMENSIONS_MM[size];
	return { width: dims.width, height: dims.height };
}

export function getLandscapePageMm(
	size: PageSize = DEFAULT_PAGE_SIZE
): { width: number; height: number } {
	const dims = PAGE_DIMENSIONS_MM[size];
	return { width: dims.height, height: dims.width };
}

export function getPortraitPagePt(
	size: PageSize = DEFAULT_PAGE_SIZE
): { width: number; height: number } {
	const dims = getPortraitPageMm(size);
	return { width: mmToPdfPoints(dims.width), height: mmToPdfPoints(dims.height) };
}

export function getLandscapePagePt(
	size: PageSize = DEFAULT_PAGE_SIZE
): { width: number; height: number } {
	const dims = getLandscapePageMm(size);
	return { width: mmToPdfPoints(dims.width), height: mmToPdfPoints(dims.height) };
}

import { atom, useAtom } from 'jotai';

export const PREVIEW_ZOOM_MIN = 0.25;
export const PREVIEW_ZOOM_MAX = 4;
export const PREVIEW_ZOOM_STEP = 0.25;
export const DEFAULT_PREVIEW_ZOOM = 1;

export const clampPreviewZoom = (value: number): number =>
	Math.min(PREVIEW_ZOOM_MAX, Math.max(PREVIEW_ZOOM_MIN, value));

const previewZoomAtom = atom<number>(DEFAULT_PREVIEW_ZOOM);

export const usePreviewZoomAtom = () => useAtom(previewZoomAtom);

export default previewZoomAtom;

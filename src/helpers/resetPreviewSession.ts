import type { createStore } from 'jotai';
import mainRotationAtom from '../store/atoms/mainRotationAtom';
import markerRotationAtom from '../store/atoms/markerRotationAtom';
import previewZoomAtom, { DEFAULT_PREVIEW_ZOOM } from '../store/atoms/previewZoomAtom';
import markerOpacityAtom, {
	DEFAULT_MARKER_OPACITY,
} from '../store/atoms/markerOpacityAtom';
import mainOpacityAtom, { DEFAULT_MAIN_OPACITY } from '../store/atoms/mainOpacityAtom';

type Store = ReturnType<typeof createStore>;

export const resetDocumentRotations = (store: Store) => {
	store.set(mainRotationAtom, 0);
	store.set(markerRotationAtom, 0);
};

export const resetPreviewAids = (store: Store) => {
	store.set(previewZoomAtom, DEFAULT_PREVIEW_ZOOM);
	store.set(mainOpacityAtom, DEFAULT_MAIN_OPACITY);
	store.set(markerOpacityAtom, DEFAULT_MARKER_OPACITY);
};

export const resetPreviewSession = (store: Store) => {
	resetDocumentRotations(store);
	resetPreviewAids(store);
};

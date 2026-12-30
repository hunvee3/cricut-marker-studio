import type {
	CardDeckItem,
	CardImageAsset,
	DuplexMode,
} from '../cards/types';
import { normalizeCopies } from './cardDeckOps';

export type PairedCardFace = {
	itemId: string;
	copyIndex: number;
	front: CardImageAsset | null;
	back: CardImageAsset | null;
};

export type PairCardFacesResult = {
	faces: PairedCardFace[];
	frontCount: number;
	usesBacks: boolean;
};

export const normalizeDuplexMode = (mode: string): DuplexMode => {
	if (mode === 'single' || mode === 'same-back' || mode === 'different-backs') {
		return mode;
	}
	if (mode === 'n-fronts-one-back') return 'same-back';
	if (mode === 'one-front-n-backs') return 'different-backs';
	return 'same-back';
};

export const usesBackPages = (mode: DuplexMode): boolean => mode !== 'single';

export const modeUsesSharedBack = (mode: DuplexMode): boolean =>
	mode === 'same-back';

/** True when each deck item carries its own back image. */
export const modeUsesPerCardBacks = (mode: DuplexMode): boolean =>
	mode === 'different-backs';

/** Back image shown for a deck item in the current duplex mode. */
export const displayBackForItem = (
	item: CardDeckItem,
	mode: DuplexMode,
	sharedBack: CardImageAsset | null
): CardImageAsset | null => {
	if (mode === 'single') return null;
	if (mode === 'same-back') return sharedBack;
	return item.back;
};

const faceBack = (
	mode: DuplexMode,
	item: CardDeckItem,
	sharedBack: CardImageAsset | null
): CardImageAsset | null => displayBackForItem(item, mode, sharedBack);

/**
 * Expand the deck into printable faces for the current duplex mode.
 * Copies of 0 are skipped. Back alignment is left to a later feature.
 */
export const pairCardFaces = (
	deck: CardDeckItem[],
	mode: DuplexMode,
	sharedBack: CardImageAsset | null
): PairCardFacesResult => {
	const resolvedMode = normalizeDuplexMode(mode);
	const faces: PairedCardFace[] = [];

	for (const item of deck) {
		const copies = normalizeCopies(item.copies);
		if (copies === 0) continue;
		for (let copyIndex = 0; copyIndex < copies; copyIndex += 1) {
			faces.push({
				itemId: item.id,
				copyIndex,
				front: item.front,
				back: faceBack(resolvedMode, item, sharedBack),
			});
		}
	}

	return {
		faces,
		frontCount: faces.length,
		usesBacks: usesBackPages(resolvedMode),
	};
};

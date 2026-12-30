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

export const usesBackPages = (mode: DuplexMode): boolean => mode !== 'single';

export const modeUsesSharedBack = (mode: DuplexMode): boolean =>
	mode === 'same-back' ||
	mode === 'n-fronts-one-back' ||
	mode === 'different-backs' ||
	mode === 'one-front-n-backs';

const expandedItems = (deck: CardDeckItem[]): CardDeckItem[] =>
	deck.filter((item) => normalizeCopies(item.copies) > 0);

const repeatedFront = (deck: CardDeckItem[]): CardImageAsset | null => {
	const items = expandedItems(deck);
	const withFront = items.find((item) => item.front !== null);
	if (withFront) return withFront.front;
	return items[0]?.front ?? null;
};

const itemBack = (
	item: CardDeckItem,
	sharedBack: CardImageAsset | null
): CardImageAsset | null => item.back ?? sharedBack;

const faceBack = (
	mode: DuplexMode,
	item: CardDeckItem,
	sharedBack: CardImageAsset | null
): CardImageAsset | null => {
	if (mode === 'single') return null;
	if (mode === 'same-back' || mode === 'n-fronts-one-back') return sharedBack;
	return itemBack(item, sharedBack);
};

const faceFront = (
	mode: DuplexMode,
	item: CardDeckItem,
	sharedFront: CardImageAsset | null
): CardImageAsset | null =>
	mode === 'one-front-n-backs' ? sharedFront : item.front;

/**
 * Expand the deck into printable faces for the current duplex mode.
 * Copies of 0 are skipped. Back alignment is left to a later feature.
 */
export const pairCardFaces = (
	deck: CardDeckItem[],
	mode: DuplexMode,
	sharedBack: CardImageAsset | null
): PairCardFacesResult => {
	const sharedFront = mode === 'one-front-n-backs' ? repeatedFront(deck) : null;
	const faces: PairedCardFace[] = [];

	for (const item of deck) {
		const copies = normalizeCopies(item.copies);
		if (copies === 0) continue;
		for (let copyIndex = 0; copyIndex < copies; copyIndex += 1) {
			faces.push({
				itemId: item.id,
				copyIndex,
				front: faceFront(mode, item, sharedFront),
				back: faceBack(mode, item, sharedBack),
			});
		}
	}

	return {
		faces,
		frontCount: faces.length,
		usesBacks: usesBackPages(mode),
	};
};

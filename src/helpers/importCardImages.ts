import { createCardId } from '../cards/defaults';
import type {
	CardDeckItem,
	CardImageAsset,
	CardsLayoutSettings,
	DuplexMode,
} from '../cards/types';

export const CARD_IMAGE_ACCEPT =
	'image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp';

const CARD_IMAGE_MIME_TYPES = new Set([
	'image/png',
	'image/jpeg',
	'image/jpg',
	'image/webp',
]);

const CARD_IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'];

export type CardImageFilterResult = {
	accepted: File[];
	rejected: File[];
};

export type ImportCardBacksResult = {
	deck: CardDeckItem[];
	layout: CardsLayoutSettings;
	revokedUrls: string[];
	importedCount: number;
	unusedCount: number;
};

const fileExtension = (fileName: string): string => {
	const dot = fileName.lastIndexOf('.');
	return dot >= 0 ? fileName.slice(dot).toLowerCase() : '';
};

export const isSupportedCardImage = (file: File): boolean => {
	if (CARD_IMAGE_MIME_TYPES.has(file.type.toLowerCase())) return true;
	if (file.type) return false;
	return CARD_IMAGE_EXTENSIONS.includes(fileExtension(file.name));
};

export const filterCardImageFiles = (
	files: ArrayLike<File> | File[]
): CardImageFilterResult => {
	const accepted: File[] = [];
	const rejected: File[] = [];
	for (const file of Array.from(files)) {
		if (isSupportedCardImage(file)) accepted.push(file);
		else rejected.push(file);
	}
	return { accepted, rejected };
};

export const createCardImageAsset = (file: File): CardImageAsset => ({
	id: createCardId(),
	fileName: file.name,
	url: URL.createObjectURL(file),
	file,
});

const usesSharedBack = (mode: DuplexMode): boolean =>
	mode === 'same-back' || mode === 'n-fronts-one-back';

const createFrontItem = (file: File): CardDeckItem => ({
	id: createCardId(),
	front: createCardImageAsset(file),
	back: null,
	copies: 1,
});

const createBackOnlyItem = (file: File): CardDeckItem => ({
	id: createCardId(),
	front: null,
	back: createCardImageAsset(file),
	copies: 1,
});

/** Append one deck item per front image. Existing items stay in place. */
export const importCardFronts = (
	deck: CardDeckItem[],
	files: File[]
): CardDeckItem[] => [...deck, ...files.map(createFrontItem)];

const fillMissingItemBacks = (
	deck: CardDeckItem[],
	files: File[]
): { deck: CardDeckItem[]; used: number } => {
	if (files.length === 0) return { deck, used: 0 };
	let fileIndex = 0;
	const nextDeck = deck.map((item) => {
		if (item.back || fileIndex >= files.length) return item;
		const file = files[fileIndex];
		fileIndex += 1;
		return { ...item, back: createCardImageAsset(file) };
	});
	return { deck: nextDeck, used: fileIndex };
};

const assignBacksInOrder = (
	deck: CardDeckItem[],
	files: File[]
): { deck: CardDeckItem[]; revokedUrls: string[] } => {
	const revokedUrls: string[] = [];
	const nextDeck = deck.map((item, index) => {
		const file = files[index];
		if (!file) return item;
		if (item.back?.url) revokedUrls.push(item.back.url);
		return { ...item, back: createCardImageAsset(file) };
	});
	for (let index = deck.length; index < files.length; index += 1) {
		nextDeck.push(createBackOnlyItem(files[index]));
	}
	return { deck: nextDeck, revokedUrls };
};

/**
 * Apply dropped or picked back images according to the current duplex mode.
 * Callers must revoke every URL in `revokedUrls`.
 */
export const importCardBacks = (
	deck: CardDeckItem[],
	layout: CardsLayoutSettings,
	files: File[]
): ImportCardBacksResult => {
	if (files.length === 0) {
		return {
			deck,
			layout,
			revokedUrls: [],
			importedCount: 0,
			unusedCount: 0,
		};
	}

	if (usesSharedBack(layout.duplexMode)) {
		const revokedUrls: string[] = [];
		if (layout.sharedBack?.url) revokedUrls.push(layout.sharedBack.url);
		const sharedBack = createCardImageAsset(files[0]);
		const extras = files.slice(1);
		const filled = fillMissingItemBacks(deck, extras);
		return {
			deck: filled.deck,
			layout: { ...layout, sharedBack },
			revokedUrls,
			importedCount: 1 + filled.used,
			unusedCount: extras.length - filled.used,
		};
	}

	const assigned = assignBacksInOrder(deck, files);
	return {
		deck: assigned.deck,
		layout,
		revokedUrls: assigned.revokedUrls,
		importedCount: files.length,
		unusedCount: 0,
	};
};

export const revokeCardImageUrls = (urls: string[]): void => {
	for (const url of urls) URL.revokeObjectURL(url);
};

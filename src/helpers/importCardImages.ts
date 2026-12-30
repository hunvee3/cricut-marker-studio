import { createCardId } from '../cards/defaults';
import type {
	CardDeckItem,
	CardImageAsset,
	CardsLayoutSettings,
} from '../cards/types';
import { normalizeDuplexMode } from './pairCardFaces';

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

const copyCardImageAsset = (asset: CardImageAsset): CardImageAsset =>
	createCardImageAsset(asset.file);

const createFrontItem = (file: File): CardDeckItem => ({
	id: createCardId(),
	front: createCardImageAsset(file),
	back: null,
	copies: 1,
});

/** Append one deck item per front image. Existing items stay in place. */
export const importCardFronts = (
	deck: CardDeckItem[],
	files: File[]
): CardDeckItem[] => [...deck, ...files.map(createFrontItem)];

const urlUsedElsewhere = (
	deck: CardDeckItem[],
	url: string,
	skipItemId?: string
): boolean =>
	deck.some(
		(item) =>
			item.id !== skipItemId &&
			(item.front?.url === url || item.back?.url === url)
	);

/** Replace one card's front image. Callers must revoke every URL in `revokedUrls`. */
export const setCardFrontImage = (
	deck: CardDeckItem[],
	itemId: string,
	file: File
): { deck: CardDeckItem[]; revokedUrls: string[] } => {
	const revokedUrls: string[] = [];
	const nextDeck = deck.map((item) => {
		if (item.id !== itemId) return item;
		if (item.front?.url && !urlUsedElsewhere(deck, item.front.url, item.id)) {
			revokedUrls.push(item.front.url);
		}
		return { ...item, front: createCardImageAsset(file) };
	});
	return { deck: nextDeck, revokedUrls };
};

/** Replace one card's back image. Callers must revoke every URL in `revokedUrls`. */
export const setCardBackImage = (
	deck: CardDeckItem[],
	itemId: string,
	file: File
): { deck: CardDeckItem[]; revokedUrls: string[] } => {
	const revokedUrls: string[] = [];
	const nextDeck = deck.map((item) => {
		if (item.id !== itemId) return item;
		if (item.back?.url && !urlUsedElsewhere(deck, item.back.url, item.id)) {
			revokedUrls.push(item.back.url);
		}
		return { ...item, back: createCardImageAsset(file) };
	});
	return { deck: nextDeck, revokedUrls };
};

/**
 * Give every card its own copy of the shared back so Different backs can
 * keep the image that was already showing and replace it per card.
 * Callers must revoke every URL in `revokedUrls`.
 */
export const assignSharedBackToCards = (
	deck: CardDeckItem[],
	sharedBack: CardImageAsset | null
): { deck: CardDeckItem[]; revokedUrls: string[] } => {
	if (!sharedBack) return { deck, revokedUrls: [] };

	const nextDeck = deck.map((item) => ({
		...item,
		back: copyCardImageAsset(sharedBack),
	}));
	const keptUrls = new Set<string>([sharedBack.url]);
	for (const item of nextDeck) {
		if (item.front?.url) keptUrls.add(item.front.url);
		if (item.back?.url) keptUrls.add(item.back.url);
	}

	const revokedUrls: string[] = [];
	for (const item of deck) {
		const url = item.back?.url;
		if (!url || keptUrls.has(url) || revokedUrls.includes(url)) continue;
		revokedUrls.push(url);
		keptUrls.add(url);
	}

	return { deck: nextDeck, revokedUrls };
};

/**
 * Apply a shared back image. Extra files are ignored.
 * Callers must revoke every URL in `revokedUrls`.
 */
export const importCardBacks = (
	deck: CardDeckItem[],
	layout: CardsLayoutSettings,
	files: File[]
): ImportCardBacksResult => {
	const mode = normalizeDuplexMode(layout.duplexMode);
	if (files.length === 0 || mode !== 'same-back') {
		return {
			deck,
			layout,
			revokedUrls: [],
			importedCount: 0,
			unusedCount: files.length,
		};
	}

	const revokedUrls: string[] = [];
	if (layout.sharedBack?.url) revokedUrls.push(layout.sharedBack.url);
	const sharedBack = createCardImageAsset(files[0]);
	return {
		deck,
		layout: { ...layout, sharedBack },
		revokedUrls,
		importedCount: 1,
		unusedCount: Math.max(0, files.length - 1),
	};
};

export const revokeCardImageUrls = (urls: string[]): void => {
	for (const url of urls) URL.revokeObjectURL(url);
};

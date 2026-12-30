import { createCardId } from '../cards/defaults';
import type { CardDeckItem } from '../cards/types';

export type DeckMoveDirection = 'up' | 'down';

/** Copies are integers >= 0. Invalid values fall back to 1. */
export const normalizeCopies = (value: number): number => {
	if (!Number.isFinite(value)) return 1;
	return Math.max(0, Math.trunc(value));
};

export const createBlankCard = (): CardDeckItem => ({
	id: createCardId(),
	front: null,
	back: null,
	copies: 1,
});

const clampIndex = (index: number, length: number): number => {
	if (!Number.isFinite(index)) return length;
	return Math.min(length, Math.max(0, Math.trunc(index)));
};

const selectedInDeckOrder = (
	deck: CardDeckItem[],
	ids: readonly string[]
): CardDeckItem[] => {
	const idSet = new Set(ids);
	return deck.filter((item) => idSet.has(item.id));
};

export const addBlankCard = (deck: CardDeckItem[]): CardDeckItem[] => [
	...deck,
	createBlankCard(),
];

export const insertCard = (
	deck: CardDeckItem[],
	index: number,
	item: CardDeckItem
): CardDeckItem[] => {
	const at = clampIndex(index, deck.length);
	return [...deck.slice(0, at), item, ...deck.slice(at)];
};

export const insertBlankCard = (
	deck: CardDeckItem[],
	index: number
): CardDeckItem[] => insertCard(deck, index, createBlankCard());

export const cloneCards = (
	deck: CardDeckItem[],
	ids: readonly string[]
): { deck: CardDeckItem[]; clonedIds: string[] } => {
	const selected = selectedInDeckOrder(deck, ids);
	if (selected.length === 0) {
		return { deck, clonedIds: [] };
	}

	const clones = selected.map((item) => ({
		...item,
		id: createCardId(),
	}));

	let lastIndex = -1;
	const idSet = new Set(ids);
	deck.forEach((item, index) => {
		if (idSet.has(item.id)) lastIndex = index;
	});

	return {
		deck: [
			...deck.slice(0, lastIndex + 1),
			...clones,
			...deck.slice(lastIndex + 1),
		],
		clonedIds: clones.map((item) => item.id),
	};
};

export const setCardCopies = (
	deck: CardDeckItem[],
	id: string,
	copies: number
): CardDeckItem[] =>
	deck.map((item) =>
		item.id === id ? { ...item, copies: normalizeCopies(copies) } : item
	);

export const deleteCards = (
	deck: CardDeckItem[],
	ids: readonly string[]
): CardDeckItem[] => {
	const idSet = new Set(ids);
	return deck.filter((item) => !idSet.has(item.id));
};

export const moveSelected = (
	deck: CardDeckItem[],
	ids: readonly string[],
	direction: DeckMoveDirection
): CardDeckItem[] => {
	const selected = selectedInDeckOrder(deck, ids);
	if (selected.length === 0 || selected.length === deck.length) {
		return deck;
	}

	const idSet = new Set(selected.map((item) => item.id));
	const firstIndex = deck.findIndex((item) => idSet.has(item.id));
	const lastIndex = deck.reduce(
		(found, item, index) => (idSet.has(item.id) ? index : found),
		-1
	);

	if (direction === 'up') {
		if (firstIndex <= 0) return deck;
		const remaining = deck.filter((item) => !idSet.has(item.id));
		const insertAt = remaining.findIndex(
			(item) => item.id === deck[firstIndex - 1].id
		);
		return [
			...remaining.slice(0, insertAt),
			...selected,
			...remaining.slice(insertAt),
		];
	}

	if (lastIndex >= deck.length - 1) return deck;
	const remaining = deck.filter((item) => !idSet.has(item.id));
	const afterId = deck[lastIndex + 1].id;
	const insertAt = remaining.findIndex((item) => item.id === afterId) + 1;
	return [
		...remaining.slice(0, insertAt),
		...selected,
		...remaining.slice(insertAt),
	];
};

/**
 * Move selected items so the block starts at `targetIndex` in the original deck.
 * `targetIndex` is the drop slot before removal (0..deck.length).
 */
export const reorderCards = (
	deck: CardDeckItem[],
	ids: readonly string[],
	targetIndex: number
): CardDeckItem[] => {
	const selected = selectedInDeckOrder(deck, ids);
	if (selected.length === 0) return deck;

	const idSet = new Set(selected.map((item) => item.id));
	const remaining = deck.filter((item) => !idSet.has(item.id));
	const dropAt = clampIndex(targetIndex, deck.length);
	const removedBefore = deck
		.slice(0, dropAt)
		.filter((item) => idSet.has(item.id)).length;
	const insertAt = clampIndex(dropAt - removedBefore, remaining.length);

	return [
		...remaining.slice(0, insertAt),
		...selected,
		...remaining.slice(insertAt),
	];
};

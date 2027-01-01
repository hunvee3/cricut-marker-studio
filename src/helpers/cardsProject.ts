import { DEFAULT_CARDS_LAYOUT, createCardId } from '../cards/defaults';
import type {
	CardDeckItem,
	CardImageAsset,
	CardSizePreset,
	CardsLayoutSettings,
	CutMarkStyle,
	DuplexMode,
	LayoutMode,
} from '../cards/types';
import {
	clampBackAlignSettings,
} from './applyBackTransform';
import { normalizeCopies } from './cardDeckOps';
import { isCutMarkStyle, normalizeCutMarkColor } from './cardCutMarks';
import { DEFAULT_CUT_GRID_RADIUS_MM } from './cardCutGridSvg';
import {
	clampCardHeightMm,
	clampCardWidthMm,
	clampGridCount,
	finiteOr,
	nonNegativeMm,
	sizeForPreset,
} from './cardSizes';
import {
	normalizeBackgroundColor,
	normalizeCardBleedMode,
	normalizeCardImageFit,
	normalizeDuplexFlip,
} from './composeCardsSheets';
import {
	DEFAULT_ADVANCED_SLOTS,
	sanitizeAdvancedSlot,
	type CardsAdvancedSlot,
} from './computeCardsLayout';
import { normalizeDuplexMode } from './pairCardFaces';
import { normalizeQuarterTurn } from './quarterTurn';
import { arrayBufferBytes } from './arrayBufferBytes';

export type SerializedCardAsset = {
	id: string;
	fileName: string;
	mimeType: string;
	entry: string;
};

export type SerializedCardsProject = {
	layout: Omit<CardsLayoutSettings, 'sharedBack'> & {
		sharedBack: SerializedCardAsset | null;
	};
	advancedSlots: CardsAdvancedSlot[];
	deck: Array<{
		id: string;
		copies: number;
		front: SerializedCardAsset | null;
		back: SerializedCardAsset | null;
	}>;
};

export type CardsProjectArchive = {
	manifest: SerializedCardsProject;
	entries: Array<{ name: string; data: Uint8Array<ArrayBuffer> }>;
};

const LAYOUT_MODES: readonly LayoutMode[] = [
	'grid',
	'gutterfold',
	'stacked',
	'advanced',
];

const SIZE_PRESETS: readonly CardSizePreset[] = ['poker', 'euro', 'custom'];

const str = (value: unknown): string | null =>
	typeof value === 'string' && value.length > 0 ? value : null;

const fileExtension = (fileName: string): string => {
	const dot = fileName.lastIndexOf('.');
	return dot >= 0 ? fileName.slice(dot).toLowerCase() : '';
};

const mimeFromFile = (file: File): string => {
	if (file.type) return file.type;
	const ext = fileExtension(file.name);
	if (ext === '.png') return 'image/png';
	if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
	if (ext === '.webp') return 'image/webp';
	return 'application/octet-stream';
};

const entryNameFor = (asset: CardImageAsset): string => {
	const ext = fileExtension(asset.fileName) || fileExtension(asset.file.name);
	return `cards/${asset.id}${ext}`;
};

const serializeAsset = (asset: CardImageAsset | null): SerializedCardAsset | null => {
	if (!asset) return null;
	return {
		id: asset.id,
		fileName: asset.fileName || asset.file.name,
		mimeType: mimeFromFile(asset.file),
		entry: entryNameFor(asset),
	};
};

const collectAssets = (
	deck: readonly CardDeckItem[],
	sharedBack: CardImageAsset | null
): CardImageAsset[] => {
	const seen = new Set<string>();
	const assets: CardImageAsset[] = [];
	const add = (asset: CardImageAsset | null) => {
		if (!asset || seen.has(asset.id)) return;
		seen.add(asset.id);
		assets.push(asset);
	};
	add(sharedBack);
	for (const item of deck) {
		add(item.front);
		add(item.back);
	}
	return assets;
};

export const serializeCardsProject = (
	deck: readonly CardDeckItem[],
	layout: CardsLayoutSettings,
	advancedSlots: readonly CardsAdvancedSlot[]
): SerializedCardsProject => ({
	layout: {
		sizePreset: layout.sizePreset,
		cardWidthMm: layout.cardWidthMm,
		cardHeightMm: layout.cardHeightMm,
		imageFit: normalizeCardImageFit(layout.imageFit),
		cardRotation: normalizeQuarterTurn(layout.cardRotation),
		autoGrid: layout.autoGrid,
		rows: layout.rows,
		cols: layout.cols,
		bleedMm: layout.bleedMm,
		bleedMode: normalizeCardBleedMode(layout.bleedMode),
		marginMm: layout.marginMm,
		gapXMm: layout.gapXMm,
		gapYMm: layout.gapYMm,
		outerFrame: layout.outerFrame,
		backgroundColor: layout.backgroundColor,
		cutMarks: layout.cutMarks,
		cutMarkColor: normalizeCutMarkColor(layout.cutMarkColor),
		cutGridRadiusMm: normalizeCutGridRadiusMm(layout.cutGridRadiusMm),
		layoutMode: layout.layoutMode,
		duplexMode: layout.duplexMode,
		duplexFlip: normalizeDuplexFlip(layout.duplexFlip),
		sharedBack: serializeAsset(layout.sharedBack),
		backScale: layout.backScale,
		backRotationDeg: layout.backRotationDeg,
		backOffsetXMm: layout.backOffsetXMm,
		backOffsetYMm: layout.backOffsetYMm,
	},
	advancedSlots: advancedSlots.map((slot) => ({ ...slot })),
	deck: deck.map((item) => ({
		id: item.id,
		copies: item.copies,
		front: serializeAsset(item.front),
		back: serializeAsset(item.back),
	})),
});

export const buildCardsProjectArchive = async (
	deck: readonly CardDeckItem[],
	layout: CardsLayoutSettings,
	advancedSlots: readonly CardsAdvancedSlot[]
): Promise<CardsProjectArchive> => {
	const manifest = serializeCardsProject(deck, layout, advancedSlots);
	const entries = [];
	for (const asset of collectAssets(deck, layout.sharedBack)) {
		entries.push({
			name: entryNameFor(asset),
			data: arrayBufferBytes(new Uint8Array(await asset.file.arrayBuffer())),
		});
	}
	return { manifest, entries };
};

const parseAssetRef = (value: unknown): SerializedCardAsset | null => {
	if (!value || typeof value !== 'object') return null;
	const raw = value as Record<string, unknown>;
	const id = str(raw.id);
	const fileName = str(raw.fileName);
	const entry = str(raw.entry);
	if (!id || !fileName || !entry) return null;
	return {
		id,
		fileName,
		mimeType: str(raw.mimeType) ?? 'application/octet-stream',
		entry,
	};
};

const parseSizePreset = (value: unknown): CardSizePreset =>
	SIZE_PRESETS.includes(value as CardSizePreset)
		? (value as CardSizePreset)
		: DEFAULT_CARDS_LAYOUT.sizePreset;

const parseLayoutMode = (value: unknown): LayoutMode =>
	LAYOUT_MODES.includes(value as LayoutMode)
		? (value as LayoutMode)
		: DEFAULT_CARDS_LAYOUT.layoutMode;

const parseCutMarks = (value: unknown): CutMarkStyle =>
	typeof value === 'string' && isCutMarkStyle(value)
		? value
		: DEFAULT_CARDS_LAYOUT.cutMarks;

const normalizeCutGridRadiusMm = (value: unknown): number => {
	const radius = typeof value === 'number' ? value : Number(value);
	return Number.isFinite(radius) && radius >= 0
		? radius
		: DEFAULT_CUT_GRID_RADIUS_MM;
};

const parseDuplexMode = (value: unknown): DuplexMode =>
	typeof value === 'string'
		? normalizeDuplexMode(value)
		: DEFAULT_CARDS_LAYOUT.duplexMode;

export const parseCardsProject = (value: unknown): SerializedCardsProject | null => {
	if (value == null) return null;
	if (typeof value !== 'object') {
		throw new Error('Project cards data is invalid.');
	}
	const raw = value as Record<string, unknown>;
	const layoutRaw = (raw.layout ?? {}) as Record<string, unknown>;
	const sizePreset = parseSizePreset(layoutRaw.sizePreset);
	const size = sizeForPreset(
		sizePreset,
		finiteOr(Number(layoutRaw.cardWidthMm), DEFAULT_CARDS_LAYOUT.cardWidthMm),
		finiteOr(Number(layoutRaw.cardHeightMm), DEFAULT_CARDS_LAYOUT.cardHeightMm)
	);
	const align = clampBackAlignSettings({
		backScale: finiteOr(Number(layoutRaw.backScale), DEFAULT_CARDS_LAYOUT.backScale),
		backRotationDeg: finiteOr(
			Number(layoutRaw.backRotationDeg),
			DEFAULT_CARDS_LAYOUT.backRotationDeg
		),
		backOffsetXMm: finiteOr(
			Number(layoutRaw.backOffsetXMm),
			DEFAULT_CARDS_LAYOUT.backOffsetXMm
		),
		backOffsetYMm: finiteOr(
			Number(layoutRaw.backOffsetYMm),
			DEFAULT_CARDS_LAYOUT.backOffsetYMm
		),
	});
	const slotsRaw = Array.isArray(raw.advancedSlots) ? raw.advancedSlots : [];
	const advancedSlots =
		slotsRaw.length > 0
			? slotsRaw.map((slot, index) => {
					const item = (slot ?? {}) as Record<string, unknown>;
					const fallback =
						DEFAULT_ADVANCED_SLOTS[index] ?? DEFAULT_ADVANCED_SLOTS[0];
					return {
						id: str(item.id) ?? fallback.id,
						...sanitizeAdvancedSlot(
							{
								xMm: finiteOr(Number(item.xMm), fallback.xMm),
								yMm: finiteOr(Number(item.yMm), fallback.yMm),
								widthMm: finiteOr(Number(item.widthMm), fallback.widthMm),
								heightMm: finiteOr(Number(item.heightMm), fallback.heightMm),
							},
							fallback
						),
					};
				})
			: DEFAULT_ADVANCED_SLOTS.map((slot) => ({ ...slot }));

	const deckRaw = Array.isArray(raw.deck) ? raw.deck : [];
	return {
		layout: {
			sizePreset,
			cardWidthMm: clampCardWidthMm(size.widthMm),
			cardHeightMm: clampCardHeightMm(size.heightMm),
			imageFit: normalizeCardImageFit(layoutRaw.imageFit),
			cardRotation: normalizeQuarterTurn(layoutRaw.cardRotation),
			autoGrid: layoutRaw.autoGrid !== false,
			rows: clampGridCount(
				finiteOr(Number(layoutRaw.rows), DEFAULT_CARDS_LAYOUT.rows)
			),
			cols: clampGridCount(
				finiteOr(Number(layoutRaw.cols), DEFAULT_CARDS_LAYOUT.cols)
			),
			bleedMm: nonNegativeMm(
				finiteOr(Number(layoutRaw.bleedMm), DEFAULT_CARDS_LAYOUT.bleedMm)
			),
			bleedMode: normalizeCardBleedMode(layoutRaw.bleedMode),
			marginMm: nonNegativeMm(
				finiteOr(Number(layoutRaw.marginMm), DEFAULT_CARDS_LAYOUT.marginMm)
			),
			gapXMm: nonNegativeMm(
				finiteOr(Number(layoutRaw.gapXMm), DEFAULT_CARDS_LAYOUT.gapXMm)
			),
			gapYMm: nonNegativeMm(
				finiteOr(Number(layoutRaw.gapYMm), DEFAULT_CARDS_LAYOUT.gapYMm)
			),
			outerFrame: layoutRaw.outerFrame === true,
			backgroundColor: normalizeBackgroundColor(
				typeof layoutRaw.backgroundColor === 'string'
					? layoutRaw.backgroundColor
					: DEFAULT_CARDS_LAYOUT.backgroundColor
			),
			cutMarks: parseCutMarks(layoutRaw.cutMarks),
			cutMarkColor: normalizeCutMarkColor(layoutRaw.cutMarkColor),
			cutGridRadiusMm: normalizeCutGridRadiusMm(layoutRaw.cutGridRadiusMm),
			layoutMode: parseLayoutMode(layoutRaw.layoutMode),
			duplexMode: parseDuplexMode(layoutRaw.duplexMode),
			duplexFlip: normalizeDuplexFlip(layoutRaw.duplexFlip),
			sharedBack: parseAssetRef(layoutRaw.sharedBack),
			...align,
		},
		advancedSlots,
		deck: deckRaw.flatMap((item, index) => {
			if (!item || typeof item !== 'object') return [];
			const card = item as Record<string, unknown>;
			return [
				{
					id: str(card.id) ?? `card-restored-${index}`,
					copies: normalizeCopies(Number(card.copies)),
					front: parseAssetRef(card.front),
					back: parseAssetRef(card.back),
				},
			];
		}),
	};
};

const fileFromAsset = (
	ref: SerializedCardAsset,
	files: Map<string, Uint8Array>
): File => {
	const data = files.get(ref.entry);
	if (!data || data.length === 0) {
		throw new Error(`Project file is missing ${ref.entry}.`);
	}
	return new File([arrayBufferBytes(data)], ref.fileName, { type: ref.mimeType });
};

export const assertCardImageReadable = async (file: File, label: string) => {
	try {
		const bitmap = await createImageBitmap(file);
		bitmap.close();
	} catch (err) {
		throw new Error(
			err instanceof Error
				? `${label} inside the project is not a valid image: ${err.message}`
				: `${label} inside the project is not a valid image.`
		);
	}
};

const restoreAsset = (
	ref: SerializedCardAsset | null,
	files: Map<string, File>,
	urls: Map<string, string>
): CardImageAsset | null => {
	if (!ref) return null;
	const file = files.get(ref.entry);
	if (!file) {
		throw new Error(`Project file is missing ${ref.entry}.`);
	}
	let url = urls.get(ref.entry);
	if (!url) {
		url = URL.createObjectURL(file);
		urls.set(ref.entry, url);
	}
	return {
		id: ref.id || createCardId(),
		fileName: ref.fileName,
		url,
		file,
	};
};

export const collectCardAssetRefs = (
	cards: SerializedCardsProject
): SerializedCardAsset[] => {
	const seen = new Set<string>();
	const refs: SerializedCardAsset[] = [];
	const add = (ref: SerializedCardAsset | null) => {
		if (!ref || seen.has(ref.entry)) return;
		seen.add(ref.entry);
		refs.push(ref);
	};
	add(cards.layout.sharedBack);
	for (const item of cards.deck) {
		add(item.front);
		add(item.back);
	}
	return refs;
};

export const loadCardImageFiles = (
	cards: SerializedCardsProject,
	entries: Map<string, Uint8Array>
): Map<string, File> => {
	const files = new Map<string, File>();
	for (const ref of collectCardAssetRefs(cards)) {
		files.set(ref.entry, fileFromAsset(ref, entries));
	}
	return files;
};

export const restoreCardsProject = (
	cards: SerializedCardsProject,
	files: Map<string, File>
): {
	deck: CardDeckItem[];
	layout: CardsLayoutSettings;
	advancedSlots: CardsAdvancedSlot[];
} => {
	const urls = new Map<string, string>();
	return {
		deck: cards.deck.map((item) => ({
			id: item.id,
			copies: item.copies,
			front: restoreAsset(item.front, files, urls),
			back: restoreAsset(item.back, files, urls),
		})),
		layout: {
			...cards.layout,
			sharedBack: restoreAsset(cards.layout.sharedBack, files, urls),
		},
		advancedSlots: cards.advancedSlots.map((slot) => ({ ...slot })),
	};
};

export const revokeCardsProjectUrls = (
	deck: readonly CardDeckItem[],
	sharedBack: CardImageAsset | null
) => {
	const seen = new Set<string>();
	const revoke = (asset: CardImageAsset | null) => {
		if (!asset?.url || seen.has(asset.url)) return;
		seen.add(asset.url);
		URL.revokeObjectURL(asset.url);
	};
	revoke(sharedBack);
	for (const item of deck) {
		revoke(item.front);
		revoke(item.back);
	}
};

export const defaultCardsProjectState = (): {
	deck: CardDeckItem[];
	layout: CardsLayoutSettings;
	advancedSlots: CardsAdvancedSlot[];
} => ({
	deck: [],
	layout: { ...DEFAULT_CARDS_LAYOUT },
	advancedSlots: DEFAULT_ADVANCED_SLOTS.map((slot) => ({ ...slot })),
});

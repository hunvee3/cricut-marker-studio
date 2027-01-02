import type { BoardArtworkAsset, BoardCols, BoardRows, BoardSettings } from '../board/types';
import type { CardBleedMode, CardImageFit } from '../cards/types';
import { DEFAULT_BOARD_SETTINGS } from '../board/defaults';
import { arrayBufferBytes } from './arrayBufferBytes';

export type SerializedBoardArtwork = { id: string; fileName: string; mimeType: string; entry: string; widthPx?: number; heightPx?: number };
export type SerializedBoardProject = { settings: BoardSettings; artwork: SerializedBoardArtwork | null };

const BOARD_ROWS: readonly BoardRows[] = [1, 2];
const BOARD_COLS: readonly BoardCols[] = [1, 2, 3, 4, 5, 6];
const BOARD_ORIENTATIONS = ['portrait', 'landscape'] as const;
const BOARD_PAGE_MODES = ['single-cell', 'joined-pair'] as const;
const BOARD_SIZING_MODES = ['max-fit', 'custom'] as const;
const CARD_IMAGE_FITS = ['stretch', 'crop', 'fit'] as const;
const CARD_BLEED_MODES = ['scale', 'expand'] as const;

const oneOf = <T extends string | number>(value: unknown, allowed: readonly T[], fallback: T): T =>
	allowed.includes(value as T) ? (value as T) : fallback;

const getExtension = (fileName: string): string => {
	const dotIndex = fileName.lastIndexOf('.');
	if (dotIndex === -1) return '';
	return fileName.slice(dotIndex).toLowerCase();
};

const inferMimeType = (ext: string): string => {
	switch (ext) {
		case '.png':
			return 'image/png';
		case '.jpg':
		case '.jpeg':
			return 'image/jpeg';
		case '.webp':
			return 'image/webp';
		default:
			return 'application/octet-stream';
	}
};

const mimeFromArtwork = (artwork: BoardArtworkAsset, ext: string): string => {
	if (artwork.file.type) return artwork.file.type;
	return inferMimeType(ext);
};

const positiveFinite = (value: unknown): number | undefined =>
	typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : undefined;

const sanitizeSettings = (raw: unknown): BoardSettings => {
	if (!raw || typeof raw !== 'object') {
		return { ...DEFAULT_BOARD_SETTINGS };
	}

	const settings = raw as Record<string, unknown>;
	const defaults = DEFAULT_BOARD_SETTINGS;

	const rows = oneOf(settings.rows, BOARD_ROWS, defaults.rows);
	const cols = Number.isInteger(settings.cols)
		? oneOf(settings.cols, BOARD_COLS, defaults.cols)
		: defaults.cols;
	const orientation = oneOf(settings.orientation, BOARD_ORIENTATIONS, defaults.orientation);
	const pageMode = oneOf(settings.pageMode, BOARD_PAGE_MODES, defaults.pageMode);
	const sizingMode = oneOf(settings.sizingMode, BOARD_SIZING_MODES, defaults.sizingMode);
	const customWidthMm = typeof settings.customWidthMm === 'number' && Number.isFinite(settings.customWidthMm) && settings.customWidthMm > 0 ? settings.customWidthMm : defaults.customWidthMm;
	const customHeightMm = typeof settings.customHeightMm === 'number' && Number.isFinite(settings.customHeightMm) && settings.customHeightMm > 0 ? settings.customHeightMm : defaults.customHeightMm;
	const imageFit = oneOf(settings.imageFit, CARD_IMAGE_FITS, defaults.imageFit) as CardImageFit;
	const bleedMm = typeof settings.bleedMm === 'number' && Number.isFinite(settings.bleedMm) ? Math.max(0, settings.bleedMm) : defaults.bleedMm;
	const bleedMode = oneOf(settings.bleedMode, CARD_BLEED_MODES, defaults.bleedMode) as CardBleedMode;
	const marginMm = typeof settings.marginMm === 'number' && Number.isFinite(settings.marginMm) ? Math.max(0, settings.marginMm) : defaults.marginMm;
	const gutterMm = typeof settings.gutterMm === 'number' && Number.isFinite(settings.gutterMm) ? Math.max(0, settings.gutterMm) : defaults.gutterMm;
	const boardThicknessMm = typeof settings.boardThicknessMm === 'number' && Number.isFinite(settings.boardThicknessMm) && settings.boardThicknessMm > 0 ? settings.boardThicknessMm : defaults.boardThicknessMm;

	return {
		rows,
		cols,
		orientation,
		pageMode,
		sizingMode,
		customWidthMm,
		customHeightMm,
		imageFit,
		bleedMm,
		bleedMode,
		marginMm,
		gutterMm,
		boardThicknessMm,
	};
};

export const serializeBoardProject = (settings: BoardSettings, artwork: BoardArtworkAsset | null): SerializedBoardProject => {
	const sanitizedSettings = sanitizeSettings(settings);
	const serialized: SerializedBoardProject = { settings: sanitizedSettings, artwork: null };

	if (!artwork) return serialized;

	const fileName = artwork.fileName || artwork.file.name;
	const ext = getExtension(artwork.fileName) || getExtension(artwork.file.name);
	const entry = `board/${artwork.id}${ext}`;
	const mimeType = mimeFromArtwork(artwork, ext);

	const serializedArtwork: SerializedBoardArtwork = {
		id: artwork.id,
		fileName,
		mimeType,
		entry,
	};

	const widthPx = positiveFinite(artwork.widthPx);
	const heightPx = positiveFinite(artwork.heightPx);
	if (widthPx !== undefined) serializedArtwork.widthPx = widthPx;
	if (heightPx !== undefined) serializedArtwork.heightPx = heightPx;

	serialized.artwork = serializedArtwork;
	return serialized;
};

export const buildBoardProjectArchive = async (settings: BoardSettings, artwork: BoardArtworkAsset | null): Promise<{ manifest: SerializedBoardProject; entries: Array<{ name: string; data: Uint8Array<ArrayBuffer> }> }> => {
	const manifest = serializeBoardProject(settings, artwork);
	const entries: Array<{ name: string; data: Uint8Array<ArrayBuffer> }> = [];

	if (artwork && manifest.artwork) {
		const fileData = await artwork.file.arrayBuffer();
		const bytes = new Uint8Array(fileData);
		const bufferBytes = arrayBufferBytes(bytes);
		entries.push({ name: manifest.artwork.entry, data: bufferBytes });
	}

	return { manifest, entries };
};

export const parseBoardProject = (value: unknown): SerializedBoardProject | null => {
	if (value === null || value === undefined) return null;
	if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Project board data is invalid.');

	const raw = value as Record<string, unknown>;
	let settings: BoardSettings;
	let artwork: SerializedBoardArtwork | null;

	if (raw.settings && typeof raw.settings === 'object' && !Array.isArray(raw.settings)) {
		settings = sanitizeSettings(raw.settings);
	} else {
		settings = { ...DEFAULT_BOARD_SETTINGS };
	}

	if (raw.artwork && typeof raw.artwork === 'object' && !Array.isArray(raw.artwork)) {
		const artworkRaw = raw.artwork as Record<string, unknown>;
		const id = artworkRaw.id;
		const fileName = artworkRaw.fileName;
		const entry = artworkRaw.entry;

		if (!id || typeof id !== 'string' || !fileName || typeof fileName !== 'string' || !entry || typeof entry !== 'string') {
			return { settings, artwork: null };
		}

		let mimeType: string = 'application/octet-stream';
		if (artworkRaw.mimeType && typeof artworkRaw.mimeType === 'string' && artworkRaw.mimeType.length > 0) {
			mimeType = artworkRaw.mimeType;
		}

		const widthPx = positiveFinite(artworkRaw.widthPx);
		const heightPx = positiveFinite(artworkRaw.heightPx);

		artwork = { id, fileName, mimeType, entry };
		if (widthPx !== undefined) artwork.widthPx = widthPx;
		if (heightPx !== undefined) artwork.heightPx = heightPx;
	} else {
		artwork = null;
	}

	return { settings, artwork };
};

export const loadBoardArtworkFile = (board: SerializedBoardProject, entries: Map<string, Uint8Array>): File | null => {
	if (!board.artwork) return null;
	const data = entries.get(board.artwork.entry);
	if (!data || data.length === 0) throw new Error(`Project file is missing ${board.artwork.entry}.`);
	return new File([arrayBufferBytes(data)], board.artwork.fileName, { type: board.artwork.mimeType });
};

export const restoreBoardProject = (board: SerializedBoardProject | null | undefined, entries: Map<string, Uint8Array>): { settings: BoardSettings; artwork: BoardArtworkAsset | null } => {
	if (!board) return { settings: { ...DEFAULT_BOARD_SETTINGS }, artwork: null };

	if (!board.artwork) {
		return { settings: { ...board.settings }, artwork: null };
	}

	const file = loadBoardArtworkFile(board, entries);
	if (!file) return { settings: { ...board.settings }, artwork: null };

	const url = URL.createObjectURL(file);
	const restoredArtwork: BoardArtworkAsset = {
		id: board.artwork.id,
		fileName: board.artwork.fileName,
		url,
		file,
	};
	if (board.artwork.widthPx !== undefined) restoredArtwork.widthPx = board.artwork.widthPx;
	if (board.artwork.heightPx !== undefined) restoredArtwork.heightPx = board.artwork.heightPx;

	return { settings: { ...board.settings }, artwork: restoredArtwork };
};

export const revokeBoardArtwork = (artwork: BoardArtworkAsset | null | undefined): void => {
	if (artwork?.url) URL.revokeObjectURL(artwork.url);
};

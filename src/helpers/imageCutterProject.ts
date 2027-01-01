import {
	clampCutterPage,
	createDefaultCutterSession,
	cutterArchiveEntry,
	DEFAULT_CUTTER_SETTINGS,
	DEFAULT_CUTTER_DPI,
} from '../cards/imageCutterDefaults';
import type {
	CutterCell,
	CutterMimeType,
	CutterProjectState,
	CutterSettings,
	CutLine,
	ImageCutterSession,
} from '../cards/imageCutterTypes';
import { arrayBufferBytes } from './arrayBufferBytes';
import { restoreCutterSource } from './imageCutterSource';

const num = (value: unknown, fallback: number): number =>
	typeof value === 'number' && Number.isFinite(value) ? value : fallback;

const str = (value: unknown): string | null =>
	typeof value === 'string' && value.length > 0 ? value : null;

const parseMimeType = (value: unknown): CutterMimeType => {
	if (value === 'image/jpeg') return 'image/jpeg';
	if (value === 'application/pdf') return 'application/pdf';
	return 'image/png';
};

const parseSettings = (value: unknown): CutterSettings => {
	const raw = (value ?? {}) as Record<string, unknown>;
	const locked = raw.marginsLocked !== false;
	const top = Math.max(0, num(raw.marginTopMm, DEFAULT_CUTTER_SETTINGS.marginTopMm));
	return {
		cellWidthMm: Math.max(0.1, num(raw.cellWidthMm, DEFAULT_CUTTER_SETTINGS.cellWidthMm)),
		cellHeightMm: Math.max(0.1, num(raw.cellHeightMm, DEFAULT_CUTTER_SETTINGS.cellHeightMm)),
		gapXMm: Math.max(0, num(raw.gapXMm, DEFAULT_CUTTER_SETTINGS.gapXMm)),
		gapYMm: Math.max(0, num(raw.gapYMm, DEFAULT_CUTTER_SETTINGS.gapYMm)),
		marginTopMm: top,
		marginRightMm: locked
			? top
			: Math.max(0, num(raw.marginRightMm, DEFAULT_CUTTER_SETTINGS.marginRightMm)),
		marginBottomMm: locked
			? top
			: Math.max(0, num(raw.marginBottomMm, DEFAULT_CUTTER_SETTINGS.marginBottomMm)),
		marginLeftMm: locked
			? top
			: Math.max(0, num(raw.marginLeftMm, DEFAULT_CUTTER_SETTINGS.marginLeftMm)),
		marginsLocked: locked,
	};
};

const parseLine = (value: unknown): CutLine | null => {
	if (!value || typeof value !== 'object') return null;
	const raw = value as Record<string, unknown>;
	const id = str(raw.id);
	const orientation = raw.orientation === 'vertical' ? 'vertical' : 'horizontal';
	const kind =
		raw.kind === 'gap-edge' || raw.kind === 'added' ? raw.kind : 'cell-edge';
	if (!id) return null;
	return {
		id,
		orientation,
		positionPx: num(raw.positionPx, 0),
		kind,
	};
};

const parseCell = (value: unknown): CutterCell | null => {
	if (!value || typeof value !== 'object') return null;
	const raw = value as Record<string, unknown>;
	const widthPx = num(raw.widthPx, 0);
	const heightPx = num(raw.heightPx, 0);
	if (widthPx < 1 || heightPx < 1) return null;
	return {
		row: Math.max(1, Math.round(num(raw.row, 1))),
		col: Math.max(1, Math.round(num(raw.col, 1))),
		xPx: num(raw.xPx, 0),
		yPx: num(raw.yPx, 0),
		widthPx,
		heightPx,
	};
};

export const parseCutterProject = (value: unknown): CutterProjectState | null => {
	if (!value || typeof value !== 'object') return null;
	const raw = value as Record<string, unknown>;
	const sourceRaw = raw.source;
	let source: CutterProjectState['source'] = null;
	if (sourceRaw && typeof sourceRaw === 'object') {
		const item = sourceRaw as Record<string, unknown>;
		const fileName = str(item.fileName);
		const entry = str(item.entry);
		const mimeType = parseMimeType(item.mimeType);
		if (fileName && entry) {
			source = {
				fileName,
				mimeType,
				entry,
				previewPage: Math.max(1, Math.round(num(item.previewPage, 1))),
				cutFrom: Math.max(1, Math.round(num(item.cutFrom, 1))),
				cutTo: Math.max(1, Math.round(num(item.cutTo, 1))),
				...(typeof item.dpi === 'number' && Number.isFinite(item.dpi) && item.dpi > 0 ? { dpi: item.dpi } : {}),
			};
		}
	}
	return {
		settings: parseSettings(raw.settings),
		lines: Array.isArray(raw.lines)
			? raw.lines.flatMap((line) => {
					const parsed = parseLine(line);
					return parsed ? [parsed] : [];
				})
			: [],
		cells: Array.isArray(raw.cells)
			? raw.cells.flatMap((cell) => {
					const parsed = parseCell(cell);
					return parsed ? [parsed] : [];
				})
			: [],
		source,
	};
};

export const serializeCutterProject = (
	session: ImageCutterSession
): CutterProjectState => ({
	settings: { ...session.settings },
	lines: session.lines.map((line) => ({ ...line })),
	cells: session.cells.map((cell) => ({ ...cell })),
	source: session.source
		? {
				fileName: session.source.fileName,
				mimeType: session.source.mimeType,
				entry: cutterArchiveEntry(session.source.mimeType),
				previewPage: session.source.previewPage,
				cutFrom: session.source.cutFrom,
				cutTo: session.source.cutTo,
				...(session.source.mimeType === 'application/pdf' && session.source.dpi !== DEFAULT_CUTTER_DPI ? { dpi: session.source.dpi } : {}),
			}
		: null,
});

export const buildCutterArchiveEntry = async (
	session: ImageCutterSession
): Promise<{ name: string; data: Uint8Array } | null> => {
	if (!session.source) return null;
	return {
		name: cutterArchiveEntry(session.source.mimeType),
		data: arrayBufferBytes(new Uint8Array(await session.source.file.arrayBuffer())),
	};
};

export const restoreCutterSession = async (
	saved: CutterProjectState | null,
	entries: Map<string, Uint8Array>,
	fallbackDpi: number = DEFAULT_CUTTER_DPI
): Promise<ImageCutterSession> => {
	if (!saved) return createDefaultCutterSession();
	const session: ImageCutterSession = {
		source: null,
		settings: { ...saved.settings },
		lines: saved.lines.map((line) => ({ ...line })),
		cells: saved.cells.map((cell) => ({ ...cell })),
		pieces: [],
	};
	if (!saved.source) {
		session.lines = [];
		session.cells = [];
		return session;
	}
	const bytes = entries.get(saved.source.entry);
	if (!bytes || bytes.length === 0) {
		session.lines = [];
		session.cells = [];
		return session;
	}
	const file = new File([arrayBufferBytes(bytes)], saved.source.fileName, {
		type: saved.source.mimeType,
	});
	session.source = await restoreCutterSource(file, saved.source.mimeType, {
		previewPage: clampCutterPage(saved.source.previewPage, Number.MAX_SAFE_INTEGER),
		cutFrom: saved.source.cutFrom,
		cutTo: saved.source.cutTo,
	}, fallbackDpi);
	if (session.source.mimeType === 'application/pdf') {
		const restored = session.source;
		const savedDpi = saved.source.dpi ?? DEFAULT_CUTTER_DPI;
		if (savedDpi !== restored.dpi) {
			const ratio = restored.dpi / savedDpi;
			const clamp = (value: number, max: number) => Math.min(max, Math.max(0, Math.round(value)));
			session.lines = session.lines.map((line) => ({
				...line,
				positionPx: clamp(line.positionPx * ratio, line.orientation === 'horizontal' ? restored.pixelHeight : restored.pixelWidth),
			}));
			session.cells = session.cells.map((cell) => {
				const x = clamp(cell.xPx * ratio, restored.pixelWidth);
				const y = clamp(cell.yPx * ratio, restored.pixelHeight);
				const right = clamp((cell.xPx + cell.widthPx) * ratio, restored.pixelWidth);
				const bottom = clamp((cell.yPx + cell.heightPx) * ratio, restored.pixelHeight);
				return { ...cell, xPx: x, yPx: y, widthPx: right - x, heightPx: bottom - y };
			});
		}
	}
	return session;
};

export const revokeCutterSession = (session: ImageCutterSession): void => {
	if (session.source?.url) URL.revokeObjectURL(session.source.url);
};

import type { createStore } from 'jotai';
import mainPDFAtom from '../store/atoms/mainPDFAtom';
import markerPDFAtom from '../store/atoms/markerPDFAtom';
import bookletSourcePdfAtom from '../store/atoms/bookletSourcePdfAtom';
import offsetAtom, { type AlignmentDelta } from '../store/atoms/offsetAtom';
import mainRotationAtom from '../store/atoms/mainRotationAtom';
import markerRotationAtom from '../store/atoms/markerRotationAtom';
import enableCutAtom from '../store/atoms/enableCutAtom';
import cutRegionsAtom, { type CutRectangle } from '../store/atoms/cutRegionsAtom';
import printerTransformAtom, {
	defaultPrinterCompensation,
	type PrinterCompensationSettings,
	type PageTransform,
} from '../store/atoms/printerTransformAtom';
import bookletGapMmAtom, { DEFAULT_BOOKLET_GAP_MM } from '../store/atoms/bookletGapMmAtom';
import bookletContentHeightMmAtom, {
	DEFAULT_BOOKLET_CONTENT_HEIGHT_MM,
} from '../store/atoms/bookletContentHeightMmAtom';
import previewZoomAtom, {
	clampPreviewZoom,
	DEFAULT_PREVIEW_ZOOM,
} from '../store/atoms/previewZoomAtom';
import mainOpacityAtom, {
	clampMainOpacity,
	DEFAULT_MAIN_OPACITY,
} from '../store/atoms/mainOpacityAtom';
import markerOpacityAtom, {
	clampMarkerOpacity,
	DEFAULT_MARKER_OPACITY,
} from '../store/atoms/markerOpacityAtom';
import calibrationFlipAtom, {
	DEFAULT_CALIBRATION_FLIP,
	normalizeCalibrationFlip,
} from '../store/atoms/calibrationFlipAtom';
import type { FlipStyle } from './calibrationTypes';
import outputPDFAtom from '../store/atoms/outputPDFAtom';
import {
	activeTabAtom,
	documentPathsAtom,
	projectMetaAtom,
	DEFAULT_PROJECT_NAME,
	untitledProjectName,
	type DocumentPaths,
	type WorkspaceTab,
} from '../store/atoms/projectAtoms';
import { loadBookletSourceMeta } from './loadBookletSourceMeta';
import { resetPreviewSession } from './resetPreviewSession';
import { looksLikeCmsprojArchive, packCmsproj, unpackCmsproj } from './projectArchive';
import { unzip } from './projectZip';
import { arrayBufferBytes } from './arrayBufferBytes';
import { isQuarterTurn, type QuarterTurn } from './quarterTurn';
import cardsDeckAtom from '../store/atoms/cardsDeckAtom';
import cardsLayoutAtom from '../store/atoms/cardsLayoutAtom';
import cardsAdvancedSlotsAtom from '../store/atoms/cardsAdvancedSlotsAtom';
import cardsSelectionAtom from '../store/atoms/cardsSelectionAtom';
import {
	assertCardImageReadable,
	buildCardsProjectArchive,
	collectCardAssetRefs,
	defaultCardsProjectState,
	loadCardImageFiles,
	parseCardsProject,
	restoreCardsProject,
	revokeCardsProjectUrls,
	type SerializedCardsProject,
} from './cardsProject';
import imageCutterAtom from '../store/atoms/imageCutterAtom';
import { createDefaultCutterSession } from '../cards/imageCutterDefaults';
import type { CutterProjectState } from '../cards/imageCutterTypes';
import { targetDpiAtom } from '../store/atoms/preferencesAtom';
import {
	buildCutterArchiveEntry,
	parseCutterProject,
	restoreCutterSession,
	revokeCutterSession,
	serializeCutterProject,
} from './imageCutterProject';
import { boardSettingsAtom, boardArtworkAtom } from '../store/atoms/boardAtom';
import {
	DEFAULT_BOARD_SETTINGS,
	DEFAULT_BOARD_ARTWORK,
} from '../board/defaults';
import type { SerializedBoardProject } from './boardProject';
import {
	buildBoardProjectArchive,
	parseBoardProject,
	loadBoardArtworkFile,
	restoreBoardProject,
	revokeBoardArtwork,
} from './boardProject';

type Store = ReturnType<typeof createStore>;

export const PROJECT_FORMAT = 'cricut-marker-studio-project';
export const PROJECT_VERSION = 2;
export const PROJECT_VERSION_V1 = 1;
export const PROJECT_EXTENSION = '.cmsproj';

export type ProjectSettings = {
	offset: AlignmentDelta;
	mainRotation: QuarterTurn;
	markerRotation: QuarterTurn;
	enableCut: boolean;
	cutRegions: CutRectangle[];
	printerCompensation: PrinterCompensationSettings;
	bookletGapMm: number;
	bookletContentHeightMm: number;
	mainOpacity: number;
	markerOpacity: number;
	previewZoom: number;
	calibrationFlip: FlipStyle;
};

export type ProjectFileV1 = {
	format: typeof PROJECT_FORMAT;
	version: 1;
	name: string;
	savedAt: string;
	activeTab: WorkspaceTab;
	documents: DocumentPaths;
	settings: ProjectSettings & { rotation: number };
};

export type ProjectDocumentRef = { fileName: string } | null;

export type ProjectFileV2 = {
	format: typeof PROJECT_FORMAT;
	version: 2;
	name: string;
	savedAt: string;
	activeTab: WorkspaceTab;
	documents: {
		main: ProjectDocumentRef;
		marker: ProjectDocumentRef;
		booklet: ProjectDocumentRef;
	};
	settings: ProjectSettings;
	cards?: SerializedCardsProject | null;
	cutter?: CutterProjectState | null;
	board?: SerializedBoardProject | null;
};

export type OpenedProject = {
	kind: 'v1' | 'v2';
	name: string;
	savedAt: string;
	activeTab: WorkspaceTab;
	settings: ProjectSettings;
	v1Documents?: DocumentPaths;
	files: {
		main?: File;
		marker?: File;
		booklet?: File;
	};
	cards: SerializedCardsProject | null;
	cardFiles: Map<string, File>;
	cutter: CutterProjectState | null;
	cutterEntries: Map<string, Uint8Array>;
	board?: SerializedBoardProject | null;
	boardEntries?: Map<string, Uint8Array>;
};

const num = (v: unknown, fallback: number): number =>
	typeof v === 'number' && Number.isFinite(v) ? v : fallback;

const str = (v: unknown): string | null => (typeof v === 'string' && v.length > 0 ? v : null);

const parseTransform = (v: unknown): PageTransform => {
	const o = (v ?? {}) as Record<string, unknown>;
	return {
		offsetXMm: num(o.offsetXMm, 0),
		offsetYMm: num(o.offsetYMm, 0),
		rotationDeg: num(o.rotationDeg, 0),
		skewMm: num(o.skewMm, 0),
	};
};

const parseCutRegions = (regions: unknown): CutRectangle[] => {
	const list = Array.isArray(regions) ? regions : [];
	return list.flatMap((r, i): CutRectangle[] => {
		const c = r as Record<string, unknown>;
		if (!c || typeof c !== 'object') return [];
		return [
			{
				id: str(c.id) ?? `cut-${i}`,
				x: num(c.x, 0),
				y: num(c.y, 0),
				width: num(c.width, 0),
				height: num(c.height, 0),
			},
		];
	});
};

const parseSettings = (
	s: Record<string, unknown>,
	legacyRotation: boolean
): ProjectSettings => {
	const off = (s.offset ?? {}) as Record<string, unknown>;
	const pc = (s.printerCompensation ?? {}) as Record<string, unknown>;
	const legacy = num(s.rotation, 0);
	const markerFromLegacy: QuarterTurn = isQuarterTurn(legacy) ? legacy : 0;
	return {
		offset: { x: num(off.x, 0), y: num(off.y, 0) },
		mainRotation: isQuarterTurn(num(s.mainRotation, 0))
			? (num(s.mainRotation, 0) as QuarterTurn)
			: 0,
		markerRotation: legacyRotation
			? markerFromLegacy
			: isQuarterTurn(num(s.markerRotation, 0))
				? (num(s.markerRotation, 0) as QuarterTurn)
				: 0,
		enableCut: s.enableCut === true,
		cutRegions: parseCutRegions(s.cutRegions),
		printerCompensation: {
			odd: parseTransform(pc.odd),
			even: parseTransform(pc.even),
		},
		bookletGapMm: num(s.bookletGapMm, DEFAULT_BOOKLET_GAP_MM),
		bookletContentHeightMm: num(
			s.bookletContentHeightMm,
			DEFAULT_BOOKLET_CONTENT_HEIGHT_MM
		),
		mainOpacity: clampMainOpacity(num(s.mainOpacity, DEFAULT_MAIN_OPACITY)),
		markerOpacity: clampMarkerOpacity(
			num(s.markerOpacity, DEFAULT_MARKER_OPACITY)
		),
		previewZoom: clampPreviewZoom(num(s.previewZoom, DEFAULT_PREVIEW_ZOOM)),
		calibrationFlip: normalizeCalibrationFlip(s.calibrationFlip),
	};
};

const fileFromBytes = (bytes: Uint8Array, fileName: string): File =>
	new File([arrayBufferBytes(bytes)], fileName, { type: 'application/pdf' });

const bytesFromFile = async (file: File): Promise<Uint8Array> =>
	new Uint8Array(await file.arrayBuffer());

export const buildProjectV2 = (store: Store): ProjectFileV2 => {
	const main = store.get(mainPDFAtom);
	const marker = store.get(markerPDFAtom);
	const booklet = store.get(bookletSourcePdfAtom);
	return {
		format: PROJECT_FORMAT,
		version: 2,
		name: store.get(projectMetaAtom).name.trim() || untitledProjectName(),
		savedAt: new Date().toISOString(),
		activeTab: store.get(activeTabAtom),
		documents: {
			main: main ? { fileName: main.file.name } : null,
			marker: marker ? { fileName: marker.file.name } : null,
			booklet: booklet ? { fileName: booklet.file.name } : null,
		},
		settings: {
			offset: { ...store.get(offsetAtom) },
			mainRotation: store.get(mainRotationAtom),
			markerRotation: store.get(markerRotationAtom),
			enableCut: store.get(enableCutAtom),
			cutRegions: store.get(cutRegionsAtom).map((r) => ({ ...r })),
			printerCompensation: structuredClone(store.get(printerTransformAtom)),
			bookletGapMm: store.get(bookletGapMmAtom),
			bookletContentHeightMm: store.get(bookletContentHeightMmAtom),
			mainOpacity: store.get(mainOpacityAtom),
			markerOpacity: store.get(markerOpacityAtom),
			previewZoom: store.get(previewZoomAtom),
			calibrationFlip: store.get(calibrationFlipAtom),
		},
	};
};

/** Build a self-contained compressed .cmsproj with PDFs, Cards layout, and card images. */
export const buildProjectBytes = async (store: Store): Promise<Uint8Array> => {
	const cardsArchive = await buildCardsProjectArchive(
		store.get(cardsDeckAtom),
		store.get(cardsLayoutAtom),
		store.get(cardsAdvancedSlotsAtom)
	);
	const cutterSession = store.get(imageCutterAtom);
	const boardArchive = await buildBoardProjectArchive(
		store.get(boardSettingsAtom),
		store.get(boardArtworkAtom)
	);
	const project = {
		...buildProjectV2(store),
		cards: cardsArchive.manifest,
		cutter: serializeCutterProject(cutterSession),
		board: boardArchive.manifest,
	};
	const entries = [
		{
			name: 'project.json',
			data: new TextEncoder().encode(JSON.stringify(project, null, 2)),
		},
	];
	const main = store.get(mainPDFAtom);
	const marker = store.get(markerPDFAtom);
	const booklet = store.get(bookletSourcePdfAtom);
	if (main) {
		entries.push({ name: 'main.pdf', data: arrayBufferBytes(await bytesFromFile(main.file)) });
	}
	if (marker) {
		entries.push({
			name: 'marker.pdf',
			data: arrayBufferBytes(await bytesFromFile(marker.file)),
		});
	}
	if (booklet) {
		entries.push({
			name: 'booklet.pdf',
			data: arrayBufferBytes(await bytesFromFile(booklet.file)),
		});
	}
	entries.push(...cardsArchive.entries);
	const cutterEntry = await buildCutterArchiveEntry(cutterSession);
	if (cutterEntry) {
		entries.push({ name: cutterEntry.name, data: arrayBufferBytes(cutterEntry.data) });
	}
	entries.push(...boardArchive.entries);
	return packCmsproj(entries);
};

const parseJsonObject = (text: string): Record<string, unknown> => {
	let raw: unknown;
	try {
		raw = JSON.parse(text);
	} catch {
		throw new Error('Not a valid project file (invalid JSON).');
	}
	const o = raw as Record<string, unknown> | null;
	if (!o || o.format !== PROJECT_FORMAT) {
		throw new Error('Not a PNP Studio project file.');
	}
	return o;
};

const parseV1 = (text: string): OpenedProject => {
	const o = parseJsonObject(text);
	if (typeof o.version === 'number' && o.version > PROJECT_VERSION) {
		throw new Error('This project was saved by a newer version of the app.');
	}
	const docs = (o.documents ?? {}) as Record<string, unknown>;
	const s = (o.settings ?? {}) as Record<string, unknown>;
	return {
		kind: 'v1',
		name: str(o.name) ?? DEFAULT_PROJECT_NAME,
		savedAt: str(o.savedAt) ?? '',
		activeTab:
			o.activeTab === 'booklet' || o.activeTab === 'cards' || o.activeTab === 'board' ? o.activeTab : 'markers',
		v1Documents: {
			main: str(docs.main),
			marker: str(docs.marker),
			booklet: str(docs.booklet),
		},
		settings: parseSettings(s, true),
		files: {},
		cards: null,
		cardFiles: new Map(),
		cutter: null,
		cutterEntries: new Map(),
	};
};

const parseV2Manifest = (text: string): ProjectFileV2 => {
	const o = parseJsonObject(text);
	if (typeof o.version === 'number' && o.version > PROJECT_VERSION) {
		throw new Error('This project was saved by a newer version of the app.');
	}
	const docs = (o.documents ?? {}) as Record<string, unknown>;
	const s = (o.settings ?? {}) as Record<string, unknown>;
	const docRef = (v: unknown): ProjectDocumentRef => {
		if (!v || typeof v !== 'object') return null;
		const fileName = str((v as Record<string, unknown>).fileName);
		return fileName ? { fileName } : null;
	};
	return {
		format: PROJECT_FORMAT,
		version: 2,
		name: str(o.name) ?? DEFAULT_PROJECT_NAME,
		savedAt: str(o.savedAt) ?? '',
		activeTab:
			o.activeTab === 'booklet' || o.activeTab === 'cards' || o.activeTab === 'board' ? o.activeTab : 'markers',
		documents: {
			main: docRef(docs.main),
			marker: docRef(docs.marker),
			booklet: docRef(docs.booklet),
		},
		settings: parseSettings(s, false),
		cards: parseCardsProject(o.cards),
		cutter: parseCutterProject(o.cutter),
		board: parseBoardProject(o.board),
	};
};

const looksLikeJson = (bytes: Uint8Array): boolean => {
	for (let i = 0; i < bytes.length; i++) {
		const c = bytes[i];
		if (c === 0x20 || c === 0x09 || c === 0x0a || c === 0x0d) continue;
		return c === 0x7b;
	}
	return false;
};

const looksLikeZip = (bytes: Uint8Array): boolean =>
	bytes.length >= 2 && bytes[0] === 0x50 && bytes[1] === 0x4b;

const openEmbeddedProject = (
	entries: Map<string, Uint8Array>
): OpenedProject => {
	const manifestBytes = entries.get('project.json');
	if (!manifestBytes) {
		throw new Error('Project file is missing project.json.');
	}
	const manifest = parseV2Manifest(new TextDecoder().decode(manifestBytes));

	const loadPdfEntry = (entryName: string, ref: ProjectDocumentRef): File | undefined => {
		if (!ref) return undefined;
		const data = entries.get(entryName);
		if (!data || data.length === 0) {
			throw new Error(`Project file is missing ${entryName}.`);
		}
		return fileFromBytes(data, ref.fileName);
	};

	const board = manifest.board ?? null;
	if (board) loadBoardArtworkFile(board, entries);
	const cards = manifest.cards ?? null;
	return {
		kind: 'v2',
		name: manifest.name,
		savedAt: manifest.savedAt,
		activeTab: manifest.activeTab,
		settings: manifest.settings,
		files: {
			main: loadPdfEntry('main.pdf', manifest.documents.main),
			marker: loadPdfEntry('marker.pdf', manifest.documents.marker),
			booklet: loadPdfEntry('booklet.pdf', manifest.documents.booklet),
		},
		cards,
		cardFiles: cards ? loadCardImageFiles(cards, entries) : new Map(),
		cutter: manifest.cutter ?? null,
		cutterEntries: entries,
		board,
		boardEntries: entries,
	};
};

/** Detect v1 JSON, legacy ZIP `.cmsproj`, or the CMSP container. */
export const parseProjectBytes = async (bytes: Uint8Array): Promise<OpenedProject> => {
	if (looksLikeJson(bytes)) {
		return parseV1(new TextDecoder().decode(bytes));
	}
	if (looksLikeCmsprojArchive(bytes)) {
		return openEmbeddedProject(await unpackCmsproj(bytes));
	}
	if (looksLikeZip(bytes)) {
		return openEmbeddedProject(await unzip(bytes));
	}
	throw new Error('Not a PNP Studio project file.');
};

/** Legacy text parser kept for callers that still have JSON text. */
export const parseProjectFile = (text: string): OpenedProject => parseV1(text);

const revokeExisting = (store: Store) => {
	const main = store.get(mainPDFAtom);
	const marker = store.get(markerPDFAtom);
	const booklet = store.get(bookletSourcePdfAtom);
	if (main?.url) URL.revokeObjectURL(main.url);
	if (marker?.url) URL.revokeObjectURL(marker.url);
	if (booklet?.url) URL.revokeObjectURL(booklet.url);
	revokeCardsProjectUrls(store.get(cardsDeckAtom), store.get(cardsLayoutAtom).sharedBack);
	revokeCutterSession(store.get(imageCutterAtom));
	revokeBoardArtwork(store.get(boardArtworkAtom));
};

const applyCardsState = (
	store: Store,
	cards: {
		deck: ReturnType<typeof defaultCardsProjectState>['deck'];
		layout: ReturnType<typeof defaultCardsProjectState>['layout'];
		advancedSlots: ReturnType<typeof defaultCardsProjectState>['advancedSlots'];
	}
) => {
	store.set(cardsDeckAtom, cards.deck);
	store.set(cardsLayoutAtom, cards.layout);
	store.set(cardsAdvancedSlotsAtom, cards.advancedSlots);
	store.set(cardsSelectionAtom, []);
};

/** Clear documents and reset every option to its default. */
export const resetWorkspace = (store: Store) => {
	revokeExisting(store);
	store.set(mainPDFAtom, undefined);
	store.set(markerPDFAtom, undefined);
	store.set(bookletSourcePdfAtom, undefined);
	store.set(outputPDFAtom, undefined);
	store.set(documentPathsAtom, { main: null, marker: null, booklet: null });
	store.set(offsetAtom, { x: 0, y: 0 });
	store.set(enableCutAtom, false);
	store.set(cutRegionsAtom, []);
	store.set(printerTransformAtom, defaultPrinterCompensation());
	store.set(bookletGapMmAtom, DEFAULT_BOOKLET_GAP_MM);
	store.set(bookletContentHeightMmAtom, DEFAULT_BOOKLET_CONTENT_HEIGHT_MM);
	store.set(calibrationFlipAtom, DEFAULT_CALIBRATION_FLIP);
	applyCardsState(store, defaultCardsProjectState());
	store.set(imageCutterAtom, createDefaultCutterSession());
	store.set(boardSettingsAtom, { ...DEFAULT_BOARD_SETTINGS });
	store.set(boardArtworkAtom, DEFAULT_BOARD_ARTWORK);
	store.set(activeTabAtom, 'cards');
	store.set(projectMetaAtom, { name: untitledProjectName(), path: null });
	resetPreviewSession(store);
};

export type ApplyResult = { missing: { role: string; path: string; reason: string }[] };

const assertPdfReadable = async (file: File, role: string) => {
	try {
		await loadBookletSourceMeta(file);
	} catch (err) {
		throw new Error(
			err instanceof Error
				? `${role} inside the project is not a valid PDF: ${err.message}`
				: `${role} inside the project is not a valid PDF.`
		);
	}
};

/**
 * Restore a project. PDFs and settings are loaded first so a failed open
 * leaves the current workspace unchanged.
 */
export const applyProject = async (
	store: Store,
	opened: OpenedProject,
	projectPath: string | null
): Promise<ApplyResult> => {
	const missing: ApplyResult['missing'] = [];

	const mainFile = opened.files.main ?? null;
	const markerFile = opened.files.marker ?? null;
	let bookletFile = opened.files.booklet ?? null;
	const documents: DocumentPaths = opened.v1Documents ?? {
		main: null,
		marker: null,
		booklet: null,
	};

	if (opened.kind === 'v1') {
		const markMissing = (role: string, p: string | null) => {
			if (!p) return;
			missing.push({
				role,
				path: p,
				reason: 'PDF must be re-selected',
			});
		};
		markMissing('Main PDF', documents.main);
		markMissing('Marker PDF', documents.marker);
		markMissing('Booklet PDF', documents.booklet);
	}

	if (opened.kind === 'v2') {
		if (mainFile) await assertPdfReadable(mainFile, 'Main PDF');
		if (markerFile) await assertPdfReadable(markerFile, 'Marker PDF');
	}

	let bookletMeta: Awaited<ReturnType<typeof loadBookletSourceMeta>> | null = null;
	if (bookletFile) {
		try {
			bookletMeta = await loadBookletSourceMeta(bookletFile);
		} catch (err) {
			if (opened.kind === 'v2') {
				throw new Error(
					err instanceof Error ? err.message : 'Booklet PDF inside the project is invalid.'
				);
			}
			missing.push({
				role: 'Booklet PDF',
				path: documents.booklet ?? '',
				reason: err instanceof Error ? err.message : 'invalid PDF',
			});
			bookletFile = null;
		}
	}

	if (opened.cards) {
		for (const ref of collectCardAssetRefs(opened.cards)) {
			const file = opened.cardFiles.get(ref.entry);
			if (!file) {
				throw new Error(`Project file is missing ${ref.entry}.`);
			}
			await assertCardImageReadable(file, ref.fileName);
		}
	}

	revokeExisting(store);
	store.set(
		mainPDFAtom,
		mainFile ? { file: mainFile, url: URL.createObjectURL(mainFile) } : undefined
	);
	store.set(
		markerPDFAtom,
		markerFile ? { file: markerFile, url: URL.createObjectURL(markerFile) } : undefined
	);
	store.set(
		bookletSourcePdfAtom,
		bookletFile && bookletMeta
			? { file: bookletFile, url: URL.createObjectURL(bookletFile), ...bookletMeta }
			: undefined
	);
	store.set(outputPDFAtom, undefined);
	store.set(documentPathsAtom, { ...documents });

	store.set(offsetAtom, { ...opened.settings.offset });
	store.set(mainRotationAtom, opened.settings.mainRotation);
	store.set(markerRotationAtom, opened.settings.markerRotation);
	store.set(enableCutAtom, opened.settings.enableCut);
	store.set(cutRegionsAtom, opened.settings.cutRegions.map((r) => ({ ...r })));
	store.set(printerTransformAtom, structuredClone(opened.settings.printerCompensation));
	store.set(bookletGapMmAtom, opened.settings.bookletGapMm);
	store.set(bookletContentHeightMmAtom, opened.settings.bookletContentHeightMm);
	store.set(calibrationFlipAtom, opened.settings.calibrationFlip);
	applyCardsState(
		store,
		opened.cards
			? restoreCardsProject(opened.cards, opened.cardFiles)
			: defaultCardsProjectState()
	);
	store.set(
		imageCutterAtom,
		await restoreCutterSession(opened.cutter, opened.cutterEntries, store.get(targetDpiAtom))
	);
	const restoredBoard = restoreBoardProject(opened.board, opened.boardEntries ?? new Map());
	store.set(boardSettingsAtom, restoredBoard.settings);
	store.set(boardArtworkAtom, restoredBoard.artwork);
	store.set(activeTabAtom, opened.activeTab);
	store.set(projectMetaAtom, { name: opened.name, path: projectPath });
	store.set(mainOpacityAtom, opened.settings.mainOpacity);
	store.set(markerOpacityAtom, opened.settings.markerOpacity);
	store.set(previewZoomAtom, opened.settings.previewZoom);

	return { missing };
};

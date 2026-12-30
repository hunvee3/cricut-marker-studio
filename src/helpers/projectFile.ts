import type { createStore } from 'jotai';
import mainPDFAtom from '../store/atoms/mainPDFAtom';
import markerPDFAtom from '../store/atoms/markerPDFAtom';
import bookletSourcePdfAtom from '../store/atoms/bookletSourcePdfAtom';
import offsetAtom, { type AlignmentDelta } from '../store/atoms/offsetAtom';
import rotationAtom from '../store/atoms/rotationAtom';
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
import outputPDFAtom from '../store/atoms/outputPDFAtom';
import {
	activeTabAtom,
	documentPathsAtom,
	projectMetaAtom,
	DEFAULT_PROJECT_NAME,
	type DocumentPaths,
	type WorkspaceTab,
} from '../store/atoms/projectAtoms';
import { readLocalPdf } from './localFsApi';
import { loadBookletSourceMeta } from './loadBookletSourceMeta';

type Store = ReturnType<typeof createStore>;

export const PROJECT_FORMAT = 'cricut-marker-studio-project';
export const PROJECT_VERSION = 1;
export const PROJECT_EXTENSION = '.cmsproj';

export type ProjectFile = {
	format: typeof PROJECT_FORMAT;
	version: number;
	name: string;
	savedAt: string;
	activeTab: WorkspaceTab;
	/** Absolute paths only; PDF content is never stored. */
	documents: DocumentPaths;
	settings: {
		/** Marker overlay position relative to the main PDF (PDF points). */
		offset: AlignmentDelta;
		rotation: number;
		enableCut: boolean;
		cutRegions: CutRectangle[];
		printerCompensation: PrinterCompensationSettings;
		bookletGapMm: number;
		bookletContentHeightMm: number;
	};
};

export const buildProjectFile = (store: Store): ProjectFile => ({
	format: PROJECT_FORMAT,
	version: PROJECT_VERSION,
	name: store.get(projectMetaAtom).name.trim() || DEFAULT_PROJECT_NAME,
	savedAt: new Date().toISOString(),
	activeTab: store.get(activeTabAtom),
	documents: { ...store.get(documentPathsAtom) },
	settings: {
		offset: { ...store.get(offsetAtom) },
		rotation: store.get(rotationAtom),
		enableCut: store.get(enableCutAtom),
		cutRegions: store.get(cutRegionsAtom).map((r) => ({ ...r })),
		printerCompensation: structuredClone(store.get(printerTransformAtom)),
		bookletGapMm: store.get(bookletGapMmAtom),
		bookletContentHeightMm: store.get(bookletContentHeightMmAtom),
	},
});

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

export const parseProjectFile = (text: string): ProjectFile => {
	let raw: unknown;
	try {
		raw = JSON.parse(text);
	} catch {
		throw new Error('Not a valid project file (invalid JSON).');
	}
	const o = raw as Record<string, unknown> | null;
	if (!o || o.format !== PROJECT_FORMAT) {
		throw new Error('Not a Cricut Marker Studio project file.');
	}
	if (typeof o.version === 'number' && o.version > PROJECT_VERSION) {
		throw new Error('This project was saved by a newer version of the app.');
	}
	const docs = (o.documents ?? {}) as Record<string, unknown>;
	const s = (o.settings ?? {}) as Record<string, unknown>;
	const off = (s.offset ?? {}) as Record<string, unknown>;
	const pc = (s.printerCompensation ?? {}) as Record<string, unknown>;
	const regions = Array.isArray(s.cutRegions) ? s.cutRegions : [];

	return {
		format: PROJECT_FORMAT,
		version: PROJECT_VERSION,
		name: str(o.name) ?? DEFAULT_PROJECT_NAME,
		savedAt: str(o.savedAt) ?? '',
		activeTab: o.activeTab === 'booklet' ? 'booklet' : 'markers',
		documents: {
			main: str(docs.main),
			marker: str(docs.marker),
			booklet: str(docs.booklet),
		},
		settings: {
			offset: { x: num(off.x, 0), y: num(off.y, 0) },
			rotation: num(s.rotation, 0),
			enableCut: s.enableCut === true,
			cutRegions: regions.flatMap((r, i): CutRectangle[] => {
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
			}),
			printerCompensation: {
				odd: parseTransform(pc.odd),
				even: parseTransform(pc.even),
			},
			bookletGapMm: num(s.bookletGapMm, DEFAULT_BOOKLET_GAP_MM),
			bookletContentHeightMm: num(
				s.bookletContentHeightMm,
				DEFAULT_BOOKLET_CONTENT_HEIGHT_MM
			),
		},
	};
};

const revokeExisting = (store: Store) => {
	const main = store.get(mainPDFAtom);
	const marker = store.get(markerPDFAtom);
	const booklet = store.get(bookletSourcePdfAtom);
	if (main?.url) URL.revokeObjectURL(main.url);
	if (marker?.url) URL.revokeObjectURL(marker.url);
	if (booklet?.url) URL.revokeObjectURL(booklet.url);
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
	store.set(rotationAtom, 0);
	store.set(enableCutAtom, false);
	store.set(cutRegionsAtom, []);
	store.set(printerTransformAtom, defaultPrinterCompensation());
	store.set(bookletGapMmAtom, DEFAULT_BOOKLET_GAP_MM);
	store.set(bookletContentHeightMmAtom, DEFAULT_BOOKLET_CONTENT_HEIGHT_MM);
	store.set(activeTabAtom, 'markers');
	store.set(projectMetaAtom, { name: DEFAULT_PROJECT_NAME, path: null });
};

export type ApplyResult = { missing: { role: string; path: string; reason: string }[] };

/**
 * Restore a project: reload PDFs from their stored paths first (loading a PDF
 * normally resets alignment/cuts), then reapply every stored option.
 */
export const applyProject = async (
	store: Store,
	project: ProjectFile,
	projectPath: string | null
): Promise<ApplyResult> => {
	const missing: ApplyResult['missing'] = [];
	const { documents, settings } = project;

	const load = async (role: string, p: string | null) => {
		if (!p) return null;
		try {
			return await readLocalPdf(p);
		} catch (err) {
			missing.push({
				role,
				path: p,
				reason: err instanceof Error ? err.message : 'unreadable',
			});
			return null;
		}
	};

	const [mainFile, markerFile, bookletFile] = await Promise.all([
		load('Main PDF', documents.main),
		load('Marker PDF', documents.marker),
		load('Booklet PDF', documents.booklet),
	]);

	let bookletMeta: Awaited<ReturnType<typeof loadBookletSourceMeta>> | null = null;
	if (bookletFile) {
		try {
			bookletMeta = await loadBookletSourceMeta(bookletFile);
		} catch (err) {
			missing.push({
				role: 'Booklet PDF',
				path: documents.booklet ?? '',
				reason: err instanceof Error ? err.message : 'invalid PDF',
			});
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

	store.set(offsetAtom, { ...settings.offset });
	store.set(rotationAtom, settings.rotation);
	store.set(enableCutAtom, settings.enableCut);
	store.set(cutRegionsAtom, settings.cutRegions.map((r) => ({ ...r })));
	store.set(printerTransformAtom, structuredClone(settings.printerCompensation));
	store.set(bookletGapMmAtom, settings.bookletGapMm);
	store.set(bookletContentHeightMmAtom, settings.bookletContentHeightMm);
	store.set(activeTabAtom, project.activeTab);
	store.set(projectMetaAtom, { name: project.name, path: projectPath });

	return { missing };
};

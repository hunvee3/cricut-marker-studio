import { atom, useAtom } from 'jotai';
import { detectLocale } from './preferencesAtom';

export type WorkspaceTab = 'markers' | 'booklet' | 'cards';

export const activeTabAtom = atom<WorkspaceTab>('cards');
export const useActiveTabAtom = () => useAtom(activeTabAtom);

/** Absolute filesystem paths of the loaded PDFs (null when unknown / not loaded). */
export type DocumentPaths = {
	main: string | null;
	marker: string | null;
	booklet: string | null;
};

export const documentPathsAtom = atom<DocumentPaths>({
	main: null,
	marker: null,
	booklet: null,
});

export type ProjectMeta = {
	name: string;
	/** Absolute path of the .cmsproj file once saved/opened. */
	path: string | null;
};

export const DEFAULT_PROJECT_NAME = 'Untitled project';
export const DEFAULT_PROJECT_NAME_ES = 'Proyecto sin título';

export const untitledProjectName = (locale: 'en' | 'es' = detectLocale()): string =>
	locale === 'es' ? DEFAULT_PROJECT_NAME_ES : DEFAULT_PROJECT_NAME;

export const isUntitledProjectName = (name: string): boolean =>
	name === DEFAULT_PROJECT_NAME || name === DEFAULT_PROJECT_NAME_ES;

export const projectMetaAtom = atom<ProjectMeta>({
	name: untitledProjectName(),
	path: null,
});

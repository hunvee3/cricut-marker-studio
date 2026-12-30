import { atom, useAtom } from 'jotai';

export type WorkspaceTab = 'markers' | 'booklet' | 'cards';

export const activeTabAtom = atom<WorkspaceTab>('markers');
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

export const projectMetaAtom = atom<ProjectMeta>({
	name: DEFAULT_PROJECT_NAME,
	path: null,
});

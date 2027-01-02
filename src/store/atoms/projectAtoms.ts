import { atom, useAtom } from 'jotai';

export type WorkspaceTab = 'markers' | 'booklet' | 'cards' | 'board';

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

export const DEFAULT_PROJECT_NAME = 'Untitled';

export const untitledProjectName = (): string => DEFAULT_PROJECT_NAME;

export const projectMetaAtom = atom<ProjectMeta>({
	name: untitledProjectName(),
	path: null,
});

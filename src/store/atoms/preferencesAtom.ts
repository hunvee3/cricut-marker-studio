import { atom, useAtom } from 'jotai';
import { normalizeTargetDpi, type TargetDpi } from '../../helpers/targetDpi';
import { DEFAULT_PAGE_SIZE, type PageSize } from '../../helpers/pageSize';

export type Locale = 'en' | 'es';
export type ColorMode = 'light' | 'dark';

const LOCALE_KEY = 'pnp-mate.locale';
const COLOR_MODE_KEY = 'pnp-mate.colorMode';
const PAGE_SIZE_KEY = 'pnp-mate.pageSize';
const TARGET_DPI_KEY = 'pnp-mate.targetDpi';

const readStored = (key: string): string | null => {
	try {
		return localStorage.getItem(key);
	} catch {
		return null;
	}
};

const writeStored = (key: string, value: string) => {
	try {
		localStorage.setItem(key, value);
	} catch {
		/* ignore quota / private mode */
	}
};

export const detectLocale = (): Locale => {
	const stored = readStored(LOCALE_KEY);
	if (stored === 'en' || stored === 'es') return stored;
	return navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en';
};

const detectColorMode = (): ColorMode => {
	const stored = readStored(COLOR_MODE_KEY);
	if (stored === 'light' || stored === 'dark') return stored;
	return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

export const detectPageSize = (): PageSize => {
	const stored = readStored(PAGE_SIZE_KEY);
	if (stored === 'A4' || stored === 'A3') return stored;
	return DEFAULT_PAGE_SIZE;
};

export const detectTargetDpi = (): TargetDpi => normalizeTargetDpi(readStored(TARGET_DPI_KEY));

export const localeAtom = atom<Locale>(detectLocale());
export const colorModeAtom = atom<ColorMode>(detectColorMode());
export const pageSizeAtom = atom<PageSize>(detectPageSize());
export const targetDpiAtom = atom<TargetDpi>(detectTargetDpi());

export const useLocaleAtom = () => {
	const [locale, setLocale] = useAtom(localeAtom);
	return [
		locale,
		(next: Locale) => {
			writeStored(LOCALE_KEY, next);
			setLocale(next);
		},
	] as const;
};

export const useColorModeAtom = () => {
	const [colorMode, setColorMode] = useAtom(colorModeAtom);
	return [
		colorMode,
		(next: ColorMode) => {
			writeStored(COLOR_MODE_KEY, next);
			setColorMode(next);
		},
	] as const;
};

export const usePageSizeAtom = () => {
	const [pageSize, setPageSize] = useAtom(pageSizeAtom);
	return [
		pageSize,
		(next: PageSize) => {
			const value = next === 'A4' || next === 'A3' ? next : DEFAULT_PAGE_SIZE;
			writeStored(PAGE_SIZE_KEY, value);
			setPageSize(value);
		},
	] as const;
};

export const useTargetDpiAtom = () => {
	const [targetDpi, setTargetDpi] = useAtom(targetDpiAtom);
	return [
		targetDpi,
		(next: TargetDpi) => {
			const value = normalizeTargetDpi(next);
			writeStored(TARGET_DPI_KEY, String(value));
			setTargetDpi(value);
		},
	] as const;
};

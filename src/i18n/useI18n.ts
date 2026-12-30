import { useLocaleAtom, type Locale } from '../store/atoms/preferencesAtom';
import { en, es, type MessageKey } from './messages';

const dictionaries = { en, es } as const;

export const translate = (
	locale: Locale,
	key: MessageKey,
	vars?: Record<string, string | number>
): string => {
	let text: string = dictionaries[locale][key] ?? en[key];
	if (!vars) return text;
	for (const [name, value] of Object.entries(vars)) {
		text = text.replaceAll(`{${name}}`, String(value));
	}
	return text;
};

export const useI18n = () => {
	const [locale, setLocale] = useLocaleAtom();
	const t = (key: MessageKey, vars?: Record<string, string | number>) =>
		translate(locale, key, vars);
	return { t, locale, setLocale };
};

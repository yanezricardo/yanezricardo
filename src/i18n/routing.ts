export const locales = ['en', 'es'] as const;
export type Locale = (typeof locales)[number];

export function getLocalePaths() {
	return locales.map((locale) => ({
		params: { locale: locale === 'en' ? undefined : locale },
		props: { locale },
	}));
}

export function getEntrySlug(id: string) {
	return id.slice(id.indexOf('/') + 1);
}

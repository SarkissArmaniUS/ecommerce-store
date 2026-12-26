import type { Locale } from "@/i18n/routing";

/** Languages that need their own text. English is the default and lives in the main fields. */
export const TRANSLATED_LOCALES = ["fr", "de", "it"] as const;
export type TranslatedLocale = (typeof TRANSLATED_LOCALES)[number];

export function isTranslatedLocale(locale: Locale): locale is TranslatedLocale {
    return (TRANSLATED_LOCALES as readonly string[]).includes(locale);
}

export type TextTranslations<K extends string> = Partial<Record<TranslatedLocale, Partial<Record<K, string>>>>;

/**
 * Reads "<locale>.<field>" form values (for example "fr.name").
 * Empty values are dropped, so a missing translation falls back to English.
 */
export function parseTranslations<K extends string>(
    formData: FormData,
    limits: Record<K, number>,
): { ok: true; translations: TextTranslations<K> } | { ok: false; errors: Record<string, string> } {
    const translations: TextTranslations<K> = {};
    const errors: Record<string, string> = {};

    for (const locale of TRANSLATED_LOCALES) {
        for (const key of Object.keys(limits) as K[]) {
            const raw = formData.get(`${locale}.${key}`);
            const value = typeof raw === "string" ? raw.trim() : "";
            if (!value) continue;
            if (value.length > limits[key]) {
                errors[`${locale}.${key}`] = `At most ${limits[key]} characters`;
                continue;
            }
            const entry: Partial<Record<K, string>> = translations[locale] ?? {};
            entry[key] = value;
            translations[locale] = entry;
        }
    }

    return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, translations };
}

/** The translated value for a language, or the English one when it is missing. */
export function localized(base: string, translated: string | null | undefined): string {
    return translated?.trim() ? translated : base;
}

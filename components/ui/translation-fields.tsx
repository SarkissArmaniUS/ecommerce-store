import { Field, inputClass } from "@/components/ui/field";
import { TRANSLATED_LOCALES } from "@/server/lib/translations";

const LANGUAGE_NAMES: Record<string, string> = { fr: "Français", de: "Deutsch", it: "Italiano" };

export type TranslationFieldSpec = {
    key: string;
    label: string;
    multiline?: boolean;
    rows?: number;
};

type Props = {
    fields: TranslationFieldSpec[];
    /** Saved translations, e.g. { fr: { name: "…" } }. */
    saved?: Partial<Record<string, Partial<Record<string, string>>>>;
    /** Values of a failed submit, keyed "fr.name". */
    values?: Record<string, string | undefined>;
    errors?: Record<string, string | undefined>;
};

/** Optional text per language. An empty field shows the English text on the site. */
export function TranslationFields({ fields, saved, values, errors }: Props) {
    return (
        <div className="flex flex-col gap-6">
            <div>
                <h2 className="text-sm">Translations (optional)</h2>
                <p className="mt-1 text-xs text-muted">
                    Empty fields fall back to the English text above.
                </p>
            </div>
            {TRANSLATED_LOCALES.map((locale) => (
                <fieldset key={locale} className="flex flex-col gap-4 border border-border p-4">
                    <legend className="px-2 text-sm">{LANGUAGE_NAMES[locale] ?? locale}</legend>
                    {fields.map((f) => {
                        const name = `${locale}.${f.key}`;
                        const defaultValue = values && name in values ? values[name] : saved?.[locale]?.[f.key];
                        return (
                            <Field key={name} name={name} label={f.label} error={errors?.[name]}>
                                {f.multiline ? (
                                    <textarea
                                        id={name}
                                        name={name}
                                        rows={f.rows ?? 4}
                                        defaultValue={defaultValue ?? ""}
                                        className={inputClass}
                                    />
                                ) : (
                                    <input id={name} name={name} defaultValue={defaultValue ?? ""} className={inputClass} />
                                )}
                            </Field>
                        );
                    })}
                </fieldset>
            ))}
        </div>
    );
}

"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

/** Switches the language and stays on the same page, keeping the filters in the address. */
export function LanguageSwitcher({ className }: { className?: string }) {
    const t = useTranslations("Language");
    const current = useLocale();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const query = Object.fromEntries(searchParams);

    return (
        <ul aria-label={t("label")} className={`flex items-center gap-3 text-xs uppercase ${className ?? ""}`}>
            {routing.locales.map((locale) => (
                <li key={locale}>
                    <Link
                        href={{ pathname, query }}
                        locale={locale}
                        lang={locale}
                        hrefLang={locale}
                        aria-label={t(locale)}
                        aria-current={locale === current ? "true" : undefined}
                        className={locale === current ? "border-b border-foreground pb-0.5" : "text-muted hover:text-foreground"}
                    >
                        {locale}
                    </Link>
                </li>
            ))}
        </ul>
    );
}

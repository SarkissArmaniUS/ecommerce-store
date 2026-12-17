import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
    locales: ["en", "fr", "de", "it"],
    defaultLocale: "en",
    // English keeps its plain URLs (/products); the others get a prefix (/fr/products).
    localePrefix: "as-needed",
});

export type Locale = (typeof routing.locales)[number];

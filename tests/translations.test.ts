import { describe, expect, it } from "vitest";
import { colorKey, translateColor, type ColorTranslator } from "@/i18n/color";
import { isTranslatedLocale, localized, parseTranslations } from "@/server/lib/translations";
import { BANNER_TRANSLATIONS, PRODUCT_TRANSLATIONS } from "../scripts/seed-translations";
import { BANNER_TEXT_LIMITS } from "@/server/modules/banners/banner.schema";
import { PRODUCT_TEXT_LIMITS } from "@/server/modules/products/product.schema";
import en from "@/messages/en.json";

function form(entries: Record<string, string>) {
    const fd = new FormData();
    for (const [k, v] of Object.entries(entries)) fd.set(k, v);
    return fd;
}

describe("localized", () => {
    it("uses the translation when present", () => expect(localized("Shirt", "Chemise")).toBe("Chemise"));
    it("falls back to English when missing or blank", () => {
        expect(localized("Shirt", undefined)).toBe("Shirt");
        expect(localized("Shirt", "  ")).toBe("Shirt");
    });
});

describe("isTranslatedLocale", () => {
    it("is false for English only", () => {
        expect(isTranslatedLocale("en")).toBe(false);
        expect(isTranslatedLocale("fr")).toBe(true);
    });
});

describe("parseTranslations", () => {
    const limits = { name: 5, description: 20 };

    it("keeps filled fields and drops empty ones", () => {
        const r = parseTranslations(form({ "fr.name": " Robe ", "fr.description": "", "de.name": "Kleid" }), limits);
        expect(r).toEqual({ ok: true, translations: { fr: { name: "Robe" }, de: { name: "Kleid" } } });
    });

    it("rejects values over the limit", () => {
        const r = parseTranslations(form({ "it.name": "Troppolungo" }), limits);
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.errors["it.name"]).toBeDefined();
    });

    it("returns an empty object when nothing is filled", () => {
        expect(parseTranslations(form({}), limits)).toEqual({ ok: true, translations: {} });
    });
});

describe("colors", () => {
    const t = Object.assign((k: string) => `T:${k}`, { has: (k: string) => k === "dove-grey" }) as ColorTranslator;

    it("builds a stable key", () => expect(colorKey(" Dove  Grey ")).toBe("dove-grey"));
    it("translates known colors and keeps unknown ones", () => {
        expect(translateColor(t, "Dove Grey")).toBe("T:dove-grey");
        expect(translateColor(t, "Mauve")).toBe("Mauve");
    });
    it("has a message for every seed color", () => {
        for (const c of ["Taupe", "Ivory", "Graphite", "Dove Grey", "Stone", "Gold", "Silver", "Pearl", "White Gold"]) {
            expect(Object.keys(en.Colors)).toContain(colorKey(c));
        }
    });
});

describe("seed translations", () => {
    it("cover fr, de and it with all fields within limits", () => {
        for (const [slug, langs] of Object.entries(PRODUCT_TRANSLATIONS)) {
            for (const lang of ["fr", "de", "it"] as const) {
                const text = langs[lang];
                for (const [key, max] of Object.entries(PRODUCT_TEXT_LIMITS)) {
                    const value = text[key as keyof typeof text];
                    expect(value, `${slug}.${lang}.${key}`).toBeTruthy();
                    expect(value.length, `${slug}.${lang}.${key}`).toBeLessThanOrEqual(max);
                }
            }
        }
        expect(Object.keys(PRODUCT_TRANSLATIONS)).toHaveLength(11);
    });

    it("cover every banner within limits", () => {
        for (const [title, langs] of Object.entries(BANNER_TRANSLATIONS)) {
            for (const lang of ["fr", "de", "it"] as const) {
                const text = langs[lang];
                for (const [key, max] of Object.entries(BANNER_TEXT_LIMITS)) {
                    const value = text[key as keyof typeof text];
                    if (key === "subtitle" && !value) continue;
                    expect(value, `${title}.${lang}.${key}`).toBeTruthy();
                    expect(value!.length, `${title}.${lang}.${key}`).toBeLessThanOrEqual(max);
                }
            }
        }
        expect(Object.keys(BANNER_TRANSLATIONS)).toHaveLength(5);
    });
});

/** "Dove Grey" -> "dove-grey": the key of a color name in the "Colors" messages. */
export function colorKey(color: string): string {
    return color.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

/** Minimal shape of a next-intl translator, so unknown colors can fall back to their own name. */
export type ColorTranslator = { (key: string): string; has(key: string): boolean };

export function translateColor(t: ColorTranslator, color: string): string {
    const key = colorKey(color);
    return key && t.has(key) ? t(key) : color;
}

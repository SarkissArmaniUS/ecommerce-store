"use client";

import { useTranslations } from "next-intl";
import { translateColor, type ColorTranslator } from "./color";

/** Returns a function that shows a color name in the current language (unknown colors stay as they are). */
export function useColorLabel(): (color: string) => string {
    const t = useTranslations("Colors") as unknown as ColorTranslator;
    return (color) => translateColor(t, color);
}

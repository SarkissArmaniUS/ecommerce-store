import { getTranslations } from "next-intl/server";
import { translateColor, type ColorTranslator } from "./color";

/** Server version of useColorLabel. */
export async function getColorLabel(): Promise<(color: string) => string> {
    const t = (await getTranslations("Colors")) as unknown as ColorTranslator;
    return (color) => translateColor(t, color);
}

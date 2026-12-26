import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import fr from "@/messages/fr.json";
import de from "@/messages/de.json";
import it_ from "@/messages/it.json";

type Tree = { [key: string]: string | Tree };

/** "Cart.title" -> "Cart" for every string in the tree. */
function flatten(tree: Tree, prefix = ""): Record<string, string> {
    const out: Record<string, string> = {};
    for (const [key, value] of Object.entries(tree)) {
        const path = prefix ? `${prefix}.${key}` : key;
        if (typeof value === "string") out[path] = value;
        else Object.assign(out, flatten(value, path));
    }
    return out;
}

/** Variable names used in a message, e.g. "{count, plural, ...} {name}" -> ["count", "name"]. */
function variables(message: string): string[] {
    return [...new Set([...message.matchAll(/\{(\w+)[,}]/g)].map((m) => m[1]))].sort();
}

const source = flatten(en);
const locales = { fr, de, it: it_ } as Record<string, Tree>;

describe("messages", () => {
    for (const [name, tree] of Object.entries(locales)) {
        const messages = flatten(tree);

        it(`${name} has exactly the keys of en`, () => {
            expect(Object.keys(messages).sort()).toEqual(Object.keys(source).sort());
        });

        it(`${name} keeps the same variables as en`, () => {
            for (const [key, text] of Object.entries(messages)) {
                expect(variables(text), `${name}: ${key}`).toEqual(variables(source[key]));
            }
        });

        it(`${name} has no empty messages`, () => {
            for (const [key, text] of Object.entries(messages)) {
                expect(text.trim(), `${name}: ${key}`).not.toBe("");
            }
        });
    }
});

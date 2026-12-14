import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { routing, type Locale } from "./routing";

/** Route params arrive as plain strings; this narrows them or answers 404. */
export function parseLocale(value: string): Locale {
    if (!hasLocale(routing.locales, value)) notFound();
    return value;
}

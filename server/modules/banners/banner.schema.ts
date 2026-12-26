import { z } from "zod";
import { DAY_MS, parseDay } from "@/server/lib/day";
import { parseTranslations, type TextTranslations } from "@/server/lib/translations";

export const BANNER_TEXT_LIMITS = { title: 80, subtitle: 160, label: 30, ctaLabel: 30 } as const;
export type BannerTranslations = TextTranslations<keyof typeof BANNER_TEXT_LIMITS>;

/** Same shape as the product forms: errors per field plus what the admin typed. */
export type BannerFormState = {
    error?: string;
    fieldErrors?: Record<string, string>;
    values?: Record<string, string>;
};

export type BannerInput = {
    title: string;
    subtitle: string;
    label: string;
    image: string;
    ctaLabel: string;
    href: string;
    translations: BannerTranslations;
    priority: number;
    isActive: boolean;
    startsAt?: Date;
    endsAt?: Date; // exclusive
};

export type BannerParseResult =
    | { ok: true; data: BannerInput; values: Record<string, string> }
    | { ok: false; fieldErrors: Record<string, string>; values: Record<string, string> };

// Pictures are static files in public/products or public/banners.
const IMAGE_PATH = /^\/(?:products|banners)\/[a-z0-9][a-z0-9._-]*\.(?:jpg|jpeg|png|webp|avif)$/i;
// A path inside this site only: single leading slash, no scheme, no backslash.
const SITE_PATH = /^\/(?!\/)[A-Za-z0-9\-._~/?=&%+,]*$/;

const schema = z.object({
    title: z.string().trim().min(2, "Title is too short").max(80, "Title is too long"),
    subtitle: z.string().trim().max(160, "At most 160 characters"),
    label: z.string().trim().max(30, "At most 30 characters"),
    image: z
        .string()
        .trim()
        .regex(IMAGE_PATH, "Use a path like /banners/winter.jpg (files live in public/banners or public/products)"),
    ctaLabel: z.string().trim().min(2, "Button text is too short").max(30, "At most 30 characters"),
    href: z
        .string()
        .trim()
        .max(200, "Link is too long")
        .regex(SITE_PATH, "Use a path on this site, like /products?type=shirts"),
    priority: z
        .string()
        .trim()
        .regex(/^\d{1,3}$/, "Whole number from 0 to 100")
        .transform(Number)
        .refine((n) => n <= 100, "Whole number from 0 to 100"),
});

function field(formData: FormData, name: string): string {
    const value = formData.get(name);
    return typeof value === "string" ? value : "";
}

export function parseBannerForm(formData: FormData): BannerParseResult {
    const values: Record<string, string> = {};
    for (const [key, value] of formData.entries()) {
        if (typeof value === "string") values[key] = value;
    }

    const parsed = schema.safeParse({
        title: field(formData, "title"),
        subtitle: field(formData, "subtitle"),
        label: field(formData, "label"),
        image: field(formData, "image"),
        ctaLabel: field(formData, "ctaLabel"),
        href: field(formData, "href"),
        priority: field(formData, "priority") || "0",
    });

    const fieldErrors: Record<string, string> = {};
    if (!parsed.success) {
        for (const issue of parsed.error.issues) {
            const key = String(issue.path[0] ?? "form");
            if (!(key in fieldErrors)) fieldErrors[key] = issue.message;
        }
    }

    const startText = field(formData, "startsAt").trim();
    const endText = field(formData, "endsAt").trim();
    const start = startText ? parseDay(startText) : undefined;
    const end = endText ? parseDay(endText) : undefined;
    if (start === null) fieldErrors.startsAt = "Use a valid date";
    if (end === null) fieldErrors.endsAt = "Use a valid date";
    if (start && end && end < start) fieldErrors.endsAt = "The end cannot be before the start";

    const text = parseTranslations(formData, BANNER_TEXT_LIMITS);
    if (!text.ok) Object.assign(fieldErrors, text.errors);

    if (!parsed.success || !text.ok || Object.keys(fieldErrors).length > 0) {
        return { ok: false, fieldErrors, values };
    }

    return {
        ok: true,
        values,
        data: {
            ...parsed.data,
            translations: text.translations,
            isActive: formData.get("isActive") === "on",
            ...(start ? { startsAt: start } : {}),
            ...(end ? { endsAt: new Date(end.getTime() + DAY_MS) } : {}),
        },
    };
}

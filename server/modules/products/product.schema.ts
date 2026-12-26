import { z } from "zod";
import { MAX_SALE_PERCENT, MIN_SALE_PERCENT, type SaleWindow } from "./pricing";
import { DAY_MS, parseDay } from "@/server/lib/day";
import { dollarsToCents } from "@/server/lib/money";
import { parseTranslations, type TextTranslations } from "@/server/lib/translations";

export const PRODUCT_TEXT_LIMITS = { name: 120, description: 2000, composition: 120, fabricNotes: 600 } as const;
export type ProductTranslations = TextTranslations<keyof typeof PRODUCT_TEXT_LIMITS>;

export const CATEGORIES = ["clothing", "jewelry"] as const;
export type Category = (typeof CATEGORIES)[number];

export const categorySchema = z.enum(CATEGORIES);

/** Product types (shirts, trousers, ...) grouped by category. Keys are unique across categories. */
export const PRODUCT_TYPES = {
    clothing: {
        shirts: "Shirts",
        trousers: "Trousers",
        blazers: "Blazers",
        knitwear: "Knitwear",
        coats: "Coats",
    },
    jewelry: {
        rings: "Rings",
        earrings: "Earrings",
        bracelets: "Bracelets",
        necklaces: "Necklaces",
    },
} as const satisfies Record<Category, Record<string, string>>;

export type ProductType = { [C in Category]: keyof (typeof PRODUCT_TYPES)[C] }[Category];

const TYPE_LABELS: Record<string, string> = Object.assign({}, ...Object.values(PRODUCT_TYPES));

export const ALL_PRODUCT_TYPES = Object.keys(TYPE_LABELS) as ProductType[];

export function isProductType(value: unknown): value is ProductType {
    return typeof value === "string" && Object.hasOwn(TYPE_LABELS, value);
}

export function typeLabel(type: string): string {
    return TYPE_LABELS[type] ?? type;
}

export function categoryOfType(type: ProductType): Category {
    return CATEGORIES.find((c) => Object.hasOwn(PRODUCT_TYPES[c], type)) ?? CATEGORIES[0];
}

export function typesOf(category: Category): ProductType[] {
    return Object.keys(PRODUCT_TYPES[category]) as ProductType[];
}

/** State returned by admin form actions (keeps what the admin typed when validation fails). */
export type ProductFormState = {
    error?: string;
    fieldErrors?: Record<string, string>;
    values?: Record<string, string>;
};

export type ParseResult<T> =
    | { ok: true; data: T; values: Record<string, string> }
    | { ok: false; fieldErrors: Record<string, string>; values: Record<string, string> };

export type CreateProductInput = {
    name: string;
    slug: string;
    category: Category;
    type: ProductType;
    description: string;
    priceCents: number;
    composition: string;
    fabricNotes: string;
    color: string;
    /** "" means no swatch. */
    colorHex: string;
    translations: ProductTranslations;
    sizes: string[];
    stock: number;
    images: string[];
    isActive: boolean;
};

export type EditProductInput = {
    id: string;
    name: string;
    category: Category;
    type: ProductType;
    description: string;
    priceCents: number;
    composition: string;
    fabricNotes: string;
    /** Swatch per color name; "" removes it. */
    colorHexes: Record<string, string>;
    translations: ProductTranslations;
    images: string[];
    isActive: boolean;
    /** null removes the sale. */
    sale: SaleWindow | null;
    stockChanges: Record<string, number>;
};

const MAX_PRICE_CENTS = 10_000_000; // $100,000
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const IMAGE_PATH = /^\/products\/[a-z0-9][a-z0-9._-]*\.(?:jpg|jpeg|png|webp|avif)$/i;
export const STOCK_DELTA_PREFIX = "delta:";
export const COLOR_HEX_PREFIX = "hex:";
const HEX = /^#[0-9a-f]{6}$/i;

export function slugify(input: string): string {
    return input
        .normalize("NFKD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 80)
        .replace(/-+$/g, "");
}

/** "S, M, L\nXL" -> ["S","M","L","XL"]; trims, drops empties, removes case-insensitive duplicates. */
export function parseSizes(input: string): string[] {
    const seen = new Set<string>();
    const sizes: string[] = [];
    for (const part of input.split(/[,\n]+/)) {
        const size = part.trim();
        const key = size.toLowerCase();
        if (!size || seen.has(key)) continue;
        seen.add(key);
        sizes.push(size);
    }
    return sizes;
}

/** Stock edits are deltas ("+5", "-2"), never overwrites. Fields are named "delta:<SKU>". */
export function parseStockChanges(
    entries: Iterable<[string, FormDataEntryValue]>,
): { ok: true; changes: Record<string, number> } | { ok: false; error: string } {
    const changes: Record<string, number> = {};
    for (const [key, raw] of entries) {
        if (!key.startsWith(STOCK_DELTA_PREFIX) || typeof raw !== "string") continue;
        const sku = key.slice(STOCK_DELTA_PREFIX.length);
        const value = raw.trim();
        if (value === "") continue;
        if (!sku || sku.length > 64 || !/^[+-]?\d{1,5}$/.test(value)) {
            return { ok: false, error: `Stock change for ${sku || "?"} must be a whole number like +5 or -2` };
        }
        const delta = Number(value);
        if (delta !== 0) changes[sku] = delta;
    }
    return { ok: true, changes };
}

const priceField = z.string().transform((value, ctx) => {
    const cents = dollarsToCents(value);
    if (cents === null || cents < 1 || cents > MAX_PRICE_CENTS) {
        ctx.addIssue({ code: "custom", message: "Enter a price like 129.00" });
        return z.NEVER;
    }
    return cents;
});

const imagesField = z.string().transform((value, ctx) => {
    const list = value
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
    if (list.length > 5) {
        ctx.addIssue({ code: "custom", message: "At most 5 images" });
        return z.NEVER;
    }
    if (list.some((path) => !IMAGE_PATH.test(path))) {
        ctx.addIssue({
            code: "custom",
            message: "Use paths like /products/my-item.jpg (files live in public/products)",
        });
        return z.NEVER;
    }
    return list;
});

const nameField = z.string().trim().min(2, "Name is too short").max(120, "Name is too long");
const typeField = z.custom<ProductType>(isProductType, "Choose a type");
const descriptionField = z
    .string()
    .trim()
    .min(10, "Description is too short")
    .max(2000, "Description is too long");

const compositionField = z.string().trim().max(120, "Composition is too long (120 characters max)");
const fabricNotesField = z.string().trim().max(600, "Fabric notes are too long (600 characters max)");
const hexField = z.string().trim().refine((v) => v === "" || HEX.test(v), "Use a color like #8b7d6b");

const createSchema = z.object({
    name: nameField,
    slug: z
        .string()
        .trim()
        .min(1, "Slug is required")
        .max(80, "Slug is too long")
        .regex(SLUG, "Use lowercase letters, numbers and dashes"),
    type: typeField,
    description: descriptionField,
    price: priceField,
    composition: compositionField,
    fabricNotes: fabricNotesField,
    colorHex: hexField,
    color: z.string().trim().min(1, "Color is required").max(40, "Color is too long"),
    sizes: z.string().transform((value, ctx) => {
        const sizes = parseSizes(value);
        if (sizes.length === 0 || sizes.length > 12 || sizes.some((s) => s.length > 20)) {
            ctx.addIssue({
                code: "custom",
                message: "List 1 to 12 sizes separated by commas (each up to 20 characters)",
            });
            return z.NEVER;
        }
        return sizes;
    }),
    stock: z
        .string()
        .trim()
        .regex(/^\d{1,5}$/, "Whole number, 0 or more")
        .transform(Number),
    images: imagesField,
});

const editSchema = z.object({
    id: z.string().regex(/^[a-f0-9]{24}$/i, "Invalid product id"),
    name: nameField,
    type: typeField,
    description: descriptionField,
    price: priceField,
    composition: compositionField,
    fabricNotes: fabricNotesField,
    images: imagesField,
});

/** Swatches arrive as "hex:<color name>" fields. */
export function parseColorHexes(
    entries: Iterable<[string, FormDataEntryValue]>,
): { ok: true; hexes: Record<string, string> } | { ok: false; error: string } {
    const hexes: Record<string, string> = {};
    for (const [key, value] of entries) {
        if (!key.startsWith(COLOR_HEX_PREFIX) || typeof value !== "string") continue;
        const color = key.slice(COLOR_HEX_PREFIX.length);
        const hex = value.trim();
        if (hex !== "" && !HEX.test(hex)) return { ok: false, error: `${color}: use a color like #8b7d6b` };
        hexes[color] = hex;
    }
    return { ok: true, hexes };
}

/** Empty percent means no sale. Dates are whole UTC days. */
export function parseSale(
    percentRaw: string,
    startRaw: string,
    endRaw: string,
): { ok: true; sale: SaleWindow | null } | { ok: false; fieldErrors: Record<string, string> } {
    const percentText = percentRaw.trim();
    if (percentText === "") return { ok: true, sale: null };

    const fieldErrors: Record<string, string> = {};
    const percent = /^\d{1,2}$/.test(percentText) ? Number(percentText) : NaN;
    if (!(percent >= MIN_SALE_PERCENT && percent <= MAX_SALE_PERCENT)) {
        fieldErrors.salePercent = `Whole number from ${MIN_SALE_PERCENT} to ${MAX_SALE_PERCENT}`;
    }

    const startText = startRaw.trim();
    const endText = endRaw.trim();
    const start = startText ? parseDay(startText) : undefined;
    const end = endText ? parseDay(endText) : undefined;
    if (start === null) fieldErrors.saleStarts = "Use a valid date";
    if (end === null) fieldErrors.saleEnds = "Use a valid date";
    if (start && end && end < start) fieldErrors.saleEnds = "The end cannot be before the start";

    if (Object.keys(fieldErrors).length > 0) return { ok: false, fieldErrors };

    return {
        ok: true,
        sale: {
            percent,
            ...(start ? { startsAt: start } : {}),
            ...(end ? { endsAt: new Date(end.getTime() + DAY_MS) } : {}),
        },
    };
}

function fieldErrorsOf(error: z.ZodError): Record<string, string> {
    const out: Record<string, string> = {};
    for (const issue of error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!(key in out)) out[key] = issue.message;
    }
    return out;
}

function valuesOf(formData: FormData): Record<string, string> {
    const values: Record<string, string> = {};
    for (const [key, value] of formData.entries()) {
        if (typeof value === "string") values[key] = value;
    }
    return values;
}

function field(formData: FormData, name: string): string {
    const value = formData.get(name);
    return typeof value === "string" ? value : "";
}

export function parseCreateProductForm(formData: FormData): ParseResult<CreateProductInput> {
    const values = valuesOf(formData);
    const name = field(formData, "name");
    const slug = field(formData, "slug").trim() || slugify(name);

    const parsed = createSchema.safeParse({
        name,
        slug,
        type: field(formData, "type"),
        description: field(formData, "description"),
        price: field(formData, "price"),
        composition: field(formData, "composition"),
        fabricNotes: field(formData, "fabricNotes"),
        colorHex: field(formData, "colorHex"),
        color: field(formData, "color"),
        sizes: field(formData, "sizes"),
        stock: field(formData, "stock"),
        images: field(formData, "images"),
    });
    const text = parseTranslations(formData, PRODUCT_TEXT_LIMITS);
    if (!parsed.success || !text.ok) {
        return {
            ok: false,
            fieldErrors: { ...(parsed.success ? {} : fieldErrorsOf(parsed.error)), ...(text.ok ? {} : text.errors) },
            values,
        };
    }

    const { price, ...rest } = parsed.data;
    return {
        ok: true,
        values,
        data: {
            ...rest,
            category: categoryOfType(rest.type),
            priceCents: price,
            translations: text.translations,
            isActive: formData.get("isActive") === "on",
        },
    };
}

export function parseEditProductForm(formData: FormData): ParseResult<EditProductInput> {
    const values = valuesOf(formData);

    const parsed = editSchema.safeParse({
        id: field(formData, "id"),
        name: field(formData, "name"),
        type: field(formData, "type"),
        description: field(formData, "description"),
        price: field(formData, "price"),
        composition: field(formData, "composition"),
        fabricNotes: field(formData, "fabricNotes"),
        images: field(formData, "images"),
    });
    const fieldErrors = parsed.success ? {} : fieldErrorsOf(parsed.error);

    const hexes = parseColorHexes(formData.entries());
    if (!hexes.ok) fieldErrors.colors = hexes.error;

    const text = parseTranslations(formData, PRODUCT_TEXT_LIMITS);
    if (!text.ok) Object.assign(fieldErrors, text.errors);

    const stock = parseStockChanges(formData.entries());
    if (!stock.ok) fieldErrors.stock = stock.error;

    const sale = parseSale(field(formData, "salePercent"), field(formData, "saleStarts"), field(formData, "saleEnds"));
    if (!sale.ok) Object.assign(fieldErrors, sale.fieldErrors);

    if (!parsed.success || !stock.ok || !sale.ok || !hexes.ok || !text.ok) return { ok: false, fieldErrors, values };

    const { price, ...rest } = parsed.data;
    return {
        ok: true,
        values,
        data: {
            ...rest,
            category: categoryOfType(rest.type),
            priceCents: price,
            isActive: formData.get("isActive") === "on",
            sale: sale.sale,
            colorHexes: hexes.hexes,
            translations: text.translations,
            stockChanges: stock.changes,
        },
    };
}

import { z } from "zod";
import { dollarsToCents } from "@/server/lib/money";

export const CATEGORIES = ["clothing", "jewelry"] as const;
export type Category = (typeof CATEGORIES)[number];

export const categorySchema = z.enum(CATEGORIES);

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
    description: string;
    priceCents: number;
    color: string;
    sizes: string[];
    stock: number;
    images: string[];
    isActive: boolean;
};

export type EditProductInput = {
    id: string;
    name: string;
    category: Category;
    description: string;
    priceCents: number;
    images: string[];
    isActive: boolean;
    stockChanges: Record<string, number>;
};

const MAX_PRICE_CENTS = 10_000_000; // $100,000
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const IMAGE_PATH = /^\/products\/[a-z0-9][a-z0-9._-]*\.(?:jpg|jpeg|png|webp|avif)$/i;
export const STOCK_DELTA_PREFIX = "delta:";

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

/**
 * Stock edits are DELTAS ("+5", "-2"), never overwrites: a delta stays correct even if
 * a customer reserved stock while the admin was typing. Fields are named "delta:<SKU>".
 */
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
const categoryField = z.enum(CATEGORIES, { error: "Choose a category" });
const descriptionField = z
    .string()
    .trim()
    .min(10, "Description is too short")
    .max(2000, "Description is too long");

const createSchema = z.object({
    name: nameField,
    slug: z
        .string()
        .trim()
        .min(1, "Slug is required")
        .max(80, "Slug is too long")
        .regex(SLUG, "Use lowercase letters, numbers and dashes"),
    category: categoryField,
    description: descriptionField,
    price: priceField,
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
    category: categoryField,
    description: descriptionField,
    price: priceField,
    images: imagesField,
});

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
        category: field(formData, "category"),
        description: field(formData, "description"),
        price: field(formData, "price"),
        color: field(formData, "color"),
        sizes: field(formData, "sizes"),
        stock: field(formData, "stock"),
        images: field(formData, "images"),
    });
    if (!parsed.success) return { ok: false, fieldErrors: fieldErrorsOf(parsed.error), values };

    const { price, ...rest } = parsed.data;
    return {
        ok: true,
        values,
        data: { ...rest, priceCents: price, isActive: formData.get("isActive") === "on" },
    };
}

export function parseEditProductForm(formData: FormData): ParseResult<EditProductInput> {
    const values = valuesOf(formData);

    const parsed = editSchema.safeParse({
        id: field(formData, "id"),
        name: field(formData, "name"),
        category: field(formData, "category"),
        description: field(formData, "description"),
        price: field(formData, "price"),
        images: field(formData, "images"),
    });
    const fieldErrors = parsed.success ? {} : fieldErrorsOf(parsed.error);

    const stock = parseStockChanges(formData.entries());
    if (!stock.ok) fieldErrors.stock = stock.error;

    if (!parsed.success || !stock.ok) return { ok: false, fieldErrors, values };

    const { price, ...rest } = parsed.data;
    return {
        ok: true,
        values,
        data: {
            ...rest,
            priceCents: price,
            isActive: formData.get("isActive") === "on",
            stockChanges: stock.changes,
        },
    };
}

import {
    CATEGORIES,
    PRODUCT_TYPES,
    categoryOfType,
    categorySchema,
    isProductType,
    type Category,
    type ProductType,
} from "./product.schema";
import type { ProductDTO } from "./product.service";

// Pure functions: the catalog page loads the active products once and narrows them here.
// Fine for a small catalog; move to database queries if it grows to thousands of products.

export type CatalogQuery = {
    category?: Category;
    type?: ProductType;
    size?: string;
    color?: string;
    sale?: boolean;
};

type RawParams = Record<string, string | string[] | undefined>;

const MAX_PARAM_LENGTH = 40;

function first(value: string | string[] | undefined): string | undefined {
    return Array.isArray(value) ? value[0] : value;
}

function cleanText(value: string | string[] | undefined): string | undefined {
    const text = first(value)?.trim();
    return text && text.length <= MAX_PARAM_LENGTH ? text : undefined;
}

/** Anything invalid is dropped, so a hand-edited URL falls back to a wider catalog. */
export function parseCatalogQuery(raw: RawParams): CatalogQuery {
    const rawType = first(raw.type);
    const type = isProductType(rawType) ? rawType : undefined;
    const parsedCategory = categorySchema.safeParse(first(raw.category));
    const category = type ? categoryOfType(type) : parsedCategory.success ? parsedCategory.data : undefined;
    return {
        category,
        type,
        size: cleanText(raw.size),
        color: cleanText(raw.color),
        sale: first(raw.sale) === "1" ? true : undefined,
    };
}

/** Builds a catalog URL from only the parts that are set. A type already implies its category. */
export function catalogHref(query: CatalogQuery): string {
    const params = new URLSearchParams();
    if (query.type) params.set("type", query.type);
    else if (query.category) params.set("category", query.category);
    if (query.size) params.set("size", query.size);
    if (query.color) params.set("color", query.color);
    if (query.sale) params.set("sale", "1");
    const qs = params.toString();
    return qs ? `/products?${qs}` : "/products";
}

const SIZE_ORDER = ["xxs", "xs", "s", "m", "l", "xl", "xxl", "xxxl"];

function sizeRank(size: string): [number, number] {
    const lower = size.toLowerCase();
    const letter = SIZE_ORDER.indexOf(lower);
    if (letter !== -1) return [0, letter];
    if (/^\d+(?:\.\d+)?$/.test(lower)) return [1, Number(lower)];
    return [2, 0];
}

/** XS < S < M < L < XL, then numbers (ring sizes), then anything else alphabetically. */
export function compareSizes(a: string, b: string): number {
    const [groupA, valueA] = sizeRank(a);
    const [groupB, valueB] = sizeRank(b);
    return groupA - groupB || valueA - valueB || a.localeCompare(b);
}

function uniqueCaseInsensitive(values: string[]): string[] {
    const seen = new Map<string, string>();
    for (const value of values) {
        const key = value.toLowerCase();
        if (!seen.has(key)) seen.set(key, value);
    }
    return [...seen.values()];
}

export function buildFacets(products: ProductDTO[]): { sizes: string[]; colors: string[] } {
    const variants = products.flatMap((p) => p.variants);
    return {
        sizes: uniqueCaseInsensitive(variants.map((v) => v.size)).sort(compareSizes),
        colors: uniqueCaseInsensitive(variants.map((v) => v.color)).sort((a, b) => a.localeCompare(b)),
    };
}

/** Size and color must match on the SAME variant, not on different ones. */
export function matchesVariants(product: ProductDTO, filter: { size?: string; color?: string }): boolean {
    if (!filter.size && !filter.color) return true;
    const size = filter.size?.toLowerCase();
    const color = filter.color?.toLowerCase();
    return product.variants.some(
        (v) =>
            (!size || v.size.toLowerCase() === size) && (!color || v.color.toLowerCase() === color),
    );
}

export type CatalogView = {
    visible: ProductDTO[];
    hasSale: boolean;
    categories: Category[];
    types: ProductType[];
    facets: { sizes: string[]; colors: string[] };
};

export function applyCatalogQuery(products: ProductDTO[], query: CatalogQuery): CatalogView {
    const categories = CATEGORIES.filter((c) => products.some((p) => p.category === c));

    const inCategory = query.category ? products.filter((p) => p.category === query.category) : products;
    const types = CATEGORIES.flatMap((c) => Object.keys(PRODUCT_TYPES[c]) as ProductType[]).filter((t) =>
        inCategory.some((p) => p.type === t),
    );

    const byType = query.type ? inCategory.filter((p) => p.type === query.type) : inCategory;
    const scoped = query.sale ? byType.filter((p) => p.percentOff) : byType;
    return {
        visible: scoped.filter((p) => matchesVariants(p, query)),
        hasSale: products.some((p) => p.percentOff),
        categories,
        types,
        facets: buildFacets(scoped),
    };
}

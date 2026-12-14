import { describe, expect, it } from "vitest";
import {
    applyCatalogQuery,
    buildFacets,
    catalogHref,
    compareSizes,
    matchesVariants,
    parseCatalogQuery,
} from "@/server/modules/products/product.catalog";
import type { ProductDTO } from "@/server/modules/products/product.service";

function product(over: Omit<Partial<ProductDTO>, "variants"> & { variants: [string, string][] }): ProductDTO {
    const { variants, ...rest } = over;
    return {
        id: rest.slug ?? "x",
        slug: "x",
        name: "X",
        category: "clothing",
        description: "d",
        priceCents: 100,
        currency: "usd",
        images: [],
        inStock: true,
        ...rest,
        variants: variants.map(([size, color], i) => ({ sku: `S${i}`, size, color, inStock: true })),
    };
}

const shirt = product({ slug: "shirt", type: "shirts", variants: [["S", "Ivory"], ["M", "Ivory"]] });
const trousers = product({ slug: "trousers", type: "trousers", variants: [["M", "Graphite"], ["L", "Black"]] });
const ring = product({ slug: "ring", category: "jewelry", type: "rings", variants: [["7", "Gold"], ["6", "Silver"]] });
const all = [shirt, trousers, ring];

describe("parseCatalogQuery", () => {
    it("derives the category from a type", () => {
        expect(parseCatalogQuery({ type: "rings" })).toMatchObject({ type: "rings", category: "jewelry" });
    });
    it("drops invalid values", () => {
        expect(parseCatalogQuery({ type: "hats", category: "toys", size: "x".repeat(50) })).toEqual({
            category: undefined,
            type: undefined,
            size: undefined,
            color: undefined,
        });
    });
    it("takes the first of repeated params", () => {
        expect(parseCatalogQuery({ size: ["M", "L"] }).size).toBe("M");
    });
});

describe("catalogHref", () => {
    it("is /products with no filters", () => {
        expect(catalogHref({})).toBe("/products");
    });
    it("prefers type over category and encodes values", () => {
        expect(catalogHref({ category: "clothing", type: "shirts", color: "Dove Grey" })).toBe(
            "/products?type=shirts&color=Dove+Grey",
        );
    });
});

describe("compareSizes", () => {
    it("orders letters, then numbers, then the rest", () => {
        const sizes = ["XL", "One size", "10", "S", "7", "M", "XS", "L"];
        expect(sizes.sort(compareSizes)).toEqual(["XS", "S", "M", "L", "XL", "7", "10", "One size"]);
    });
});

describe("matchesVariants", () => {
    it("requires size and color on the same variant", () => {
        expect(matchesVariants(trousers, { size: "M", color: "Black" })).toBe(false);
        expect(matchesVariants(trousers, { size: "L", color: "black" })).toBe(true);
    });
    it("matches everything without a filter", () => {
        expect(matchesVariants(trousers, {})).toBe(true);
    });
});

describe("buildFacets", () => {
    it("collects unique sorted sizes and colors", () => {
        expect(buildFacets([shirt, trousers])).toEqual({
            sizes: ["S", "M", "L"],
            colors: ["Black", "Graphite", "Ivory"],
        });
    });
});

describe("applyCatalogQuery", () => {
    it("shows everything with no query and lists types that exist", () => {
        const view = applyCatalogQuery(all, {});
        expect(view.visible).toHaveLength(3);
        expect(view.categories).toEqual(["clothing", "jewelry"]);
        expect(view.types).toEqual(["shirts", "trousers", "rings"]);
    });
    it("narrows types and facets to the chosen category", () => {
        const view = applyCatalogQuery(all, { category: "jewelry" });
        expect(view.types).toEqual(["rings"]);
        expect(view.facets.sizes).toEqual(["6", "7"]);
    });
    it("filters by type, size and color together", () => {
        const view = applyCatalogQuery(all, { type: "shirts", size: "S", color: "Ivory" });
        expect(view.visible.map((p) => p.slug)).toEqual(["shirt"]);
    });
    it("returns nothing when the filters do not match", () => {
        expect(applyCatalogQuery(all, { type: "shirts", color: "Gold" }).visible).toEqual([]);
    });
    it("a new product with a new size and color shows up in the facets", () => {
        const fresh = product({ slug: "new", type: "shirts", variants: [["XXL", "Navy"]] });
        const view = applyCatalogQuery([...all, fresh], { type: "shirts" });
        expect(view.facets.sizes).toContain("XXL");
        expect(view.facets.colors).toContain("Navy");
    });
});

describe("sale filter", () => {
    const onSale = product({ slug: "deal", type: "shirts", variants: [["M", "Ivory"]], percentOff: 20, compareAtCents: 200 });

    it("keeps only discounted products and reports that a sale exists", () => {
        const view = applyCatalogQuery([...all, onSale], { sale: true });
        expect(view.visible.map((p) => p.slug)).toEqual(["deal"]);
        expect(view.hasSale).toBe(true);
        expect(applyCatalogQuery(all, {}).hasSale).toBe(false);
    });

    it("is parsed from the URL and kept in links", () => {
        expect(parseCatalogQuery({ sale: "1" }).sale).toBe(true);
        expect(parseCatalogQuery({ sale: "yes" }).sale).toBeUndefined();
        expect(catalogHref({ sale: true })).toBe("/products?sale=1");
    });
});

import { describe, expect, it } from "vitest";
import {
    parseCreateProductForm,
    parseSizes,
    slugify,
} from "@/server/modules/products/product.schema";

function form(entries: Record<string, string>): FormData {
    const fd = new FormData();
    for (const [k, v] of Object.entries(entries)) fd.set(k, v);
    return fd;
}

const valid = {
    name: "Wool Coat",
    slug: "",
    type: "shirts",
    price: "249.90",
    description: "A warm coat made of wool.",
    color: "Grey",
    sizes: "S, M, L",
    stock: "5",
    images: "/products/wool-coat.jpg",
    isActive: "on",
};

describe("slugify", () => {
    it("lowercases, strips accents and symbols", () => {
        expect(slugify("  Café Ring #1!  ")).toBe("cafe-ring-1");
    });
    it("returns empty string for non-Latin input", () => {
        expect(slugify("コート")).toBe("");
    });
});

describe("parseSizes", () => {
    it("trims, drops empties and case-insensitive duplicates", () => {
        expect(parseSizes("S, m,, M ,L\nXL")).toEqual(["S", "m", "L", "XL"]);
    });
});

describe("parseCreateProductForm", () => {
    it("accepts a valid form and generates slug and cents", () => {
        const r = parseCreateProductForm(form(valid));
        expect(r.ok).toBe(true);
        if (!r.ok) return;
        expect(r.data).toMatchObject({
            slug: "wool-coat",
            type: "shirts",
            category: "clothing",
            priceCents: 24990,
            sizes: ["S", "M", "L"],
            stock: 5,
            images: ["/products/wool-coat.jpg"],
            isActive: true,
        });
    });

    it("isActive is false when the checkbox is absent", () => {
        const { isActive: _omit, ...rest } = valid;
        void _omit;
        const r = parseCreateProductForm(form(rest));
        expect(r.ok && r.data.isActive).toBe(false);
    });

    it.each([
        ["price", "0", "price"],
        ["price", "abc", "price"],
        ["price", "100000.01", "price"],
        ["type", "hats", "type"],
        ["stock", "-1", "stock"],
        ["sizes", "", "sizes"],
        ["images", "https://evil.example/x.jpg", "images"],
        ["images", "/products/../secret.jpg", "images"],
        ["slug", "Bad Slug", "slug"],
        ["description", "short", "description"],
    ])("rejects %s=%j", (key, value, errorKey) => {
        const r = parseCreateProductForm(form({ ...valid, [key]: value }));
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.fieldErrors).toHaveProperty(errorKey);
    });

    it("returns typed values back so the form can be re-filled", () => {
        const r = parseCreateProductForm(form({ ...valid, price: "abc" }));
        expect(r.ok).toBe(false);
        expect(r.values.name).toBe("Wool Coat");
    });

    it("rejects more than 12 sizes", () => {
        const sizes = Array.from({ length: 13 }, (_, i) => `S${i}`).join(",");
        expect(parseCreateProductForm(form({ ...valid, sizes })).ok).toBe(false);
    });
});

describe("type decides the category", () => {
    it("derives jewelry from a jewelry type", () => {
        const r = parseCreateProductForm(form({ ...valid, type: "rings" }));
        expect(r.ok && r.data.category).toBe("jewelry");
    });
});

describe("parseCreateProductForm: material and swatch", () => {
    it("accepts optional composition, fabric notes and a hex color", () => {
        const r = parseCreateProductForm(
            form({ ...valid, composition: "100% wool", fabricNotes: "Soft twill.", colorHex: "#8b7d6b" }),
        );
        expect(r.ok).toBe(true);
        if (!r.ok) return;
        expect(r.data.composition).toBe("100% wool");
        expect(r.data.colorHex).toBe("#8b7d6b");
    });

    it("treats the new fields as optional", () => {
        const r = parseCreateProductForm(form(valid));
        expect(r.ok).toBe(true);
        if (!r.ok) return;
        expect(r.data.composition).toBe("");
        expect(r.data.colorHex).toBe("");
    });

    it.each(["red", "#fff", "8b7d6b", "#8b7d6bff", "#gggggg"])("rejects hex %j", (colorHex) => {
        const r = parseCreateProductForm(form({ ...valid, colorHex }));
        expect(r.ok).toBe(false);
    });

    it("rejects too long text", () => {
        expect(parseCreateProductForm(form({ ...valid, composition: "x".repeat(121) })).ok).toBe(false);
        expect(parseCreateProductForm(form({ ...valid, fabricNotes: "x".repeat(601) })).ok).toBe(false);
    });
});

import { describe, expect, it } from "vitest";
import {
    parseEditProductForm,
    parseStockChanges,
} from "@/server/modules/products/product.schema";

const ID = "a".repeat(24);

function form(entries: Record<string, string>): FormData {
    const fd = new FormData();
    for (const [k, v] of Object.entries(entries)) fd.set(k, v);
    return fd;
}

const valid = {
    id: ID,
    name: "Wool Coat",
    type: "coats",
    price: "249.90",
    description: "A warm coat made of wool.",
    images: "/products/wool-coat.jpg",
    isActive: "on",
};

describe("parseStockChanges", () => {
    it("parses signed deltas and skips empty and zero", () => {
        const r = parseStockChanges(
            Object.entries({ "delta:A-S": "+5", "delta:A-M": "-2", "delta:A-L": "", "delta:A-XL": "0", name: "x" }),
        );
        expect(r).toEqual({ ok: true, changes: { "A-S": 5, "A-M": -2 } });
    });

    it.each(["abc", "1.5", "++3", "100000", "5 5"])("rejects %j", (value) => {
        expect(parseStockChanges([["delta:A-S", value]]).ok).toBe(false);
    });
});

describe("parseEditProductForm", () => {
    it("accepts a valid form with stock deltas", () => {
        const r = parseEditProductForm(form({ ...valid, "delta:COAT-S": "+3" }));
        expect(r.ok).toBe(true);
        if (!r.ok) return;
        expect(r.data.priceCents).toBe(24990);
        expect(r.data.type).toBe("coats");
        expect(r.data.category).toBe("clothing");
        expect(r.data.stockChanges).toEqual({ "COAT-S": 3 });
    });

    it("rejects an invalid id", () => {
        const r = parseEditProductForm(form({ ...valid, id: "not-an-id" }));
        expect(r.ok).toBe(false);
    });

    it("reports a stock error together with other field errors", () => {
        const r = parseEditProductForm(form({ ...valid, price: "0", "delta:COAT-S": "abc" }));
        expect(r.ok).toBe(false);
        if (!r.ok) {
            expect(r.fieldErrors).toHaveProperty("price");
            expect(r.fieldErrors).toHaveProperty("stock");
        }
    });
});

describe("parseEditProductForm: swatches", () => {
    it("collects hex values per color and allows clearing", () => {
        const r = parseEditProductForm(form({ ...valid, "hex:Dove Grey": "#b4b5b6", "hex:Ivory": "" }));
        expect(r.ok).toBe(true);
        if (!r.ok) return;
        expect(r.data.colorHexes).toEqual({ "Dove Grey": "#b4b5b6", Ivory: "" });
    });

    it("rejects an invalid hex value", () => {
        const r = parseEditProductForm(form({ ...valid, "hex:Ivory": "ivory" }));
        expect(r.ok).toBe(false);
        if (r.ok) return;
        expect(r.fieldErrors.colors).toContain("Ivory");
    });
});

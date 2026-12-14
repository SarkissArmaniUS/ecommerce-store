import { describe, expect, it } from "vitest";
import { isSaleActive, priceInfo } from "@/server/modules/products/pricing";
import { dayString } from "@/server/lib/day";
import { parseSale } from "@/server/modules/products/product.schema";

const NOW = new Date("2026-12-14T12:00:00.000Z");
const day = (s: string) => new Date(`${s}T00:00:00.000Z`);

describe("priceInfo", () => {
    it("returns the regular price without a sale", () => {
        expect(priceInfo(10000, null, NOW)).toEqual({ priceCents: 10000 });
        expect(priceInfo(10000, undefined, NOW)).toEqual({ priceCents: 10000 });
    });

    it("applies the percentage in whole cents", () => {
        expect(priceInfo(10000, { percent: 20 }, NOW)).toEqual({
            priceCents: 8000,
            compareAtCents: 10000,
            percentOff: 20,
        });
        // 999 * 0.85 = 849.15 -> 849
        expect(priceInfo(999, { percent: 15 }, NOW).priceCents).toBe(849);
        // 1005 * 0.5 = 502.5 -> rounds to 503
        expect(priceInfo(1005, { percent: 50 }, NOW).priceCents).toBe(503);
    });

    it("never goes below one cent and never costs more than the regular price", () => {
        expect(priceInfo(1, { percent: 90 }, NOW)).toEqual({ priceCents: 1 });
        expect(priceInfo(2, { percent: 90 }, NOW).priceCents).toBeGreaterThanOrEqual(1);
    });

    it("ignores invalid percentages", () => {
        expect(priceInfo(10000, { percent: 0 }, NOW)).toEqual({ priceCents: 10000 });
        expect(priceInfo(10000, { percent: 95 }, NOW)).toEqual({ priceCents: 10000 });
        expect(priceInfo(10000, { percent: 12.5 }, NOW)).toEqual({ priceCents: 10000 });
    });
});

describe("isSaleActive", () => {
    it("respects start and end, with an exclusive end", () => {
        const sale = { percent: 10, startsAt: day("2026-12-14"), endsAt: day("2026-12-15") };
        expect(isSaleActive(sale, new Date("2026-12-13T23:59:59.999Z"))).toBe(false);
        expect(isSaleActive(sale, new Date("2026-12-14T00:00:00.000Z"))).toBe(true);
        expect(isSaleActive(sale, new Date("2026-12-14T23:59:59.999Z"))).toBe(true);
        expect(isSaleActive(sale, new Date("2026-12-15T00:00:00.000Z"))).toBe(false);
    });
});

describe("parseSale", () => {
    it("empty percent removes the sale", () => {
        expect(parseSale("", "2026-12-01", "")).toEqual({ ok: true, sale: null });
    });

    it("the last day is inclusive", () => {
        const r = parseSale("25", "2026-12-14", "2026-12-20");
        expect(r.ok && r.sale).toEqual({
            percent: 25,
            startsAt: day("2026-12-14"),
            endsAt: day("2026-12-21"),
        });
        expect(dayString(day("2026-12-21"), true)).toBe("2026-12-20");
    });

    it.each(["0", "91", "abc", "12.5", "-5", "100"])("rejects percent %j", (percent) => {
        const r = parseSale(percent, "", "");
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.fieldErrors).toHaveProperty("salePercent");
    });

    it("rejects impossible dates and an end before the start", () => {
        const bad = parseSale("10", "2026-02-30", "");
        expect(bad.ok).toBe(false);
        const reversed = parseSale("10", "2026-12-20", "2026-12-10");
        expect(reversed.ok).toBe(false);
        if (!reversed.ok) expect(reversed.fieldErrors).toHaveProperty("saleEnds");
    });
});

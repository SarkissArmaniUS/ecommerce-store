import { ObjectId } from "mongodb";
import { describe, expect, it } from "vitest";
import { DEMO_SESSION_PREFIX, buildDemoOrders, type DemoProduct } from "../scripts/demo-orders";

const products: DemoProduct[] = [
    {
        _id: new ObjectId(),
        slug: "blazer",
        name: "Blazer",
        priceCents: 129000,
        currency: "usd",
        variants: [
            { sku: "BLZ-1", color: "Taupe", size: "M" },
            { sku: "BLZ-2", color: "Taupe", size: "L" },
        ],
    },
    {
        _id: new ObjectId(),
        slug: "ring",
        name: "Ring",
        priceCents: 45000,
        currency: "usd",
        variants: [{ sku: "RNG-1", color: "Gold", size: "One size" }],
    },
];

const NOW = new Date("2026-12-26T12:00:00Z");

describe("buildDemoOrders", () => {
    const orders = buildDemoOrders(products, NOW);

    it("covers every status", () => {
        const statuses = new Set(orders.map((o) => o.status));
        for (const s of ["pending", "paid", "shipped", "cancelled", "refunded"]) expect(statuses.has(s as never)).toBe(true);
    });

    it("has totals equal to the sum of the lines", () => {
        for (const o of orders) {
            expect(o.totalCents).toBe(o.items.reduce((sum, i) => sum + i.unitPriceCents * i.qty, 0));
        }
    });

    it("uses unique demo session ids and example emails", () => {
        const ids = orders.map((o) => o.stripeSessionId);
        expect(new Set(ids).size).toBe(ids.length);
        expect(ids.every((id) => id.startsWith(DEMO_SESSION_PREFIX))).toBe(true);
        expect(orders.every((o) => o.email.endsWith("@example.com"))).toBe(true);
    });

    it("keeps pending reservations in the future and others in the past", () => {
        for (const o of orders) {
            if (o.status === "pending") expect(o.expiresAt.getTime()).toBeGreaterThan(NOW.getTime());
            else expect(o.createdAt.getTime()).toBeLessThan(NOW.getTime());
        }
    });

    it("is deterministic", () => {
        expect(buildDemoOrders(products, NOW)).toEqual(orders);
    });

    it("fails without products", () => {
        expect(() => buildDemoOrders([], NOW)).toThrow();
    });
});

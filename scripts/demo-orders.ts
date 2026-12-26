import type { ObjectId } from "mongodb";

export type DemoProduct = {
    _id: ObjectId;
    slug: string;
    name: string;
    priceCents: number;
    currency: string;
    variants: { sku: string; color: string; size: string }[];
};

type Status = "pending" | "paid" | "shipped" | "cancelled" | "refunded";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
export const RESERVATION_MS = 30 * MINUTE;
export const DEMO_SESSION_PREFIX = "demo_";

// How many demo orders to create per status.
const PLAN: Record<Status, number> = { shipped: 8, paid: 4, pending: 2, cancelled: 3, refunded: 2 };

const CUSTOMERS = [
    "anna.rossi@example.com",
    "lukas.meyer@example.com",
    "claire.dubois@example.com",
    "marco.bianchi@example.com",
    "sofia.martin@example.com",
    "jonas.keller@example.com",
    "elena.conti@example.com",
    "paul.moreau@example.com",
];

// Small deterministic generator so the demo data looks the same on every run.
function mulberry32(seed: number) {
    let a = seed;
    return () => {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export function buildDemoOrders(products: DemoProduct[], now = new Date()) {
    const rand = mulberry32(42);
    const pick = <T,>(list: T[]): T => list[Math.floor(rand() * list.length)];
    const usable = products.filter((p) => p.variants.length > 0);
    if (usable.length === 0) throw new Error("No products with variants: run `npm run seed` first");

    const statuses = (Object.entries(PLAN) as [Status, number][]).flatMap(([status, n]) =>
        Array.from({ length: n }, () => status),
    );

    return statuses.map((status, index) => {
        const lines = 1 + Math.floor(rand() * 3);
        const items = Array.from({ length: lines }, () => {
            const product = pick(usable);
            const variant = pick(product.variants);
            return {
                productId: product._id,
                sku: variant.sku,
                slug: product.slug,
                name: product.name,
                color: variant.color,
                size: variant.size,
                unitPriceCents: product.priceCents,
                qty: 1 + Math.floor(rand() * 2),
            };
        });

        // Pending orders are fresh (their reservation is still running); the rest are spread over 4 weeks.
        const ageMs = status === "pending" ? (3 + index) * MINUTE : (1 + rand() * 27) * DAY;
        const createdAt = new Date(now.getTime() - ageMs);
        const updatedAt =
            status === "pending" ? createdAt : new Date(createdAt.getTime() + (1 + rand() * 2) * 60 * MINUTE);

        return {
            items,
            totalCents: items.reduce((sum, i) => sum + i.unitPriceCents * i.qty, 0),
            currency: items.length > 0 ? usable[0].currency : "usd",
            status,
            stripeSessionId: `${DEMO_SESSION_PREFIX}${String(index + 1).padStart(3, "0")}`,
            email: pick(CUSTOMERS),
            expiresAt: new Date(createdAt.getTime() + RESERVATION_MS),
            createdAt,
            updatedAt,
        };
    });
}

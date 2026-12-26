import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { MAX_QTY } from "@/components/cart/cart-store";
import { auth } from "@/server/lib/auth";
import { routing } from "@/i18n/routing";
import { clientIp, rateLimit } from "@/server/lib/rate-limit";
import { OrderError } from "@/server/modules/orders/order.service";
import { createCheckoutSession } from "@/server/modules/payments/checkout.service";

// Unknown keys (e.g. a "price" field) are stripped: the server never reads prices from the client.
const bodySchema = z.object({
    items: z
        .array(
            z.object({
                sku: z.string().min(1).max(64),
                qty: z.int().min(1).max(MAX_QTY),
            }),
        )
        .min(1)
        .max(50),
    // Language of the checkout pages; anything else falls back to English.
    locale: z.string().optional(),
});

// Guests can check out too: a failed session lookup must never block a purchase.
async function currentUser(): Promise<{ userId?: string; email?: string }> {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        return session ? { userId: session.user.id, email: session.user.email } : {};
    } catch (err) {
        console.error("session lookup failed, continuing as guest", err);
        return {};
    }
}

export async function POST(req: Request) {
    // Each checkout reserves stock and creates a Stripe session, so limit it before anything else.
    const limited = await rateLimit("checkout", clientIp(await headers()), { limit: 10, windowSeconds: 60 });
    if (!limited.ok) {
        return NextResponse.json(
            { error: "Too many requests. Please try again in a minute.", code: "RATE_LIMITED" },
            { status: 429, headers: { "Retry-After": String(limited.retryAfter) } },
        );
    }

    let json: unknown;
    try {
        json = await req.json();
    } catch {
        return NextResponse.json({ error: "Invalid request", code: "INVALID_CART" }, { status: 400 });
    }

    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
        return NextResponse.json({ error: "Invalid cart", code: "INVALID_CART" }, { status: 400 });
    }

    // Merge duplicate SKUs so the same item cannot bypass MAX_QTY by appearing twice.
    const merged = new Map<string, number>();
    for (const { sku, qty } of parsed.data.items) {
        merged.set(sku, (merged.get(sku) ?? 0) + qty);
    }
    const items = [...merged].map(([sku, qty]) => ({ sku, qty }));
    if (items.some((i) => i.qty > MAX_QTY)) {
        return NextResponse.json({ error: "Invalid cart", code: "INVALID_CART" }, { status: 400 });
    }

    const locale = routing.locales.find((l) => l === parsed.data.locale) ?? routing.defaultLocale;

    try {
        const { url } = await createCheckoutSession({ items, locale, ...(await currentUser()) });
        return NextResponse.json({ url });
    } catch (err) {
        if (err instanceof OrderError) {
            return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
        }
        console.error("checkout failed", err);
        return NextResponse.json({ error: "Something went wrong", code: "SERVER" }, { status: 500 });
    }
}
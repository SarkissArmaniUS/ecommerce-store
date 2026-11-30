import { NextResponse } from "next/server";
import { z } from "zod";
import { MAX_QTY } from "@/components/cart/cart-store";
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
});

export async function POST(req: Request) {
    // TODO step 10: rate limit before anything else.

    let json: unknown;
    try {
        json = await req.json();
    } catch {
        return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
        return NextResponse.json({ error: "Invalid cart" }, { status: 400 });
    }

    // Merge duplicate SKUs so the same item cannot bypass MAX_QTY by appearing twice.
    const merged = new Map<string, number>();
    for (const { sku, qty } of parsed.data.items) {
        merged.set(sku, (merged.get(sku) ?? 0) + qty);
    }
    const items = [...merged].map(([sku, qty]) => ({ sku, qty }));
    if (items.some((i) => i.qty > MAX_QTY)) {
        return NextResponse.json({ error: "Invalid cart" }, { status: 400 });
    }

    try {
        // TODO step 8: pass userId/email from the Better Auth session when signed in.
        const { url } = await createCheckoutSession({ items });
        return NextResponse.json({ url });
    } catch (err) {
        if (err instanceof OrderError) {
            return NextResponse.json({ error: err.message }, { status: err.status });
        }
        console.error("checkout failed", err);
        return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
    }
}
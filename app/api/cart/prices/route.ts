import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { routing } from "@/i18n/routing";
import { clientIp, rateLimit } from "@/server/lib/rate-limit";
import { getCurrentPrices } from "@/server/modules/products/product.service";

const bodySchema = z.object({
    skus: z.array(z.string().min(1).max(64)).min(1).max(50),
    locale: z.string().optional(),
});

// Public data only (price and availability of items the visitor already holds).
export async function POST(req: Request) {
    const limited = await rateLimit("cart-prices", clientIp(await headers()), { limit: 30, windowSeconds: 60 });
    if (!limited.ok) {
        return NextResponse.json(
            { error: "Too many requests" },
            { status: 429, headers: { "Retry-After": String(limited.retryAfter) } },
        );
    }

    let json: unknown;
    try {
        json = await req.json();
    } catch {
        return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
        return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    try {
        const locale = routing.locales.find((l) => l === parsed.data.locale) ?? routing.defaultLocale;
        const prices = await getCurrentPrices(parsed.data.skus, locale);
        return NextResponse.json({ prices }, { headers: { "Cache-Control": "no-store" } });
    } catch (err) {
        console.error("cart prices failed", err);
        return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
    }
}

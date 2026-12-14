"use client";

import { useEffect, useState } from "react";
import { cartStore, type CartItem } from "./cart-store";

export type PriceChange = {
    sku: string;
    name: string;
    fromCents: number;
    toCents: number;
    currency: string;
};

export type PriceNotice = { changes: PriceChange[]; unavailable: string[] };

type PriceResponse = {
    prices?: Record<string, { priceCents: number; currency: string; available: boolean }>;
};

/**
 * Asks the server for the current price of every cart item once the cart is shown.
 * Changed prices are written back to the cart and reported, so the total the customer sees
 * matches what Stripe will charge.
 */
export function usePriceSync(items: CartItem[], ready: boolean) {
    const [notice, setNotice] = useState<PriceNotice | null>(null);
    const skuKey = items.map((i) => i.sku).sort().join(",");

    useEffect(() => {
        if (!ready || !skuKey) return;
        let cancelled = false;

        fetch("/api/cart/prices", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ skus: skuKey.split(",") }),
        })
            .then((res) => (res.ok ? (res.json() as Promise<PriceResponse>) : null))
            .then((data) => {
                if (cancelled || !data?.prices) return;

                const changes: PriceChange[] = [];
                const unavailable: string[] = [];
                const updates: Record<string, number> = {};
                for (const item of cartStore.getSnapshot()) {
                    const live = data.prices[item.sku];
                    if (!live || !live.available) {
                        unavailable.push(item.name);
                    } else if (live.priceCents !== item.priceCents) {
                        changes.push({
                            sku: item.sku,
                            name: item.name,
                            fromCents: item.priceCents,
                            toCents: live.priceCents,
                            currency: live.currency,
                        });
                        updates[item.sku] = live.priceCents;
                    }
                }

                if (changes.length > 0) cartStore.updatePrices(updates);
                if (changes.length > 0 || unavailable.length > 0) setNotice({ changes, unavailable });
            })
            .catch(() => {
                // offline or server error: keep showing the stored prices, Stripe still charges the right amount
            });

        return () => {
            cancelled = true;
        };
    }, [ready, skuKey]);

    return { notice, dismiss: () => setNotice(null) };
}

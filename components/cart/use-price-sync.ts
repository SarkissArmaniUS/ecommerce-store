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
    prices?: Record<string, { priceCents: number; currency: string; available: boolean; name?: string }>;
};

/** Refreshes cart prices from the server and reports changes. */
export function usePriceSync(items: CartItem[], ready: boolean, locale: string) {
    const [notice, setNotice] = useState<PriceNotice | null>(null);
    const skuKey = items.map((i) => i.sku).sort().join(",");

    useEffect(() => {
        if (!ready || !skuKey) return;
        let cancelled = false;

        fetch("/api/cart/prices", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ skus: skuKey.split(","), locale }),
        })
            .then((res) => (res.ok ? (res.json() as Promise<PriceResponse>) : null))
            .then((data) => {
                if (cancelled || !data?.prices) return;

                const changes: PriceChange[] = [];
                const unavailable: string[] = [];
                const updates: Record<string, number> = {};
                const names: Record<string, string> = {};
                for (const item of cartStore.getSnapshot()) {
                    const live = data.prices[item.sku];
                    if (!live || !live.available) {
                        unavailable.push(item.name);
                    } else {
                        // Show the product name in the current language.
                        if (live.name && live.name !== item.name) names[item.sku] = live.name;
                    }
                    if (live && live.available && live.priceCents !== item.priceCents) {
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

                if (Object.keys(names).length > 0) cartStore.updateNames(names);
                if (changes.length > 0) cartStore.updatePrices(updates);
                if (changes.length > 0 || unavailable.length > 0) setNotice({ changes, unavailable });
            })
            .catch(() => {
                // offline or server error: keep showing the stored prices, Stripe still charges the right amount
            });

        return () => {
            cancelled = true;
        };
    }, [ready, skuKey, locale]);

    return { notice, dismiss: () => setNotice(null) };
}

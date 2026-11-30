"use client";

import { useSyncExternalStore } from "react";
import { cartStore } from "./cart-store";

const noopSubscribe = () => () => {};

export function useCart() {
    const items = useSyncExternalStore(
        cartStore.subscribe,
        cartStore.getSnapshot,
        cartStore.getServerSnapshot,
    );
    // false during SSR/hydration: avoids flashing "cart is empty"
    const ready = useSyncExternalStore(
        noopSubscribe,
        () => true,
        () => false,
    );

    const count = items.reduce((sum, i) => sum + i.qty, 0);
    const subtotalCents = items.reduce((sum, i) => sum + i.priceCents * i.qty, 0);

    return { items, count, subtotalCents, ready };
}
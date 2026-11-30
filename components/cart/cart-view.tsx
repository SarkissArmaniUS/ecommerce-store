"use client";

import Link from "next/link";
import { useState } from "react";
import { formatPrice } from "@/components/shop/product-card";
import { ProductImage } from "@/components/shop/product-image";
import { cartStore, MAX_QTY } from "./cart-store";
import { useCart } from "./use-cart";

export function CartView() {
    const { items, subtotalCents, ready } = useCart();
    const [pending, setPending] = useState(false);
    const [error, setError] = useState<string | null>(null);

    if (!ready) {
        return <div className="mt-10 h-40 animate-pulse bg-border" aria-hidden />;
    }

    if (items.length === 0) {
        return (
            <div className="mt-10">
                <p className="text-muted">Your cart is empty.</p>
                <Link href="/products" className="mt-6 inline-block border-b border-foreground pb-1 text-sm">
                    Continue shopping
                </Link>
            </div>
        );
    }

    const currency = items[0].currency;

    async function checkout() {
        setPending(true);
        setError(null);
        try {
            // only sku + qty leave the browser; the server reads prices from the database
            const res = await fetch("/api/checkout", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    items: items.map(({ sku, qty }) => ({ sku, qty })),
                }),
            });
            const data = await res.json().catch(() => null);
            if (!res.ok || !data?.url) {
                setError(data?.error ?? "Checkout is unavailable. Please try again.");
                setPending(false);
                return;
            }
            window.location.assign(data.url);
        } catch {
            setError("Network error. Please try again.");
            setPending(false);
        }
    }

    return (
        <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_20rem]">
            <ul className="divide-y divide-border border-y border-border">
                {items.map((item) => (
                    <li key={item.sku} className="flex gap-4 py-6">
                        <div className="w-24 shrink-0">
                            <ProductImage src={item.image} alt={item.name} sizes="96px" />
                        </div>

                        <div className="flex flex-1 flex-col justify-between gap-4">
                            <div className="flex justify-between gap-4">
                                <div>
                                    <Link href={`/products/${item.slug}`} className="text-sm hover:underline">
                                        {item.name}
                                    </Link>
                                    <p className="mt-1 text-sm text-muted">
                                        {item.color} · {item.size}
                                    </p>
                                </div>
                                <p className="text-sm">
                                    {formatPrice(item.priceCents * item.qty, item.currency)}
                                </p>
                            </div>

                            <div className="flex items-center justify-between">
                                <div className="inline-flex items-center border border-border">
                                    <button
                                        type="button"
                                        aria-label={`Decrease quantity of ${item.name}`}
                                        className="h-9 w-9 disabled:text-muted"
                                        disabled={item.qty <= 1}
                                        onClick={() => cartStore.setQty(item.sku, item.qty - 1)}
                                    >
                                        −
                                    </button>
                                    <span className="w-8 text-center text-sm" aria-live="polite">
                    {item.qty}
                  </span>
                                    <button
                                        type="button"
                                        aria-label={`Increase quantity of ${item.name}`}
                                        className="h-9 w-9 disabled:text-muted"
                                        disabled={item.qty >= MAX_QTY}
                                        onClick={() => cartStore.setQty(item.sku, item.qty + 1)}
                                    >
                                        +
                                    </button>
                                </div>
                                <button
                                    type="button"
                                    className="text-sm text-muted hover:text-foreground"
                                    onClick={() => cartStore.remove(item.sku)}
                                >
                                    Remove
                                </button>
                            </div>
                        </div>
                    </li>
                ))}
            </ul>

            <aside className="h-fit border border-border bg-surface p-6">
                <div className="flex justify-between text-sm">
                    <span>Subtotal</span>
                    <span>{formatPrice(subtotalCents, currency)}</span>
                </div>
                <p className="mt-2 text-xs text-muted">
                    The final price is confirmed at checkout.
                </p>
                <button
                    type="button"
                    onClick={checkout}
                    disabled={pending}
                    className="mt-6 w-full bg-foreground px-8 py-3 text-sm text-background transition-colors hover:bg-foreground/85 disabled:opacity-60"
                >
                    {pending ? "Redirecting…" : "Checkout"}
                </button>
                {error && (
                    <p role="alert" className="mt-4 text-sm text-red-700">
                        {error}
                    </p>
                )}
            </aside>
        </div>
    );
}
import type { Metadata } from "next";
import { CartView } from "@/components/cart/cart-view";

export const metadata: Metadata = {
    title: "Cart",
    robots: { index: false },
};

export default function CartPage() {
    return (
        <div className="mx-auto max-w-6xl px-6 py-12">
            <h1 className="font-display text-4xl">Cart</h1>
            <CartView />
        </div>
    );
}
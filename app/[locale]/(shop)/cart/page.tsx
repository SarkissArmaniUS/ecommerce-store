import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { CartView } from "@/components/cart/cart-view";
import { parseLocale } from "@/i18n/locale";

export const metadata: Metadata = {
    title: "Cart",
    robots: { index: false },
};

export default async function CartPage(props: PageProps<"/[locale]/cart">) {
    const locale = parseLocale((await props.params).locale);
    setRequestLocale(locale);

    return (
        <div className="mx-auto max-w-6xl px-6 py-12">
            <h1 className="font-display text-4xl">Cart</h1>
            <CartView />
        </div>
    );
}
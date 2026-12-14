import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ClearCart } from "@/components/cart/clear-cart";
import { parseLocale } from "@/i18n/locale";

export const metadata: Metadata = {
    title: "Thank you",
    robots: { index: false },
};

// This page never claims that payment succeeded: only the signed Stripe webhook does that.
export default async function CheckoutSuccessPage(props: PageProps<"/[locale]/checkout/success">) {
    const locale = parseLocale((await props.params).locale);
    setRequestLocale(locale);

    return (
        <div className="mx-auto flex max-w-xl flex-col items-start gap-6 px-6 py-24">
            <ClearCart />
            <h1 className="font-display text-4xl">Thank you</h1>
            <p className="text-muted">
                We received your order and are waiting for the payment confirmation.
                This usually takes a few seconds. We will start preparing your order as
                soon as the payment is confirmed.
            </p>
            <Link href="/products" className="border-b border-foreground pb-1 text-sm">
                Continue shopping
            </Link>
        </div>
    );
}
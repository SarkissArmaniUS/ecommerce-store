import { getPathname } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getStripe } from "@/server/lib/stripe";
import {
    attachStripeSession,
    cancelPendingOrder,
    createPendingOrder,
    OrderError,
} from "@/server/modules/orders/order.service";

function getAppUrl(): string {
    const url = process.env.NEXT_PUBLIC_APP_URL;
    if (!url) throw new Error("NEXT_PUBLIC_APP_URL is not set");
    return url.replace(/\/+$/, "");
}

export async function createCheckoutSession(input: {
    items: { sku: string; qty: number }[];
    userId?: string;
    email?: string;
    locale?: Locale;
}): Promise<{ url: string }> {
    const locale = input.locale ?? "en";
    const appUrl = getAppUrl();
    const order = await createPendingOrder(input);

    try {
        const session = await getStripe().checkout.sessions.create(
            {
                mode: "payment",
                line_items: order.items.map((item) => ({
                    quantity: item.qty,
                    price_data: {
                        currency: order.currency,
                        unit_amount: item.unitPriceCents,
                        product_data: {
                            name: `${item.name} (${item.color}, ${item.size})`,
                        },
                    },
                })),
                allowed_payment_method_types: ["card"],
                // Exact amounts: the webhook compares amount_total with our order total.
                adaptive_pricing: { enabled: false },
                client_reference_id: order.id,
                metadata: { orderId: order.id },
                ...(input.email ? { customer_email: input.email } : {}),
                expires_at: Math.floor(new Date(order.expiresAt).getTime() / 1000),
                locale,
                success_url: `${appUrl}${getPathname({ href: "/checkout/success", locale })}`,
                cancel_url: `${appUrl}${getPathname({ href: "/cart", locale })}`,
            },
            // Safe retries of this exact request never create two sessions for one order.
            { idempotencyKey: `checkout-order-${order.id}` },
        );

        if (!session.url) throw new Error("Stripe returned no checkout URL");
        await attachStripeSession(order.id, session.id);
        return { url: session.url };
    } catch (err) {
        // Stripe failed: release the reservation right away.
        await cancelPendingOrder(order.id).catch((e) =>
            console.error("failed to cancel order after Stripe error", order.id, e),
        );
        console.error("stripe checkout session failed", err);
        throw new OrderError(
            "PAYMENT_UNAVAILABLE",
            "Payment is temporarily unavailable. Please try again.",
            502,
        );
    }
}
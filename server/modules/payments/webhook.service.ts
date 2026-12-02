import type Stripe from "stripe";
import {
    cancelPendingOrder,
    markOrderPaid,
} from "@/server/modules/orders/order.service";

/**
 * Throws only on infrastructure errors (DB down, etc.): the route then answers 500
 * and Stripe retries. Business outcomes (replay, mismatch, unknown order) never throw.
 */
export async function handleStripeEvent(event: Stripe.Event): Promise<void> {
    switch (event.type) {
        case "checkout.session.completed": {
            const session = event.data.object;

            // Only a fully paid session counts. (Cards are "paid" immediately.)
            if (session.payment_status !== "paid") {
                console.warn("[webhook] session completed but not paid", session.id, session.payment_status);
                return;
            }

            const orderId = session.metadata?.orderId;
            if (!orderId) {
                console.warn("[webhook] completed session without orderId, ignoring", session.id);
                return;
            }

            const paymentIntentId =
                typeof session.payment_intent === "string"
                    ? session.payment_intent
                    : (session.payment_intent?.id ?? null);

            const result = await markOrderPaid({
                orderId,
                stripeSessionId: session.id,
                amountTotal: session.amount_total,
                currency: session.currency,
                paymentIntentId,
                email: session.customer_details?.email ?? session.customer_email ?? null,
            });

            if (result === "mismatch" || result === "conflict") {
                // Money may have moved without a valid order: needs a human (refund in Stripe Dashboard).
                console.error(`[webhook] ORDER NOT MARKED PAID (${result})`, {
                    orderId,
                    sessionId: session.id,
                    event: event.id,
                });
            } else {
                console.info(`[webhook] checkout.session.completed -> ${result}`, orderId);
            }
            return;
        }

        case "checkout.session.expired": {
            const orderId = event.data.object.metadata?.orderId;
            if (!orderId) return;
            const { cancelled } = await cancelPendingOrder(orderId);
            console.info(
                `[webhook] checkout.session.expired -> ${cancelled ? "cancelled and restocked" : "no-op"}`,
                orderId,
            );
            return;
        }

        default:
            // Not subscribed to anything else; ignore politely.
            return;
    }
}
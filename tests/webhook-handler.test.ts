import type Stripe from "stripe";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { markOrderPaid, cancelPendingOrder } = vi.hoisted(() => ({
    markOrderPaid: vi.fn(),
    cancelPendingOrder: vi.fn(),
}));

vi.mock("@/server/modules/orders/order.service", () => ({ markOrderPaid, cancelPendingOrder }));

import { handleStripeEvent } from "@/server/modules/payments/webhook.service";

const ORDER_ID = "6b1bfd85e94094461a3691d2";

function event(type: string, object: Record<string, unknown>): Stripe.Event {
    return { id: "evt_test_1", type, data: { object } } as unknown as Stripe.Event;
}

function completedSession(overrides: Record<string, unknown> = {}) {
    return {
        id: "cs_test_123",
        payment_status: "paid",
        amount_total: 74000,
        currency: "usd",
        metadata: { orderId: ORDER_ID },
        payment_intent: "pi_test_1",
        customer_details: { email: "buyer@example.com" },
        customer_email: null,
        ...overrides,
    };
}

beforeEach(() => {
    markOrderPaid.mockReset().mockResolvedValue("paid");
    cancelPendingOrder.mockReset().mockResolvedValue({ cancelled: true });
    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
    vi.restoreAllMocks();
});

describe("checkout.session.completed", () => {
    it("passes the session data to markOrderPaid", async () => {
        await handleStripeEvent(event("checkout.session.completed", completedSession()));

        expect(markOrderPaid).toHaveBeenCalledWith({
            orderId: ORDER_ID,
            stripeSessionId: "cs_test_123",
            amountTotal: 74000,
            currency: "usd",
            paymentIntentId: "pi_test_1",
            email: "buyer@example.com",
        });
    });

    it("reads the payment intent id from an expanded object", async () => {
        await handleStripeEvent(
            event("checkout.session.completed", completedSession({ payment_intent: { id: "pi_obj_9" } })),
        );
        expect(markOrderPaid).toHaveBeenCalledWith(expect.objectContaining({ paymentIntentId: "pi_obj_9" }));
    });

    it("falls back to customer_email, then to null", async () => {
        await handleStripeEvent(
            event(
                "checkout.session.completed",
                completedSession({ customer_details: null, customer_email: "fallback@example.com" }),
            ),
        );
        expect(markOrderPaid).toHaveBeenLastCalledWith(expect.objectContaining({ email: "fallback@example.com" }));

        await handleStripeEvent(
            event("checkout.session.completed", completedSession({ customer_details: null, customer_email: null })),
        );
        expect(markOrderPaid).toHaveBeenLastCalledWith(expect.objectContaining({ email: null }));
    });

    it("ignores sessions that are not fully paid", async () => {
        await handleStripeEvent(
            event("checkout.session.completed", completedSession({ payment_status: "unpaid" })),
        );
        expect(markOrderPaid).not.toHaveBeenCalled();
    });

    it("ignores sessions without our orderId (e.g. other apps or CLI test events)", async () => {
        await handleStripeEvent(event("checkout.session.completed", completedSession({ metadata: {} })));
        await handleStripeEvent(event("checkout.session.completed", completedSession({ metadata: null })));
        expect(markOrderPaid).not.toHaveBeenCalled();
    });

    it.each(["mismatch", "conflict"])("logs an error when the order is not marked paid (%s)", async (result) => {
        markOrderPaid.mockResolvedValue(result);
        await handleStripeEvent(event("checkout.session.completed", completedSession()));
        expect(console.error).toHaveBeenCalled();
    });

    it.each(["paid", "already_processed", "not_found"])("does not log an error for %s", async (result) => {
        markOrderPaid.mockResolvedValue(result);
        await handleStripeEvent(event("checkout.session.completed", completedSession()));
        expect(console.error).not.toHaveBeenCalled();
    });

    it("rethrows infrastructure errors so the route answers 500 and Stripe retries", async () => {
        markOrderPaid.mockRejectedValue(new Error("db down"));
        await expect(
            handleStripeEvent(event("checkout.session.completed", completedSession())),
        ).rejects.toThrow("db down");
    });
});

describe("checkout.session.expired", () => {
    it("cancels the pending order", async () => {
        await handleStripeEvent(event("checkout.session.expired", { id: "cs_test_123", metadata: { orderId: ORDER_ID } }));
        expect(cancelPendingOrder).toHaveBeenCalledWith(ORDER_ID);
    });

    it("does nothing for a no-op cancellation", async () => {
        cancelPendingOrder.mockResolvedValue({ cancelled: false });
        await expect(
            handleStripeEvent(event("checkout.session.expired", { id: "cs_test_123", metadata: { orderId: ORDER_ID } })),
        ).resolves.toBeUndefined();
    });

    it("ignores sessions without our orderId", async () => {
        await handleStripeEvent(event("checkout.session.expired", { id: "cs_test_123", metadata: {} }));
        expect(cancelPendingOrder).not.toHaveBeenCalled();
    });

    it("rethrows infrastructure errors", async () => {
        cancelPendingOrder.mockRejectedValue(new Error("db down"));
        await expect(
            handleStripeEvent(event("checkout.session.expired", { id: "cs_test_123", metadata: { orderId: ORDER_ID } })),
        ).rejects.toThrow("db down");
    });
});

describe("other events", () => {
    it("are ignored", async () => {
        await handleStripeEvent(event("payment_intent.succeeded", { id: "pi_1" }));
        expect(markOrderPaid).not.toHaveBeenCalled();
        expect(cancelPendingOrder).not.toHaveBeenCalled();
    });
});

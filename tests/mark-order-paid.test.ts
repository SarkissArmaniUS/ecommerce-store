import { beforeEach, describe, expect, it, vi } from "vitest";

const { findById, findOneAndUpdate } = vi.hoisted(() => ({
    findById: vi.fn(),
    findOneAndUpdate: vi.fn(),
}));

vi.mock("@/server/lib/db", () => ({ connectDB: vi.fn().mockResolvedValue(undefined) }));
vi.mock("@/server/modules/orders/order.model", () => ({
    OrderModel: { findById, findOneAndUpdate },
}));
vi.mock("@/server/modules/products/product.model", () => ({ ProductModel: {} }));

import { markOrderPaid } from "@/server/modules/orders/order.service";

const ORDER_ID = "6b1bfd85e94094461a3691d2";
const SESSION_ID = "cs_test_123";

const baseOrder = {
    _id: ORDER_ID,
    status: "pending",
    totalCents: 74000,
    currency: "usd",
    stripeSessionId: SESSION_ID,
    email: undefined as string | undefined,
};

const baseInput = {
    orderId: ORDER_ID,
    stripeSessionId: SESSION_ID,
    amountTotal: 74000,
    currency: "usd",
    paymentIntentId: "pi_test_1",
    email: "Buyer@Example.com",
};

/** Each findById() call resolves to the next value, in order. */
function mockFindById(...results: unknown[]) {
    for (const result of results) {
        findById.mockReturnValueOnce({ lean: () => Promise.resolve(result) });
    }
}

function mockUpdate(result: unknown) {
    findOneAndUpdate.mockReturnValueOnce({ lean: () => Promise.resolve(result) });
}

beforeEach(() => {
    findById.mockReset();
    findOneAndUpdate.mockReset();
});

describe("markOrderPaid", () => {
    it("rejects an invalid ObjectId without touching the database", async () => {
        const result = await markOrderPaid({ ...baseInput, orderId: "not-an-id" });
        expect(result).toBe("not_found");
        expect(findById).not.toHaveBeenCalled();
    });

    it("returns not_found when the order does not exist", async () => {
        mockFindById(null);
        expect(await markOrderPaid(baseInput)).toBe("not_found");
        expect(findOneAndUpdate).not.toHaveBeenCalled();
    });

    it("marks a matching pending order as paid", async () => {
        mockFindById({ ...baseOrder });
        mockUpdate({ ...baseOrder, status: "paid" });

        expect(await markOrderPaid(baseInput)).toBe("paid");
        expect(findOneAndUpdate).toHaveBeenCalledTimes(1);

        const [filter, update] = findOneAndUpdate.mock.calls[0];
        // The write is conditional on pending, so a replay cannot match.
        expect(filter).toMatchObject({ _id: ORDER_ID, status: "pending", totalCents: 74000, currency: "usd" });
        expect(update.$set).toMatchObject({
            status: "paid",
            stripeSessionId: SESSION_ID,
            stripePaymentIntentId: "pi_test_1",
            email: "buyer@example.com",
        });
    });

    it("accepts the currency in any letter case", async () => {
        mockFindById({ ...baseOrder });
        mockUpdate({ ...baseOrder, status: "paid" });
        expect(await markOrderPaid({ ...baseInput, currency: "USD" })).toBe("paid");
    });

    it("does not overwrite an email that is already stored", async () => {
        mockFindById({ ...baseOrder, email: "saved@example.com" });
        mockUpdate({ ...baseOrder, status: "paid" });

        await markOrderPaid(baseInput);
        const [, update] = findOneAndUpdate.mock.calls[0];
        expect(update.$set).not.toHaveProperty("email");
    });

    it("omits the payment intent when Stripe did not send one", async () => {
        mockFindById({ ...baseOrder });
        mockUpdate({ ...baseOrder, status: "paid" });

        await markOrderPaid({ ...baseInput, paymentIntentId: null });
        const [, update] = findOneAndUpdate.mock.calls[0];
        expect(update.$set).not.toHaveProperty("stripePaymentIntentId");
    });

    describe("mismatches are NOT marked paid", () => {
        it("different amount", async () => {
            mockFindById({ ...baseOrder });
            expect(await markOrderPaid({ ...baseInput, amountTotal: 100 })).toBe("mismatch");
            expect(findOneAndUpdate).not.toHaveBeenCalled();
        });

        it("missing amount", async () => {
            mockFindById({ ...baseOrder });
            expect(await markOrderPaid({ ...baseInput, amountTotal: null })).toBe("mismatch");
            expect(findOneAndUpdate).not.toHaveBeenCalled();
        });

        it("different currency", async () => {
            mockFindById({ ...baseOrder });
            expect(await markOrderPaid({ ...baseInput, currency: "eur" })).toBe("mismatch");
            expect(findOneAndUpdate).not.toHaveBeenCalled();
        });

        it("missing currency", async () => {
            mockFindById({ ...baseOrder });
            expect(await markOrderPaid({ ...baseInput, currency: null })).toBe("mismatch");
            expect(findOneAndUpdate).not.toHaveBeenCalled();
        });

        it("session id belongs to another checkout session", async () => {
            mockFindById({ ...baseOrder });
            expect(await markOrderPaid({ ...baseInput, stripeSessionId: "cs_test_other" })).toBe("mismatch");
            expect(findOneAndUpdate).not.toHaveBeenCalled();
        });
    });

    describe("replays and conflicts", () => {
        it("a replay on an already paid order is a no-op", async () => {
            mockFindById({ ...baseOrder, status: "paid" });
            expect(await markOrderPaid(baseInput)).toBe("already_processed");
            expect(findOneAndUpdate).not.toHaveBeenCalled();
        });

        it("a shipped order is also left alone", async () => {
            mockFindById({ ...baseOrder, status: "shipped" });
            expect(await markOrderPaid(baseInput)).toBe("already_processed");
            expect(findOneAndUpdate).not.toHaveBeenCalled();
        });

        it("payment for an already cancelled order is flagged as a conflict", async () => {
            mockFindById({ ...baseOrder, status: "cancelled" });
            expect(await markOrderPaid(baseInput)).toBe("conflict");
            expect(findOneAndUpdate).not.toHaveBeenCalled();
        });

        it("a concurrent replay that loses the race is already_processed", async () => {
            mockFindById({ ...baseOrder }, { status: "paid" });
            mockUpdate(null);
            expect(await markOrderPaid(baseInput)).toBe("already_processed");
        });

        it("an order cancelled between read and write is a conflict", async () => {
            mockFindById({ ...baseOrder }, { status: "cancelled" });
            mockUpdate(null);
            expect(await markOrderPaid(baseInput)).toBe("conflict");
        });
    });
});

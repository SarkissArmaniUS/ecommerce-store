import { describe, expect, it } from "vitest";
import {
    ALLOWED_TRANSITIONS,
    ORDER_STATUSES,
    canTransition,
    type OrderStatus,
} from "@/server/modules/orders/status";

describe("order status state machine", () => {
    it("has a transitions entry for every status and nothing else", () => {
        expect(Object.keys(ALLOWED_TRANSITIONS).sort()).toEqual([...ORDER_STATUSES].sort());
    });

    it("allows exactly the documented transitions", () => {
        const allowed: [OrderStatus, OrderStatus][] = [
            ["pending", "paid"],
            ["pending", "cancelled"],
            ["paid", "shipped"],
            ["paid", "refunded"],
            ["shipped", "refunded"],
        ];

        for (const from of ORDER_STATUSES) {
            for (const to of ORDER_STATUSES) {
                const expected = allowed.some(([f, t]) => f === from && t === to);
                expect(canTransition(from, to), `${from} -> ${to}`).toBe(expected);
            }
        }
    });

    it("never allows a status to transition to itself (replays are no-ops)", () => {
        for (const status of ORDER_STATUSES) {
            expect(canTransition(status, status)).toBe(false);
        }
    });

    it("cancelled and refunded are terminal", () => {
        expect(ALLOWED_TRANSITIONS.cancelled).toHaveLength(0);
        expect(ALLOWED_TRANSITIONS.refunded).toHaveLength(0);
    });

    it("cannot go back to pending from any status", () => {
        for (const from of ORDER_STATUSES) {
            expect(canTransition(from, "pending")).toBe(false);
        }
    });

    it("an unpaid order cannot be shipped or refunded", () => {
        expect(canTransition("pending", "shipped")).toBe(false);
        expect(canTransition("pending", "refunded")).toBe(false);
    });

    it("a cancelled order can never become paid", () => {
        expect(canTransition("cancelled", "paid")).toBe(false);
    });
});

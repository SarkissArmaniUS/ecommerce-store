import mongoose, { type Types } from "mongoose";
import { connectDB } from "@/server/lib/db";
import { priceInfo } from "@/server/modules/products/pricing";
import { ProductModel, type ProductDoc } from "@/server/modules/products/product.model";
import { OrderModel, type OrderDoc } from "./order.model";
import { getStripe } from "@/server/lib/stripe";
import { isObjectIdString } from "@/server/lib/object-id";
import { ORDER_STATUSES, canTransition, type OrderStatus } from "./status";

// Stripe requires expires_at to be at least 30 minutes ahead; keep a 1 minute buffer.
export const RESERVATION_MS = 31 * 60 * 1000;

export class OrderError extends Error {
    constructor(
        public readonly code:
            | "UNKNOWN_SKU"
            | "OUT_OF_STOCK"
            | "MIXED_CURRENCY"
            | "PAYMENT_UNAVAILABLE",
        message: string,
        public readonly status: number,
    ) {
        super(message);
        this.name = "OrderError";
    }
}

export type OrderItemDTO = {
    sku: string;
    name: string;
    color: string;
    size: string;
    unitPriceCents: number;
    qty: number;
};

export type OrderDTO = {
    id: string;
    status: OrderStatus;
    totalCents: number;
    currency: string;
    items: OrderItemDTO[];
    email: string | null;
    expiresAt: string;
    createdAt: string;
};

type ProductLean = ProductDoc & { _id: Types.ObjectId };
type OrderLean = OrderDoc & { _id: Types.ObjectId; createdAt: Date };

type OrderItemSnapshot = {
    productId: Types.ObjectId;
    sku: string;
    slug: string;
    name: string;
    color: string;
    size: string;
    unitPriceCents: number;
    qty: number;
};

export function toOrderDTO(order: OrderLean): OrderDTO {
    return {
        id: order._id.toString(),
        status: order.status as OrderStatus,
        totalCents: order.totalCents,
        currency: order.currency,
        items: order.items.map((i) => ({
            sku: i.sku,
            name: i.name,
            color: i.color,
            size: i.size,
            unitPriceCents: i.unitPriceCents,
            qty: i.qty,
        })),
        email: order.email ?? null,
        expiresAt: order.expiresAt.toISOString(),
        createdAt: order.createdAt.toISOString(),
    };
}

export async function createPendingOrder(input: {
    items: { sku: string; qty: number }[];
    userId?: string;
    email?: string;
}): Promise<OrderDTO> {
    await connectDB();
    const expiresAt = new Date(Date.now() + RESERVATION_MS);

    return mongoose.connection.transaction(async (session) => {
        // Built inside the callback: the driver may retry it on transient errors.
        const snapshots: OrderItemSnapshot[] = [];
        let currency: string | null = null;

        // Sequential on purpose: operations in one transaction session must not run in parallel.
        for (const { sku, qty } of input.items) {
            const product = await ProductModel.findOne({
                isActive: true,
                "variants.sku": sku,
            })
                .session(session)
                .lean<ProductLean>();

            const variant = product?.variants.find((v) => v.sku === sku);
            if (!product || !variant) {
                throw new OrderError("UNKNOWN_SKU", "An item in your cart is no longer available", 400);
            }

            if (currency && currency !== product.currency) {
                throw new OrderError("MIXED_CURRENCY", "Items must share one currency", 400);
            }
            currency = product.currency;

            const result = await ProductModel.updateOne(
                {
                    _id: product._id,
                    isActive: true,
                    variants: { $elemMatch: { sku, stock: { $gte: qty } } },
                },
                { $inc: { "variants.$.stock": -qty } },
                { session },
            );
            if (result.modifiedCount !== 1) {
                throw new OrderError(
                    "OUT_OF_STOCK",
                    `Not enough stock for ${product.name} (${variant.size})`,
                    409,
                );
            }

            snapshots.push({
                productId: product._id,
                sku,
                slug: product.slug,
                name: product.name,
                color: variant.color,
                size: variant.size,
                unitPriceCents: priceInfo(product.priceCents, product.sale, new Date()).priceCents,
                qty,
            });
        }

        const totalCents = snapshots.reduce((sum, i) => sum + i.unitPriceCents * i.qty, 0);

        const [order] = await OrderModel.create(
            [
                {
                    items: snapshots,
                    totalCents,
                    currency: currency!,
                    status: "pending",
                    email: input.email,
                    userId: input.userId,
                    expiresAt,
                },
            ],
            { session },
        );

        return toOrderDTO(order.toObject() as OrderLean);
    });
}

export async function attachStripeSession(orderId: string, stripeSessionId: string) {
    await connectDB();
    await OrderModel.updateOne(
        { _id: orderId, status: "pending" },
        { $set: { stripeSessionId } },
    );
}

export async function cancelPendingOrder(orderId: string): Promise<{ cancelled: boolean }> {
    if (!mongoose.isValidObjectId(orderId)) return { cancelled: false };
    await connectDB();

    return mongoose.connection.transaction(async (session) => {
        const order = await OrderModel.findOneAndUpdate(
            { _id: orderId, status: "pending" },
            { $set: { status: "cancelled" } },
            { session },
        ).lean<OrderLean>();

        if (!order) return { cancelled: false };

        for (const item of order.items) {
            await ProductModel.updateOne(
                { _id: item.productId, "variants.sku": item.sku },
                { $inc: { "variants.$.stock": item.qty } },
                { session },
            );
        }
        return { cancelled: true };
    });
}

export type MarkPaidResult =
    | "paid" // this call moved pending -> paid
    | "already_processed" // replay / duplicate: nothing changed
    | "not_found" // no such order (e.g. event from another app)
    | "mismatch" // amount, currency or session do not match our order: NOT marked paid
    | "conflict"; // payment arrived for an order we had already cancelled

export async function markOrderPaid(input: {
    orderId: string;
    stripeSessionId: string;
    amountTotal: number | null;
    currency: string | null;
    paymentIntentId: string | null;
    email: string | null;
}): Promise<MarkPaidResult> {
    if (!mongoose.isValidObjectId(input.orderId)) return "not_found";
    await connectDB();

    const order = await OrderModel.findById(input.orderId).lean<OrderLean>();
    if (!order) return "not_found";

    if (order.stripeSessionId && order.stripeSessionId !== input.stripeSessionId) {
        return "mismatch";
    }
    if (
        input.amountTotal !== order.totalCents ||
        input.currency?.toLowerCase() !== order.currency
    ) {
        return "mismatch";
    }

    if (!canTransition(order.status as OrderStatus, "paid")) {
        return order.status === "cancelled" ? "conflict" : "already_processed";
    }

    const updated = await OrderModel.findOneAndUpdate(
        {
            _id: order._id,
            status: "pending",
            totalCents: order.totalCents,
            currency: order.currency,
            $or: [
                { stripeSessionId: input.stripeSessionId },
                { stripeSessionId: { $exists: false } },
            ],
        },
        {
            $set: {
                status: "paid",
                stripeSessionId: input.stripeSessionId,
                ...(input.paymentIntentId ? { stripePaymentIntentId: input.paymentIntentId } : {}),
                ...(input.email && !order.email ? { email: input.email.toLowerCase() } : {}),
            },
        },
    ).lean<OrderLean>();

    if (updated) return "paid";

    // Someone changed the order between our read and write: classify what happened.
    const current = await OrderModel.findById(order._id, { status: 1 }).lean<{
        status: string;
    }>();
    return current?.status === "cancelled" ? "conflict" : "already_processed";
}

/** Completed orders of one user (paid, shipped, refunded), newest first. */
export async function listOrdersForUser(userId: string): Promise<OrderDTO[]> {
    await connectDB();
    const docs = await OrderModel.find({
        userId,
        status: { $in: ["paid", "shipped", "refunded"] },
    })
        .sort({ createdAt: -1 })
        .limit(100)
        .lean<OrderLean[]>();
    return docs.map(toOrderDTO);
}

// ---------- admin ----------

/** Newest first, up to 200. */
export async function listOrdersAdmin(opts: { status?: OrderStatus }): Promise<OrderDTO[]> {
    await connectDB();
    const docs = await OrderModel.find(opts.status ? { status: opts.status } : {})
        .sort({ createdAt: -1 })
        .limit(200)
        .lean<OrderLean[]>();
    return docs.map(toOrderDTO);
}

/** paid -> shipped. The write is conditional, so it can never ship an unpaid or cancelled order. */
export async function shipOrder(orderId: string): Promise<boolean> {
    if (!isObjectIdString(orderId)) return false;
    await connectDB();
    const result = await OrderModel.updateOne({ _id: orderId, status: "paid" }, { $set: { status: "shipped" } });
    return result.modifiedCount === 1;
}

async function closeCheckoutSession(sessionId: string): Promise<"closed" | "paid" | "failed"> {
    const stripe = getStripe();
    try {
        await stripe.checkout.sessions.expire(sessionId);
        return "closed";
    } catch (err) {
        try {
            const session = await stripe.checkout.sessions.retrieve(sessionId);
            if (session.status === "expired") return "closed";
            if (session.status === "complete") return "paid";
        } catch {
            // fall through to "failed"
        }
        console.error("could not close checkout session", sessionId, err);
        return "failed";
    }
}

/**
 * Admin cancels an UNPAID order: the Stripe checkout is closed first, so the customer
 * cannot pay for an order we are cancelling; then stock is released.
 * If the session is already paid, nothing is cancelled (the webhook marks it paid).
 */
export async function cancelUnpaidOrder(orderId: string): Promise<boolean> {
    if (!isObjectIdString(orderId)) return false;
    await connectDB();

    const order = await OrderModel.findById(orderId, { status: 1, stripeSessionId: 1 }).lean<{
        status: string;
        stripeSessionId?: string;
    }>();
    if (!order || order.status !== "pending") return false;

    if (order.stripeSessionId) {
        const closed = await closeCheckoutSession(order.stripeSessionId);
        if (closed !== "closed") return false;
    }
    const { cancelled } = await cancelPendingOrder(orderId);
    return cancelled;
}

export type OrderStats = {
    counts: Record<OrderStatus, number>;
    /** Revenue = paid + shipped, in cents, per currency. */
    revenueByCurrency: Record<string, number>;
};

export async function getOrderStats(): Promise<OrderStats> {
    await connectDB();
    const rows = await OrderModel.aggregate<{
        _id: { status: OrderStatus; currency: string };
        count: number;
        total: number;
    }>([
        {
            $group: {
                _id: { status: "$status", currency: "$currency" },
                count: { $sum: 1 },
                total: { $sum: "$totalCents" },
            },
        },
    ]);

    const counts = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<OrderStatus, number>;
    const revenueByCurrency: Record<string, number> = {};
    for (const row of rows) {
        counts[row._id.status] += row.count;
        if (row._id.status === "paid" || row._id.status === "shipped") {
            revenueByCurrency[row._id.currency] = (revenueByCurrency[row._id.currency] ?? 0) + row.total;
        }
    }
    return { counts, revenueByCurrency };
}

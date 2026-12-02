import mongoose, { type Types } from "mongoose";
import { connectDB } from "@/server/lib/db";
import { ProductModel, type ProductDoc } from "@/server/modules/products/product.model";
import { OrderModel, type OrderDoc } from "./order.model";
import { canTransition, type OrderStatus } from "./status";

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

/**
 * Creates a pending order and reserves stock in ONE transaction.
 * Prices and names come from the database; the client only supplies sku + qty.
 * Stock is decremented with a conditional update (stock >= qty), so two buyers
 * can never take the last item: one of them gets OUT_OF_STOCK and everything rolls back.
 */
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
                unitPriceCents: product.priceCents,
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

/**
 * pending -> cancelled and returns the reserved stock, atomically.
 * Idempotent: if the order is no longer pending, nothing happens
 * (so a replayed event can never restock twice).
 */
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

/**
 * Called ONLY from the verified Stripe webhook.
 * Amount and currency must equal what we stored when the order was created.
 * The final update is conditional on status = "pending", so replays are no-ops.
 */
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

// import mongoose, { type Types } from "mongoose";
// import { connectDB } from "@/server/lib/db";
// import { ProductModel, type ProductDoc } from "@/server/modules/products/product.model";
// import { OrderModel, type OrderDoc } from "./order.model";
// import type { OrderStatus } from "./status";
//
// // Stripe requires expires_at to be at least 30 minutes ahead; keep a 1 minute buffer.
// export const RESERVATION_MS = 31 * 60 * 1000;
//
// export class OrderError extends Error {
//     constructor(
//         public readonly code: "UNKNOWN_SKU" | "OUT_OF_STOCK" | "MIXED_CURRENCY" | "PAYMENT_UNAVAILABLE",
//         message: string,
//         public readonly status: number,
//     ) {
//         super(message);
//         this.name = "OrderError";
//     }
// }
//
// export type OrderItemDTO = {
//     sku: string;
//     name: string;
//     color: string;
//     size: string;
//     unitPriceCents: number;
//     qty: number;
// };
//
// export type OrderDTO = {
//     id: string;
//     status: OrderStatus;
//     totalCents: number;
//     currency: string;
//     items: OrderItemDTO[];
//     email: string | null;
//     expiresAt: string;
//     createdAt: string;
// };
//
// type ProductLean = ProductDoc & { _id: Types.ObjectId };
// type OrderLean = OrderDoc & { _id: Types.ObjectId; createdAt: Date };
//
// type OrderItemSnapshot = {
//     productId: Types.ObjectId;
//     sku: string;
//     slug: string;
//     name: string;
//     color: string;
//     size: string;
//     unitPriceCents: number;
//     qty: number;
// };
//
// export function toOrderDTO(order: OrderLean): OrderDTO {
//     return {
//         id: order._id.toString(),
//         status: order.status as OrderStatus,
//         totalCents: order.totalCents,
//         currency: order.currency,
//         items: order.items.map((i) => ({
//             sku: i.sku,
//             name: i.name,
//             color: i.color,
//             size: i.size,
//             unitPriceCents: i.unitPriceCents,
//             qty: i.qty,
//         })),
//         email: order.email ?? null,
//         expiresAt: order.expiresAt.toISOString(),
//         createdAt: order.createdAt.toISOString(),
//     };
// }
//
// /**
//  * Creates a pending order and reserves stock in ONE transaction.
//  * Prices and names come from the database; the client only supplies sku + qty.
//  * Stock is decremented with a conditional update (stock >= qty), so two buyers
//  * can never take the last item: one of them gets OUT_OF_STOCK and everything rolls back.
//  */
// export async function createPendingOrder(input: {
//     items: { sku: string; qty: number }[];
//     userId?: string;
//     email?: string;
// }): Promise<OrderDTO> {
//     await connectDB();
//     const expiresAt = new Date(Date.now() + RESERVATION_MS);
//
//     return mongoose.connection.transaction(async (session) => {
//         // Built inside the callback: the driver may retry it on transient errors.
//         const snapshots: OrderItemSnapshot[] = [];
//         let currency: string | null = null;
//
//         // Sequential on purpose: operations in one transaction session must not run in parallel.
//         for (const { sku, qty } of input.items) {
//             const product = await ProductModel.findOne({
//                 isActive: true,
//                 "variants.sku": sku,
//             })
//                 .session(session)
//                 .lean<ProductLean>();
//
//             const variant = product?.variants.find((v) => v.sku === sku);
//             if (!product || !variant) {
//                 throw new OrderError("UNKNOWN_SKU", "An item in your cart is no longer available", 400);
//             }
//
//             if (currency && currency !== product.currency) {
//                 throw new OrderError("MIXED_CURRENCY", "Items must share one currency", 400);
//             }
//             currency = product.currency;
//
//             const result = await ProductModel.updateOne(
//                 {
//                     _id: product._id,
//                     isActive: true,
//                     variants: { $elemMatch: { sku, stock: { $gte: qty } } },
//                 },
//                 { $inc: { "variants.$.stock": -qty } },
//                 { session },
//             );
//             if (result.modifiedCount !== 1) {
//                 throw new OrderError(
//                     "OUT_OF_STOCK",
//                     `Not enough stock for ${product.name} (${variant.size})`,
//                     409,
//                 );
//             }
//
//             snapshots.push({
//                 productId: product._id,
//                 sku,
//                 slug: product.slug,
//                 name: product.name,
//                 color: variant.color,
//                 size: variant.size,
//                 unitPriceCents: product.priceCents,
//                 qty,
//             });
//         }
//
//         const totalCents = snapshots.reduce((sum, i) => sum + i.unitPriceCents * i.qty, 0);
//
//         const [order] = await OrderModel.create(
//             [
//                 {
//                     items: snapshots,
//                     totalCents,
//                     currency: currency!,
//                     status: "pending",
//                     email: input.email,
//                     userId: input.userId,
//                     expiresAt,
//                 },
//             ],
//             { session },
//         );
//
//         return toOrderDTO(order.toObject() as OrderLean);
//     });
// }
//
// export async function attachStripeSession(orderId: string, stripeSessionId: string) {
//     await connectDB();
//     await OrderModel.updateOne(
//         { _id: orderId, status: "pending" },
//         { $set: { stripeSessionId } },
//     );
// }
//
// /**
//  * pending -> cancelled and returns the reserved stock, atomically.
//  * Idempotent: if the order is no longer pending, nothing happens
//  * (so a replayed event can never restock twice).
//  */
// export async function cancelPendingOrder(orderId: string): Promise<{ cancelled: boolean }> {
//     if (!mongoose.isValidObjectId(orderId)) return { cancelled: false };
//     await connectDB();
//
//     return mongoose.connection.transaction(async (session) => {
//         const order = await OrderModel.findOneAndUpdate(
//             { _id: orderId, status: "pending" },
//             { $set: { status: "cancelled" } },
//             { session },
//         ).lean<OrderLean>();
//
//         if (!order) return { cancelled: false };
//
//         for (const item of order.items) {
//             await ProductModel.updateOne(
//                 { _id: item.productId, "variants.sku": item.sku },
//                 { $inc: { "variants.$.stock": item.qty } },
//                 { session },
//             );
//         }
//         return { cancelled: true };
//     });
// }
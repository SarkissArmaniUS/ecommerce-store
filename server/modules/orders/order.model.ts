import {
    Schema,
    model,
    models,
    type InferSchemaType,
    type Model,
} from "mongoose";
import { ORDER_STATUSES } from "./status";

const integer = {
    validator: Number.isInteger,
    message: "{PATH} must be an integer",
};

// Snapshot: name and price at the moment of purchase, independent of later product edits.
const orderItemSchema = new Schema(
    {
        productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
        sku: { type: String, required: true },
        slug: { type: String, required: true },
        name: { type: String, required: true },
        color: { type: String, required: true },
        size: { type: String, required: true },
        unitPriceCents: { type: Number, required: true, min: 0, validate: integer },
        qty: { type: Number, required: true, min: 1, validate: integer },
    },
    { _id: false },
);

const orderSchema = new Schema(
    {
        items: {
            type: [orderItemSchema],
            required: true,
            validate: {
                validator: (v: unknown[]) => v.length > 0,
                message: "Order must have at least one item",
            },
        },
        totalCents: { type: Number, required: true, min: 0, validate: integer },
        currency: { type: String, required: true, lowercase: true, trim: true },
        status: {
            type: String,
            enum: ORDER_STATUSES,
            default: "pending",
            required: true,
            index: true,
        },
        stripeSessionId: { type: String, unique: true, sparse: true },
        stripePaymentIntentId: { type: String },
        email: { type: String, lowercase: true, trim: true },
        userId: { type: String, index: true },
        expiresAt: { type: Date, required: true },
    },
    { timestamps: true },
);

export type OrderDoc = InferSchemaType<typeof orderSchema>;

export const OrderModel: Model<OrderDoc> =
    models.Order ?? model<OrderDoc>("Order", orderSchema);
import {
    Schema,
    model,
    models,
    type InferSchemaType,
    type Model,
} from "mongoose";
import { CATEGORIES } from "./product.schema";

const integer = {
    validator: Number.isInteger,
    message: "{PATH} must be an integer",
};

const variantSchema = new Schema(
    {
        sku: { type: String, required: true, trim: true },
        color: { type: String, required: true, trim: true },
        size: { type: String, required: true, trim: true },
        stock: { type: Number, required: true, min: 0, validate: integer },
    },
    { _id: false },
);

const productSchema = new Schema(
    {
        slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
        name: { type: String, required: true, trim: true },
        category: { type: String, enum: CATEGORIES, required: true, index: true },
        description: { type: String, required: true, trim: true },
        priceCents: { type: Number, required: true, min: 0, validate: integer },
        currency: { type: String, default: "usd", lowercase: true, trim: true },
        images: { type: [String], default: [] },
        variants: { type: [variantSchema], default: [] },
        isActive: { type: Boolean, default: true, index: true },
    },
    { timestamps: true },
);

// SKU is unique across all products; products without variants are ignored by the index
productSchema.index(
    { "variants.sku": 1 },
    { unique: true, partialFilterExpression: { "variants.sku": { $exists: true } } },
);

export type ProductDoc = InferSchemaType<typeof productSchema>;

export const ProductModel: Model<ProductDoc> =
    models.Product ?? model<ProductDoc>("Product", productSchema);
import {
    Schema,
    model,
    models,
    type InferSchemaType,
    type Model,
} from "mongoose";
import { MAX_SALE_PERCENT, MIN_SALE_PERCENT } from "./pricing";
import { ALL_PRODUCT_TYPES, CATEGORIES } from "./product.schema";

const integer = {
    validator: Number.isInteger,
    message: "{PATH} must be an integer",
};

const variantSchema = new Schema(
    {
        sku: { type: String, required: true, trim: true },
        color: { type: String, required: true, trim: true },
        size: { type: String, required: true, trim: true },
        colorHex: { type: String, trim: true, match: /^#[0-9a-f]{6}$/i },
        stock: { type: Number, required: true, min: 0, validate: integer },
    },
    { _id: false },
);

// Text per language; a missing value falls back to the English fields of the product.
const productTextSchema = new Schema(
    {
        name: { type: String, trim: true, maxlength: 120 },
        description: { type: String, trim: true, maxlength: 2000 },
        composition: { type: String, trim: true, maxlength: 120 },
        fabricNotes: { type: String, trim: true, maxlength: 600 },
    },
    { _id: false },
);

const saleSchema = new Schema(
    {
        percent: { type: Number, required: true, min: MIN_SALE_PERCENT, max: MAX_SALE_PERCENT, validate: integer },
        startsAt: { type: Date },
        endsAt: { type: Date }, // exclusive: the sale stops at this moment
    },
    { _id: false },
);

const productSchema = new Schema(
    {
        slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
        name: { type: String, required: true, trim: true },
        category: { type: String, enum: CATEGORIES, required: true, index: true },
        // Optional in the schema so documents created before types existed still load.
        type: { type: String, enum: ALL_PRODUCT_TYPES, index: true },
        description: { type: String, required: true, trim: true },
        composition: { type: String, trim: true, maxlength: 120 },
        fabricNotes: { type: String, trim: true, maxlength: 600 },
        translations: {
            type: new Schema(
                { fr: productTextSchema, de: productTextSchema, it: productTextSchema },
                { _id: false },
            ),
            required: false,
        },
        priceCents: { type: Number, required: true, min: 0, validate: integer },
        sale: { type: saleSchema, required: false },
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
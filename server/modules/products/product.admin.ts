import mongoose, { type Types } from "mongoose";
import { connectDB } from "@/server/lib/db";
import { dayString } from "@/server/lib/day";
import { isObjectIdString } from "@/server/lib/object-id";
import { TRANSLATED_LOCALES } from "@/server/lib/translations";
import { OrderModel } from "@/server/modules/orders/order.model";
import { ProductModel, type ProductDoc } from "./product.model";
import {
    isProductType,
    type Category,
    type CreateProductInput,
    type EditProductInput,
    type ProductTranslations,
    type ProductType,
} from "./product.schema";
import { priceInfo } from "./pricing";

export class ProductAdminError extends Error {
    constructor(
        public readonly code: "DUPLICATE" | "NOT_FOUND" | "STOCK" | "HAS_PENDING_ORDERS",
        message: string,
    ) {
        super(message);
        this.name = "ProductAdminError";
    }
}

type ProductLean = ProductDoc & { _id: Types.ObjectId };

export type AdminProductRow = {
    id: string;
    slug: string;
    name: string;
    category: Category;
    type?: ProductType;
    priceCents: number;
    percentOff?: number;
    currency: string;
    isActive: boolean;
    totalStock: number;
};

export type AdminProductDetail = {
    id: string;
    slug: string;
    name: string;
    category: Category;
    type?: ProductType;
    description: string;
    composition: string;
    fabricNotes: string;
    translations: ProductTranslations;
    priceCents: number;
    currency: string;
    images: string[];
    isActive: boolean;
    salePercent: string;
    saleStarts: string;
    saleEnds: string;
    variants: { sku: string; color: string; colorHex: string; size: string; stock: number }[];
};

/** Keeps only the text fields the admin form knows about (drops Mongoose internals). */
function cleanTranslations(stored: ProductDoc["translations"]): ProductTranslations {
    const out: ProductTranslations = {};
    for (const locale of TRANSLATED_LOCALES) {
        const text = stored?.[locale];
        if (!text) continue;
        out[locale] = {
            ...(text.name ? { name: text.name } : {}),
            ...(text.description ? { description: text.description } : {}),
            ...(text.composition ? { composition: text.composition } : {}),
            ...(text.fabricNotes ? { fabricNotes: text.fabricNotes } : {}),
        };
    }
    return out;
}

function isDuplicateKey(err: unknown): boolean {
    return typeof err === "object" && err !== null && (err as { code?: number }).code === 11000;
}

const alnum = (value: string, max: number, fallback: string) =>
    value.replace(/[^a-z0-9]/gi, "").toUpperCase().slice(0, max) || fallback;

/** SKUs are generated once and never edited: orders reference them. */
export function makeSku(slug: string, color: string, size: string): string {
    return `${alnum(slug, 6, "ITEM")}-${alnum(color, 3, "CLR")}-${alnum(size, 8, "X")}`;
}

export async function listProductsAdmin(): Promise<AdminProductRow[]> {
    await connectDB();
    const docs = await ProductModel.find().sort({ createdAt: -1 }).lean<ProductLean[]>();
    return docs.map((p) => ({
        id: p._id.toString(),
        slug: p.slug,
        name: p.name,
        category: p.category as Category,
        type: isProductType(p.type) ? p.type : undefined,
        priceCents: p.priceCents,
        percentOff: priceInfo(p.priceCents, p.sale, new Date()).percentOff,
        currency: p.currency,
        isActive: p.isActive,
        totalStock: p.variants.reduce((sum, v) => sum + v.stock, 0),
    }));
}

export async function countProductsAdmin(): Promise<number> {
    await connectDB();
    return ProductModel.countDocuments();
}

export async function getProductForEdit(id: string): Promise<AdminProductDetail | null> {
    if (!isObjectIdString(id)) return null;
    await connectDB();
    const p = await ProductModel.findById(id).lean<ProductLean>();
    if (!p) return null;
    return {
        id: p._id.toString(),
        slug: p.slug,
        name: p.name,
        category: p.category as Category,
        type: isProductType(p.type) ? p.type : undefined,
        description: p.description,
        composition: p.composition ?? "",
        fabricNotes: p.fabricNotes ?? "",
        translations: cleanTranslations(p.translations),
        priceCents: p.priceCents,
        currency: p.currency,
        images: p.images,
        isActive: p.isActive,
        salePercent: p.sale ? String(p.sale.percent) : "",
        saleStarts: dayString(p.sale?.startsAt),
        saleEnds: dayString(p.sale?.endsAt, true),
        variants: p.variants.map((v) => ({
            sku: v.sku,
            color: v.color,
            colorHex: v.colorHex ?? "",
            size: v.size,
            stock: v.stock,
        })),
    };
}

export async function createProduct(input: CreateProductInput): Promise<void> {
    const variants = input.sizes.map((size) => ({
        sku: makeSku(input.slug, input.color, size),
        color: input.color,
        ...(input.colorHex ? { colorHex: input.colorHex } : {}),
        size,
        stock: input.stock,
    }));
    if (new Set(variants.map((v) => v.sku)).size !== variants.length) {
        throw new ProductAdminError("DUPLICATE", "Some sizes produce the same SKU. Rename them.");
    }

    await connectDB();
    try {
        await ProductModel.create({
            slug: input.slug,
            name: input.name,
            category: input.category,
            type: input.type,
            description: input.description,
            composition: input.composition,
            fabricNotes: input.fabricNotes,
            translations: input.translations,
            priceCents: input.priceCents,
            currency: "usd",
            images: input.images,
            variants,
            isActive: input.isActive,
        });
    } catch (err) {
        if (isDuplicateKey(err)) {
            throw new ProductAdminError("DUPLICATE", "A product with this slug or SKU already exists.");
        }
        throw err;
    }
}

/** One transaction for fields and stock deltas. Slug and SKUs never change. */
export async function updateProduct(input: EditProductInput): Promise<void> {
    await connectDB();
    await mongoose.connection.transaction(async (session) => {
        const result = await ProductModel.updateOne(
            { _id: input.id },
            {
                ...(input.sale ? {} : { $unset: { sale: "" } }),
                $set: {
                    ...(input.sale ? { sale: input.sale } : {}),
                    name: input.name,
                    category: input.category,
                    type: input.type,
                    description: input.description,
                    composition: input.composition,
                    fabricNotes: input.fabricNotes,
                    translations: input.translations,
                    priceCents: input.priceCents,
                    images: input.images,
                    isActive: input.isActive,
                },
            },
            { session },
        );
        if (result.matchedCount !== 1) {
            throw new ProductAdminError("NOT_FOUND", "Product not found.");
        }

        for (const [color, hex] of Object.entries(input.colorHexes)) {
            await ProductModel.updateOne(
                { _id: input.id },
                hex ? { $set: { "variants.$[v].colorHex": hex } } : { $unset: { "variants.$[v].colorHex": "" } },
                { session, arrayFilters: [{ "v.color": color }] },
            );
        }

        for (const [sku, delta] of Object.entries(input.stockChanges)) {
            const filter =
                delta < 0
                    ? { _id: input.id, variants: { $elemMatch: { sku, stock: { $gte: -delta } } } }
                    : { _id: input.id, "variants.sku": sku };
            const stockResult = await ProductModel.updateOne(
                filter,
                { $inc: { "variants.$.stock": delta } },
                { session },
            );
            if (stockResult.matchedCount !== 1) {
                throw new ProductAdminError(
                    "STOCK",
                    `Cannot change stock of ${sku}: unknown SKU or not enough stock.`,
                );
            }
        }
    });
}

export async function setProductActive(id: string, isActive: boolean): Promise<void> {
    if (!isObjectIdString(id)) return;
    await connectDB();
    await ProductModel.updateOne({ _id: id }, { $set: { isActive } });
}

/** Blocked while any pending order holds stock of this product. Paid orders keep their snapshots. */
export async function deleteProduct(id: string): Promise<void> {
    if (!isObjectIdString(id)) throw new ProductAdminError("NOT_FOUND", "Product not found.");
    await connectDB();
    await mongoose.connection.transaction(async (session) => {
        const pending = await OrderModel.exists({ status: "pending", "items.productId": id }).session(session);
        if (pending) {
            throw new ProductAdminError(
                "HAS_PENDING_ORDERS",
                "This product is in pending orders. Cancel them or wait until they expire.",
            );
        }
        const result = await ProductModel.deleteOne({ _id: id }, { session });
        if (result.deletedCount !== 1) throw new ProductAdminError("NOT_FOUND", "Product not found.");
    });
}

import { cache } from "react";
import type { Types } from "mongoose";
import { connectDB } from "@/server/lib/db";
import { isTranslatedLocale, localized } from "@/server/lib/translations";
import { routing, type Locale } from "@/i18n/routing";
import { ProductModel, type ProductDoc } from "./product.model";
import { priceInfo } from "./pricing";
import { isProductType, type Category, type ProductType } from "./product.schema";

export type ProductVariantDTO = {
    sku: string;
    color: string;
    colorHex?: string;
    size: string;
    inStock: boolean; // exact stock numbers are not exposed publicly
};

export type ProductDTO = {
    id: string;
    slug: string;
    name: string;
    category: Category;
    type?: ProductType;
    description: string;
    composition?: string;
    fabricNotes?: string;
    /** Current price in cents: already reduced while a sale is running. */
    priceCents: number;
    /** Regular price, present only during a sale. */
    compareAtCents?: number;
    percentOff?: number;
    currency: string;
    images: string[];
    variants: ProductVariantDTO[];
    inStock: boolean;
};

type ProductLean = ProductDoc & { _id: Types.ObjectId };

function toDTO(doc: ProductLean, locale: Locale): ProductDTO {
    const text = isTranslatedLocale(locale) ? doc.translations?.[locale] : undefined;
    const variants = doc.variants.map((v) => ({
        sku: v.sku,
        color: v.color,
        colorHex: v.colorHex || undefined,
        size: v.size,
        inStock: v.stock > 0,
    }));
    const price = priceInfo(doc.priceCents, doc.sale, new Date());
    return {
        id: doc._id.toString(),
        slug: doc.slug,
        name: localized(doc.name, text?.name),
        category: doc.category as Category,
        type: isProductType(doc.type) ? doc.type : undefined,
        description: localized(doc.description, text?.description),
        composition: localized(doc.composition ?? "", text?.composition) || undefined,
        fabricNotes: localized(doc.fabricNotes ?? "", text?.fabricNotes) || undefined,
        ...price,
        currency: doc.currency,
        images: doc.images,
        variants,
        inStock: variants.some((v) => v.inStock),
    };
}

export async function listProducts(opts: { category?: Category }, locale: Locale = routing.defaultLocale) {
    await connectDB();
    const docs = await ProductModel.find({
        isActive: true,
        ...(opts.category ? { category: opts.category } : {}),
    })
        .sort({ createdAt: -1 })
        .lean<ProductLean[]>();
    return docs.map((doc) => toDTO(doc, locale));
}

// cache(): generateMetadata and the page share one DB query per request
export const getProductBySlug = cache(
    async (slug: string, locale: Locale = routing.defaultLocale): Promise<ProductDTO | null> => {
        await connectDB();
        const doc = await ProductModel.findOne({ slug, isActive: true }).lean<ProductLean>();
        return doc ? toDTO(doc, locale) : null;
    },
);

export type CurrentPrice = { priceCents: number; currency: string; available: boolean; name: string };

/** Live prices for cart items. Not cached: the cart must see sales start and end. */
export async function getCurrentPrices(
    skus: string[],
    locale: Locale = routing.defaultLocale,
): Promise<Record<string, CurrentPrice>> {
    await connectDB();
    const wanted = new Set(skus);
    const docs = await ProductModel.find({ isActive: true, "variants.sku": { $in: skus } }).lean<ProductLean[]>();
    const now = new Date();

    const prices: Record<string, CurrentPrice> = {};
    for (const doc of docs) {
        const { priceCents } = priceInfo(doc.priceCents, doc.sale, now);
        const name = toDTO(doc, locale).name;
        for (const variant of doc.variants) {
            if (wanted.has(variant.sku)) {
                prices[variant.sku] = { priceCents, currency: doc.currency, available: variant.stock > 0, name };
            }
        }
    }
    return prices;
}

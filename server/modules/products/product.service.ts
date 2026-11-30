import { cache } from "react";
import type { Types } from "mongoose";
import { connectDB } from "@/server/lib/db";
import { ProductModel, type ProductDoc } from "./product.model";
import type { Category } from "./product.schema";

export type ProductVariantDTO = {
    sku: string;
    color: string;
    size: string;
    inStock: boolean; // exact stock numbers are not exposed publicly
};

export type ProductDTO = {
    id: string;
    slug: string;
    name: string;
    category: Category;
    description: string;
    priceCents: number;
    currency: string;
    images: string[];
    variants: ProductVariantDTO[];
    inStock: boolean;
};

type ProductLean = ProductDoc & { _id: Types.ObjectId };

function toDTO(doc: ProductLean): ProductDTO {
    const variants = doc.variants.map((v) => ({
        sku: v.sku,
        color: v.color,
        size: v.size,
        inStock: v.stock > 0,
    }));
    return {
        id: doc._id.toString(),
        slug: doc.slug,
        name: doc.name,
        category: doc.category as Category,
        description: doc.description,
        priceCents: doc.priceCents,
        currency: doc.currency,
        images: doc.images,
        variants,
        inStock: variants.some((v) => v.inStock),
    };
}

export async function listProducts(opts: { category?: Category }) {
    await connectDB();
    const docs = await ProductModel.find({
        isActive: true,
        ...(opts.category ? { category: opts.category } : {}),
    })
        .sort({ createdAt: -1 })
        .lean<ProductLean[]>();
    return docs.map(toDTO);
}

// cache(): generateMetadata and the page share one DB query per request
export const getProductBySlug = cache(
    async (slug: string): Promise<ProductDTO | null> => {
        await connectDB();
        const doc = await ProductModel.findOne({ slug, isActive: true }).lean<ProductLean>();
        return doc ? toDTO(doc) : null;
    },
);
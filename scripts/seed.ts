import mongoose from "mongoose";
import { connectDB } from "@/server/lib/db";
import { ProductModel } from "@/server/modules/products/product.model";
import { OrderModel } from "@/server/modules/orders/order.model";

function variants(prefix: string, color: string, sizes: string[], stock: number) {
    return sizes.map((size) => ({
        sku: `${prefix}-${color.slice(0, 3).toUpperCase()}-${size.replace(/\s/g, "").toUpperCase()}`,
        color,
        size,
        stock,
    }));
}

const CLOTHING_SIZES = ["S", "M", "L", "XL"];

const PRODUCTS = [
    {
        slug: "structured-wool-blazer",
        name: "Structured Wool Blazer",
        category: "clothing",
        description: "A tailored single-breasted blazer in fine virgin wool with a soft, unpadded shoulder.",
        priceCents: 129000,
        variants: variants("BLZ", "Charcoal", CLOTHING_SIZES, 5),
    },
    {
        slug: "silk-crewneck-shirt",
        name: "Silk Crewneck Shirt",
        category: "clothing",
        description: "A fluid crewneck shirt in washed silk, cut for an easy, draped fit.",
        priceCents: 48000,
        variants: variants("SLK", "Ivory", CLOTHING_SIZES, 8),
    },
    {
        slug: "wide-leg-wool-trousers",
        name: "Wide-Leg Wool Trousers",
        category: "clothing",
        description: "High-waisted trousers with a single pleat and a clean, wide leg.",
        priceCents: 59000,
        variants: variants("TRS", "Graphite", CLOTHING_SIZES, 6),
    },
    {
        slug: "cashmere-overcoat",
        name: "Cashmere Overcoat",
        category: "clothing",
        description: "A long, relaxed overcoat in double-faced cashmere with concealed buttons.",
        priceCents: 189000,
        variants: variants("OVC", "Stone", CLOTHING_SIZES, 3),
    },
    {
        slug: "gold-signet-ring",
        name: "Gold Signet Ring",
        category: "jewelry",
        description: "A polished signet ring in 18k recycled gold, hallmarked and made to order.",
        priceCents: 74000,
        variants: variants("RNG", "Gold", ["6", "7", "8", "9"], 4),
    },
    {
        slug: "pearl-drop-earrings",
        name: "Pearl Drop Earrings",
        category: "jewelry",
        description: "Freshwater pearls on slim sterling silver hooks.",
        priceCents: 41000,
        variants: variants("EAR", "Pearl", ["One size"], 10),
    },
    {
        slug: "sterling-chain-bracelet",
        name: "Sterling Chain Bracelet",
        category: "jewelry",
        description: "A fine curb-chain bracelet in sterling silver with a hidden clasp.",
        priceCents: 29000,
        variants: variants("BRC", "Silver", ["One size"], 12),
    },
    {
        slug: "diamond-pendant-necklace",
        name: "Diamond Pendant Necklace",
        category: "jewelry",
        description: "A single 0.30 ct diamond set in white gold on a delicate chain.",
        priceCents: 215000,
        variants: variants("NCK", "White Gold", ["One size"], 2),
    },
].map((p) => ({ ...p, currency: "usd", images: [], isActive: true }));

async function main() {
    if (process.env.NODE_ENV === "production") {
        throw new Error("Seed is for development only");
    }

    await connectDB();
    const dbName = mongoose.connection.name;
    if (!/(dev|test)/i.test(dbName) && process.env.FORCE !== "1") {
        throw new Error(
            `Refusing to wipe database "${dbName}": its name must contain "dev" or "test".`,
        );
    }

    await ProductModel.init(); // build indexes before inserting
    await OrderModel.deleteMany({});
    await ProductModel.deleteMany({});
    await ProductModel.insertMany(PRODUCTS);
    console.log(`Seeded ${PRODUCTS.length} products into "${dbName}"`);
}

main()
    .catch((err) => {
        console.error(err);
        process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
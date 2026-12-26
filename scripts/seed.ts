import mongoose from "mongoose";
import { connectDB } from "@/server/lib/db";
import { ProductModel } from "@/server/modules/products/product.model";
import { OrderModel } from "@/server/modules/orders/order.model";
import { BannerModel } from "@/server/modules/banners/banner.model";
import { BANNER_TRANSLATIONS, PRODUCT_TRANSLATIONS } from "./seed-translations";

// Swatch colors shown on the product page.
const COLOR_HEX: Record<string, string> = {
    Taupe: "#8b7d6b",
    Ivory: "#f1ece1",
    Graphite: "#3a3b3d",
    "Dove Grey": "#b4b5b6",
    Stone: "#bdb5a6",
    Gold: "#c9a24a",
    Silver: "#c4c7cc",
    Pearl: "#f4efe6",
    "White Gold": "#e3e1dc",
};

// Material and fabric notes per product.
const DETAILS: Record<string, { composition: string; fabricNotes: string }> = {
    "structured-wool-blazer": {
        composition: "100% virgin wool, cupro lining",
        fabricNotes: "A lightweight twill with a dry, soft hand. Half-canvassed for a shape that moves with you.",
    },
    "poplin-dress-shirt": {
        composition: "100% long-staple cotton",
        fabricNotes: "Tightly woven poplin that stays crisp through the day. Mother-of-pearl buttons.",
    },
    "pleated-wool-trousers": {
        composition: "98% virgin wool, 2% elastane",
        fabricNotes: "A fluid wool crepe with a little stretch. It drapes cleanly and resists creasing.",
    },
    "merino-crewneck-sweater": {
        composition: "100% extra-fine merino wool",
        fabricNotes: "Fine-gauge knit, soft against the skin and naturally temperature regulating.",
    },
    "cashmere-overcoat": {
        composition: "100% cashmere, double-faced",
        fabricNotes: "Two layers of cashmere joined without a lining, light but warm.",
    },
    "gold-signet-ring": {
        composition: "18k recycled yellow gold",
        fabricNotes: "Polished by hand and hallmarked. The flat face is ready for engraving.",
    },
    "silver-band-ring": {
        composition: "925 sterling silver",
        fabricNotes: "A softly domed band with a high polish that wears in gently over time.",
    },
    "twisted-gold-ring": {
        composition: "18k recycled yellow gold",
        fabricNotes: "A twisted rope texture, cast and finished by hand.",
    },
    "pearl-drop-earrings": {
        composition: "Freshwater pearls, 18k gold hooks",
        fabricNotes: "Each pearl is selected for its lustre, so no two pairs are identical.",
    },
    "sterling-chain-bracelet": {
        composition: "925 sterling silver",
        fabricNotes: "A fine cable chain with a lobster clasp, strong enough for everyday wear.",
    },
    "diamond-pendant-necklace": {
        composition: "18k white gold, 0.30 ct diamond",
        fabricNotes: "A single bezel-set diamond on a fine chain.",
    },
};

function variants(prefix: string, color: string, sizes: string[], stock: number) {
    return sizes.map((size) => ({
        sku: `${prefix}-${color.slice(0, 3).toUpperCase()}-${size.replace(/\s/g, "").toUpperCase()}`,
        color,
        ...(COLOR_HEX[color] ? { colorHex: COLOR_HEX[color] } : {}),
        size,
        stock,
    }));
}

const CLOTHING_SIZES = ["S", "M", "L", "XL"];

const HAS_PHOTOS = new Set([
    "structured-wool-blazer",
    "poplin-dress-shirt",
    "pleated-wool-trousers",
    "merino-crewneck-sweater",
    "gold-signet-ring",
    "silver-band-ring",
    "twisted-gold-ring",
    "pearl-drop-earrings",
    "sterling-chain-bracelet",
]);

const BANNERS = [
    {
        title: "The tailoring edit",
        label: "New season",
        subtitle: "Wool blazers and pleated trousers, cut for a quiet silhouette.",
        image: "/banners/hero-tailoring.jpg",
        ctaLabel: "Shop blazers",
        href: "/products?type=blazers",
        priority: 90,
    },
    {
        title: "Poplin shirts",
        label: "Essentials",
        image: "/banners/panel-shirt-model.jpg",
        ctaLabel: "Shop now",
        href: "/products?type=shirts",
        priority: 50,
    },
    {
        title: "Pleated trousers",
        label: "Tailoring",
        image: "/banners/panel-trousers-model.jpg",
        ctaLabel: "Shop now",
        href: "/products?type=trousers",
        priority: 40,
    },
    {
        title: "Merino knitwear",
        label: "Most popular",
        image: "/products/merino-crewneck-sweater-2.jpg",
        ctaLabel: "Shop now",
        href: "/products?type=knitwear",
        priority: 30,
    },
    {
        title: "Sale",
        label: "Limited time",
        image: "/banners/panel-sale-flatlay.jpg",
        ctaLabel: "Shop now",
        href: "/products?sale=1",
        priority: 20,
    },
].map((b) => ({ ...b, translations: BANNER_TRANSLATIONS[b.title], isActive: true }));

const PRODUCTS = [
    {
        slug: "structured-wool-blazer",
        type: "blazers",
        name: "Structured Wool Blazer",
        category: "clothing",
        description: "A tailored single-breasted blazer in fine virgin wool with a soft, unpadded shoulder.",
        priceCents: 129000,
        variants: variants("BLZ", "Taupe", CLOTHING_SIZES, 5),
    },
    {
        slug: "poplin-dress-shirt",
        type: "shirts",
        name: "Poplin Dress Shirt",
        category: "clothing",
        description: "A crisp long-sleeve shirt in fine cotton poplin with a concealed placket and a soft point collar.",
        priceCents: 48000,
        sale: { percent: 20 }, // demo sale so the Sale tab and banner have something to show
        variants: variants("SHT", "Ivory", CLOTHING_SIZES, 8),
    },
    {
        slug: "pleated-wool-trousers",
        type: "trousers",
        name: "Pleated Wool Trousers",
        category: "clothing",
        description: "High-waisted trousers with a single pleat and a clean, straight leg.",
        priceCents: 59000,
        variants: variants("TRS", "Graphite", CLOTHING_SIZES, 6),
    },
    {
        slug: "merino-crewneck-sweater",
        type: "knitwear",
        name: "Merino Crewneck Sweater",
        category: "clothing",
        description: "A fine-gauge crewneck sweater in extra-fine merino wool with ribbed trims.",
        priceCents: 36000,
        variants: variants("SWT", "Dove Grey", CLOTHING_SIZES, 7),
    },
    {
        slug: "cashmere-overcoat",
        type: "coats",
        name: "Cashmere Overcoat",
        category: "clothing",
        description: "A long, relaxed overcoat in double-faced cashmere with concealed buttons.",
        priceCents: 189000,
        variants: variants("OVC", "Stone", CLOTHING_SIZES, 3),
    },
    {
        slug: "gold-signet-ring",
        type: "rings",
        name: "Gold Signet Ring",
        category: "jewelry",
        description: "A polished signet ring in 18k recycled gold, hallmarked and made to order.",
        priceCents: 74000,
        variants: variants("RNG", "Gold", ["6", "7", "8", "9"], 4),
    },
    {
        slug: "silver-band-ring",
        type: "rings",
        name: "Sterling Silver Band Ring",
        category: "jewelry",
        description: "A slim, softly domed band in polished sterling silver. Made to be worn alone or stacked.",
        priceCents: 19000,
        variants: variants("RSB", "Silver", ["6", "7", "8", "9"], 6),
    },
    {
        slug: "twisted-gold-ring",
        type: "rings",
        name: "Twisted Gold Ring",
        category: "jewelry",
        description: "A slim band in 18k recycled gold with a twisted rope texture.",
        priceCents: 52000,
        variants: variants("RTG", "Gold", ["6", "7", "8", "9"], 5),
    },
    {
        slug: "pearl-drop-earrings",
        type: "earrings",
        name: "Pearl Drop Earrings",
        category: "jewelry",
        description: "Freshwater pearls on slim 18k gold hooks.",
        priceCents: 41000,
        variants: variants("EAR", "Pearl", ["One size"], 10),
    },
    {
        slug: "sterling-chain-bracelet",
        type: "bracelets",
        name: "Sterling Chain Bracelet",
        category: "jewelry",
        description: "A fine cable-chain bracelet in sterling silver with a lobster clasp.",
        priceCents: 29000,
        variants: variants("BRC", "Silver", ["One size"], 12),
    },
    {
        slug: "diamond-pendant-necklace",
        type: "necklaces",
        name: "Diamond Pendant Necklace",
        category: "jewelry",
        description: "A single 0.30 ct diamond set in white gold on a delicate chain.",
        priceCents: 215000,
        variants: variants("NCK", "White Gold", ["One size"], 2),
    },
].map((p) => ({
    ...p,
    ...DETAILS[p.slug],
    translations: PRODUCT_TRANSLATIONS[p.slug],
    currency: "usd",
    images: [],
    // Products without photos stay hidden; show them in the admin panel once photos exist.
    isActive: HAS_PHOTOS.has(p.slug),
}));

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
    await BannerModel.deleteMany({});
    await BannerModel.insertMany(BANNERS);
    console.log(`Seeded ${PRODUCTS.length} products and ${BANNERS.length} banners into "${dbName}"`);
}

main()
    .catch((err) => {
        console.error(err);
        process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
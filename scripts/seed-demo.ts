import mongoose from "mongoose";
import { connectDB } from "@/server/lib/db";
import { OrderModel } from "@/server/modules/orders/order.model";
import { ProductModel } from "@/server/modules/products/product.model";
import { DEMO_SESSION_PREFIX, buildDemoOrders, type DemoProduct } from "./demo-orders";

// Adds example orders so the admin panel has something to show.
// Run `npm run seed:demo` to add them (replacing earlier ones) or `npm run seed:demo -- --clear` to remove them.
// Demo orders never touch stock and are recognised by their "demo_" session id.
async function main() {
    if (process.env.NODE_ENV === "production") throw new Error("Demo data is for development only");

    await connectDB();
    const dbName = mongoose.connection.name;
    if (!/(dev|test)/i.test(dbName) && process.env.FORCE !== "1") {
        throw new Error(`Refusing to write demo data to "${dbName}": its name must contain "dev" or "test".`);
    }

    const demoFilter = { stripeSessionId: { $regex: `^${DEMO_SESSION_PREFIX}` } };
    const removed = await OrderModel.collection.deleteMany(demoFilter);

    if (process.argv.includes("--clear")) {
        console.log(`Removed ${removed.deletedCount} demo orders from "${dbName}"`);
        return;
    }

    const products = await ProductModel.find({ isActive: true })
        .select("slug name priceCents currency variants.sku variants.color variants.size")
        .lean<DemoProduct[]>();

    const orders = buildDemoOrders(products);
    // Written directly so the back-dated timestamps are kept.
    await OrderModel.collection.insertMany(orders);
    console.log(`Added ${orders.length} demo orders to "${dbName}" (removed ${removed.deletedCount} old ones)`);
}

main()
    .catch((err) => {
        console.error(err);
        process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());

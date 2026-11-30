import { existsSync } from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { connectDB } from "@/server/lib/db";
import { ProductModel } from "@/server/modules/products/product.model";

const EXTENSIONS = ["jpg", "jpeg", "png", "webp", "avif"];

async function main() {
    await connectDB();
    const dir = path.join(process.cwd(), "public", "products");
    let linked = 0;

    for (const product of await ProductModel.find({}, { slug: 1 })) {
        const ext = EXTENSIONS.find((e) =>
            existsSync(path.join(dir, `${product.slug}.${e}`)),
        );
        if (!ext) {
            console.log(`- no image for ${product.slug}`);
            continue;
        }
        await ProductModel.updateOne(
            { _id: product._id },
            { $set: { images: [`/products/${product.slug}.${ext}`] } },
        );
        linked++;
        console.log(`+ ${product.slug}.${ext}`);
    }
    console.log(`Linked ${linked} image(s)`);
}

main()
    .catch((err) => {
        console.error(err);
        process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
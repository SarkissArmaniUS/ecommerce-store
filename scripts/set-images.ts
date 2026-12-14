import { existsSync } from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { connectDB } from "@/server/lib/db";
import { ProductModel } from "@/server/modules/products/product.model";

const EXTENSIONS = ["jpg", "jpeg", "png", "webp", "avif"];
const MAX_IMAGES = 5;

// Files are named <slug>.jpg, <slug>-2.jpg, <slug>-3.jpg ...; the first one is the main photo.
function findImages(dir: string, slug: string): string[] {
    const found: string[] = [];
    for (let n = 1; n <= MAX_IMAGES; n++) {
        const base = n === 1 ? slug : `${slug}-${n}`;
        const ext = EXTENSIONS.find((e) => existsSync(path.join(dir, `${base}.${e}`)));
        if (!ext) break;
        found.push(`/products/${base}.${ext}`);
    }
    return found;
}

async function main() {
    await connectDB();
    const dir = path.join(process.cwd(), "public", "products");
    let linked = 0;

    for (const product of await ProductModel.find({}, { slug: 1 })) {
        const images = findImages(dir, product.slug);
        if (images.length === 0) {
            console.log(`- no image for ${product.slug}`);
            continue;
        }
        await ProductModel.updateOne({ _id: product._id }, { $set: { images } });
        linked++;
        console.log(`+ ${product.slug}: ${images.length} image(s)`);
    }
    console.log(`Linked images for ${linked} product(s)`);
}

main()
    .catch((err) => {
        console.error(err);
        process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());

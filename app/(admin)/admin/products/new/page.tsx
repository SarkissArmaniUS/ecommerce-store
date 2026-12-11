import type { Metadata } from "next";
import { requireAdmin } from "@/server/lib/require-admin";
import { createProductAction } from "../actions";
import { ProductForm } from "../product-form";

export const metadata: Metadata = { title: "New product" };

export default async function NewProductPage() {
    await requireAdmin();

    return (
        <div>
            <h1 className="font-display text-4xl">New product</h1>
            <div className="mt-10">
                <ProductForm action={createProductAction} />
            </div>
        </div>
    );
}

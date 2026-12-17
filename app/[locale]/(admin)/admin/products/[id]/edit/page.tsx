import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/server/lib/require-admin";
import { getProductForEdit } from "@/server/modules/products/product.admin";
import { updateProductAction } from "../../actions";
import { EditProductForm } from "../../edit-product-form";

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProductPage(props: PageProps<"/[locale]/admin/products/[id]/edit">) {
    await requireAdmin();

    const { id } = await props.params;
    const product = await getProductForEdit(id);
    if (!product) notFound();

    return (
        <div>
            <h1 className="font-display text-4xl">Edit product</h1>
            <div className="mt-10">
                <EditProductForm product={product} action={updateProductAction} />
            </div>
        </div>
    );
}

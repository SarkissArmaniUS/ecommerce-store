"use server";

import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { isObjectIdString } from "@/server/lib/object-id";
import { requireAdmin } from "@/server/lib/require-admin";
import {
    ProductAdminError,
    createProduct,
    deleteProduct,
    setProductActive,
    updateProduct,
} from "@/server/modules/products/product.admin";
import {
    parseCreateProductForm,
    parseEditProductForm,
    type ProductFormState,
} from "@/server/modules/products/product.schema";

// Server actions are public endpoints: every action checks the admin role itself.

/** Refresh ISR pages right away instead of waiting for the 60 second revalidate. */
function refreshStorefront() {
    revalidatePath("/products/[slug]", "page");
    revalidatePath("/products");
    revalidatePath("/");
    revalidatePath("/admin/products");
}

export async function createProductAction(
    _prev: ProductFormState,
    formData: FormData,
): Promise<ProductFormState> {
    await requireAdmin();

    const parsed = parseCreateProductForm(formData);
    if (!parsed.ok) {
        return { error: "Please fix the highlighted fields.", fieldErrors: parsed.fieldErrors, values: parsed.values };
    }

    try {
        await createProduct(parsed.data);
    } catch (err) {
        if (err instanceof ProductAdminError) {
            return { error: err.message, values: parsed.values };
        }
        throw err;
    }

    refreshStorefront();
    redirect({ href: { pathname: "/admin/products", query: { notice: "created" } }, locale: await getLocale() }); // outside try/catch: redirect() works by throwing
}

export async function updateProductAction(
    _prev: ProductFormState,
    formData: FormData,
): Promise<ProductFormState> {
    await requireAdmin();

    const parsed = parseEditProductForm(formData);
    if (!parsed.ok) {
        return { error: "Please fix the highlighted fields.", fieldErrors: parsed.fieldErrors, values: parsed.values };
    }

    try {
        await updateProduct(parsed.data);
    } catch (err) {
        if (err instanceof ProductAdminError) {
            return { error: err.message, values: parsed.values };
        }
        throw err;
    }

    refreshStorefront();
    redirect({ href: { pathname: "/admin/products", query: { notice: "updated" } }, locale: await getLocale() });
}

export async function setProductActiveAction(formData: FormData): Promise<void> {
    await requireAdmin();
    const id = formData.get("id");
    if (!isObjectIdString(id)) return;

    await setProductActive(id, formData.get("active") === "1");
    refreshStorefront();
}

export async function deleteProductAction(formData: FormData): Promise<void> {
    await requireAdmin();
    const id = formData.get("id");
    if (!isObjectIdString(id)) return;

    let notice = "deleted";
    try {
        await deleteProduct(id);
    } catch (err) {
        if (err instanceof ProductAdminError && err.code === "HAS_PENDING_ORDERS") {
            notice = "blocked";
        } else if (!(err instanceof ProductAdminError)) {
            throw err;
        }
    }

    refreshStorefront();
    redirect({ href: { pathname: "/admin/products", query: { notice } }, locale: await getLocale() });
}

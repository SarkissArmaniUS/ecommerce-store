import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { formatPrice } from "@/components/shop/product-card";
import { DeleteButton } from "@/components/ui/delete-button";
import { SubmitButton } from "@/components/ui/submit-button";
import { requireAdmin } from "@/server/lib/require-admin";
import { typeLabel } from "@/server/modules/products/product.schema";
import { listProductsAdmin } from "@/server/modules/products/product.admin";
import { deleteProductAction, setProductActiveAction } from "./actions";

export const metadata: Metadata = { title: "Products" };

const NOTICES: Record<string, { text: string; tone: "ok" | "warn" }> = {
    created: { text: "Product created.", tone: "ok" },
    updated: { text: "Product updated.", tone: "ok" },
    deleted: { text: "Product deleted.", tone: "ok" },
    blocked: {
        text: "Not deleted: the product is in pending orders. Cancel them or wait until they expire.",
        tone: "warn",
    },
};

export default async function AdminProductsPage(props: PageProps<"/[locale]/admin/products">) {
    await requireAdmin();

    const { notice: rawNotice } = await props.searchParams;
    const notice = typeof rawNotice === "string" ? NOTICES[rawNotice] : undefined;
    const products = await listProductsAdmin();

    return (
        <div>
            <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="font-display text-4xl">Products</h1>
                <Link
                    href="/admin/products/new"
                    className="bg-foreground px-6 py-2 text-sm text-background hover:bg-foreground/85"
                >
                    New product
                </Link>
            </div>

            {notice && (
                <p
                    role="status"
                    className={`mt-6 border px-4 py-3 text-sm ${
                        notice.tone === "ok" ? "border-border bg-surface" : "border-red-700 text-red-700"
                    }`}
                >
                    {notice.text}
                </p>
            )}

            {products.length === 0 ? (
                <p className="mt-12 text-muted">No products yet. Create the first one.</p>
            ) : (
                <div className="mt-8 overflow-x-auto">
                    <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
                        <thead>
                            <tr className="border-b border-border text-muted">
                                <th className="py-3 pr-4 font-normal">Name</th>
                                <th className="py-3 pr-4 font-normal">Type</th>
                                <th className="py-3 pr-4 font-normal">Price</th>
                                <th className="py-3 pr-4 font-normal">Stock</th>
                                <th className="py-3 pr-4 font-normal">Status</th>
                                <th className="py-3 font-normal">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {products.map((p) => (
                                <tr key={p.id} className="border-b border-border">
                                    <td className="py-4 pr-4">{p.name}</td>
                                    <td className="py-4 pr-4">{p.type ? typeLabel(p.type) : p.category}</td>
                                    <td className="py-4 pr-4">
                                        {formatPrice(p.priceCents, p.currency)}
                                        {p.percentOff ? <span className="ml-2 text-xs">−{p.percentOff}% sale</span> : null}
                                    </td>
                                    <td className="py-4 pr-4">{p.totalStock}</td>
                                    <td className="py-4 pr-4">{p.isActive ? "Visible" : "Hidden"}</td>
                                    <td className="py-4">
                                        <div className="flex items-center gap-5">
                                            <Link href={`/admin/products/${p.id}/edit`} className="hover:underline">
                                                Edit
                                            </Link>
                                            <form action={setProductActiveAction}>
                                                <input type="hidden" name="id" value={p.id} />
                                                <input type="hidden" name="active" value={p.isActive ? "0" : "1"} />
                                                <SubmitButton
                                                    pendingLabel="…"
                                                    className="text-muted hover:text-foreground disabled:opacity-60"
                                                >
                                                    {p.isActive ? "Hide" : "Show"}
                                                </SubmitButton>
                                            </form>
                                            <DeleteButton id={p.id} name={p.name} action={deleteProductAction} />
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

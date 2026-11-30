import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/shop/product-card";
import { categorySchema } from "@/server/modules/products/product.schema";
import { listProducts } from "@/server/modules/products/product.service";

export const metadata: Metadata = { title: "Products" };

const FILTERS = [
    { label: "All", href: "/products", value: undefined },
    { label: "Clothing", href: "/products?category=clothing", value: "clothing" },
    { label: "Jewelry", href: "/products?category=jewelry", value: "jewelry" },
] as const;

export default async function ProductsPage(props: PageProps<"/products">) {
    const { category: raw } = await props.searchParams;
    const parsed = categorySchema.safeParse(raw); // anything invalid falls back to "all"
    const category = parsed.success ? parsed.data : undefined;

    const products = await listProducts({ category });

    return (
        <div className="mx-auto max-w-6xl px-6 py-12">
            <h1 className="font-display text-4xl">Products</h1>

            <nav aria-label="Filter" className="mt-8 flex gap-6 text-sm">
                {FILTERS.map((f) => (
                    <Link
                        key={f.label}
                        href={f.href}
                        aria-current={f.value === category ? "page" : undefined}
                        className={
                            f.value === category
                                ? "border-b border-foreground pb-1"
                                : "pb-1 text-muted hover:text-foreground"
                        }
                    >
                        {f.label}
                    </Link>
                ))}
            </nav>

            {products.length === 0 ? (
                <p className="mt-16 text-muted">No products yet.</p>
            ) : (
                <ul className="mt-10 grid grid-cols-2 gap-x-6 gap-y-12 sm:grid-cols-3 lg:grid-cols-4">
                    {products.map((p) => (
                        <li key={p.id}>
                            <ProductCard product={p} />
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { ProductCard } from "@/components/shop/product-card";
import {
    applyCatalogQuery,
    catalogHref,
    parseCatalogQuery,
} from "@/server/modules/products/product.catalog";
import { typeLabel } from "@/server/modules/products/product.schema";
import { listProducts } from "@/server/modules/products/product.service";

export const metadata: Metadata = { title: "Products" };

function chipClass(active: boolean) {
    return active ? "border-b border-foreground pb-1" : "pb-1 text-muted hover:text-foreground";
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export default async function ProductsPage(props: PageProps<"/[locale]/products">) {
    const query = parseCatalogQuery(await props.searchParams);
    const all = await listProducts({});
    const { visible, categories, types, facets, hasSale } = applyCatalogQuery(all, query);
    const hasVariantFilter = Boolean(query.size || query.color);

    return (
        <div className="mx-auto max-w-6xl px-6 py-12">
            <h1 className="font-display text-4xl">Products</h1>

            <nav aria-label="Category" className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                <Link
                    href="/products"
                    aria-current={!query.category && !query.sale ? "page" : undefined}
                    className={chipClass(!query.category && !query.sale)}
                >
                    All
                </Link>
                {categories.map((category) => (
                    <Link
                        key={category}
                        href={catalogHref({ category })}
                        aria-current={query.category === category ? "page" : undefined}
                        className={chipClass(query.category === category)}
                    >
                        {capitalize(category)}
                    </Link>
                ))}
                {(hasSale || query.sale) && (
                    <Link
                        href={catalogHref({ sale: true })}
                        aria-current={query.sale ? "page" : undefined}
                        className={chipClass(Boolean(query.sale))}
                    >
                        Sale
                    </Link>
                )}
            </nav>

            {types.length > 0 && (
                <nav aria-label="Type" className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                    <Link
                        href={catalogHref({ category: query.category, sale: query.sale })}
                        aria-current={!query.type ? "page" : undefined}
                        className={chipClass(!query.type)}
                    >
                        All types
                    </Link>
                    {types.map((type) => (
                        <Link
                            key={type}
                            href={catalogHref({ type, sale: query.sale })}
                            aria-current={query.type === type ? "page" : undefined}
                            className={chipClass(query.type === type)}
                        >
                            {typeLabel(type)}
                        </Link>
                    ))}
                </nav>
            )}

            <div className="mt-8 flex flex-col gap-4 border-y border-border py-5 text-sm">
                {facets.sizes.length > 0 && (
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                        <span className="w-14 text-muted">Size</span>
                        {facets.sizes.map((size) => {
                            const active = query.size?.toLowerCase() === size.toLowerCase();
                            return (
                                <Link
                                    key={size}
                                    href={catalogHref({ ...query, size: active ? undefined : size })}
                                    aria-pressed={active}
                                    className={chipClass(active)}
                                >
                                    {size}
                                </Link>
                            );
                        })}
                    </div>
                )}
                {facets.colors.length > 0 && (
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                        <span className="w-14 text-muted">Color</span>
                        {facets.colors.map((color) => {
                            const active = query.color?.toLowerCase() === color.toLowerCase();
                            return (
                                <Link
                                    key={color}
                                    href={catalogHref({ ...query, color: active ? undefined : color })}
                                    aria-pressed={active}
                                    className={chipClass(active)}
                                >
                                    {color}
                                </Link>
                            );
                        })}
                    </div>
                )}
                <div className="flex items-center justify-between text-muted">
                    <span>
                        {visible.length} {visible.length === 1 ? "product" : "products"}
                    </span>
                    {hasVariantFilter && (
                        <Link
                            href={catalogHref({ category: query.category, type: query.type, sale: query.sale })}
                            className="hover:text-foreground hover:underline"
                        >
                            Clear size and color
                        </Link>
                    )}
                </div>
            </div>

            {visible.length === 0 ? (
                <p className="mt-16 text-muted">
                    {hasVariantFilter ? "Nothing matches these filters." : "No products yet."}
                </p>
            ) : (
                <ul className="mt-10 grid grid-cols-2 gap-x-6 gap-y-12 sm:grid-cols-3 lg:grid-cols-4">
                    {visible.map((p) => (
                        <li key={p.id}>
                            <ProductCard product={p} />
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

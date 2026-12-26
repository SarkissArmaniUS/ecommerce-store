import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { parseLocale } from "@/i18n/locale";
import { getColorLabel } from "@/i18n/color-server";
import { ProductCard } from "@/components/shop/product-card";
import {
    applyCatalogQuery,
    catalogHref,
    parseCatalogQuery,
} from "@/server/modules/products/product.catalog";
import { listProducts } from "@/server/modules/products/product.service";

export async function generateMetadata(props: PageProps<"/[locale]/products">): Promise<Metadata> {
    const locale = parseLocale((await props.params).locale);
    const t = await getTranslations({ locale, namespace: "Catalog" });
    return { title: t("title") };
}

function chipClass(active: boolean) {
    return active ? "border-b border-foreground pb-1" : "pb-1 text-muted hover:text-foreground";
}

export default async function ProductsPage(props: PageProps<"/[locale]/products">) {
    const locale = parseLocale((await props.params).locale);
    setRequestLocale(locale);
    const t = await getTranslations("Catalog");
    const tCategory = await getTranslations("Categories");
    const tType = await getTranslations("Types");
    const query = parseCatalogQuery(await props.searchParams);
    const colorLabel = await getColorLabel();
    const all = await listProducts({}, locale);
    const { visible, categories, types, facets, hasSale } = applyCatalogQuery(all, query);
    const hasVariantFilter = Boolean(query.size || query.color);

    return (
        <div className="mx-auto max-w-6xl px-6 py-12">
            <h1 className="font-display text-4xl">{t("title")}</h1>

            <nav aria-label={t("categoryNav")} className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                <Link
                    href="/products"
                    aria-current={!query.category && !query.sale ? "page" : undefined}
                    className={chipClass(!query.category && !query.sale)}
                >
                    {t("all")}
                </Link>
                {categories.map((category) => (
                    <Link
                        key={category}
                        href={catalogHref({ category })}
                        aria-current={query.category === category ? "page" : undefined}
                        className={chipClass(query.category === category)}
                    >
                        {tCategory(category)}
                    </Link>
                ))}
                {(hasSale || query.sale) && (
                    <Link
                        href={catalogHref({ sale: true })}
                        aria-current={query.sale ? "page" : undefined}
                        className={chipClass(Boolean(query.sale))}
                    >
                        {t("sale")}
                    </Link>
                )}
            </nav>

            {types.length > 0 && (
                <nav aria-label={t("typeNav")} className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                    <Link
                        href={catalogHref({ category: query.category, sale: query.sale })}
                        aria-current={!query.type ? "page" : undefined}
                        className={chipClass(!query.type)}
                    >
                        {t("allTypes")}
                    </Link>
                    {types.map((type) => (
                        <Link
                            key={type}
                            href={catalogHref({ type, sale: query.sale })}
                            aria-current={query.type === type ? "page" : undefined}
                            className={chipClass(query.type === type)}
                        >
                            {tType(type)}
                        </Link>
                    ))}
                </nav>
            )}

            <div className="mt-8 flex flex-col gap-4 border-y border-border py-5 text-sm">
                {facets.sizes.length > 0 && (
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                        <span className="w-14 text-muted">{t("size")}</span>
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
                        <span className="w-14 text-muted">{t("color")}</span>
                        {facets.colors.map((color) => {
                            const active = query.color?.toLowerCase() === color.toLowerCase();
                            return (
                                <Link
                                    key={color}
                                    href={catalogHref({ ...query, color: active ? undefined : color })}
                                    aria-pressed={active}
                                    className={chipClass(active)}
                                >
                                    {colorLabel(color)}
                                </Link>
                            );
                        })}
                    </div>
                )}
                <div className="flex items-center justify-between text-muted">
                    <span>{t("count", { count: visible.length })}</span>
                    {hasVariantFilter && (
                        <Link
                            href={catalogHref({ category: query.category, type: query.type, sale: query.sale })}
                            className="hover:text-foreground hover:underline"
                        >
                            {t("clearFilters")}
                        </Link>
                    )}
                </div>
            </div>

            {visible.length === 0 ? (
                <p className="mt-16 text-muted">
                    {hasVariantFilter ? t("noMatch") : t("empty")}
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

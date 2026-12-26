import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PriceTag } from "@/components/shop/price-tag";
import { ProductGallery } from "@/components/shop/product-gallery";
import { SizeSelector } from "@/components/shop/size-selector";
import { parseLocale } from "@/i18n/locale";
import {
    getProductBySlug,
    listProducts,
} from "@/server/modules/products/product.service";

export const revalidate = 60;

export async function generateStaticParams() {
    try {
        const products = await listProducts({});
        return products.map((p) => ({ slug: p.slug }));
    } catch {
        return []; // build must not fail if the DB is unreachable; pages render on demand
    }
}

export async function generateMetadata(
    props: PageProps<"/[locale]/products/[slug]">,
): Promise<Metadata> {
    const { slug, locale: rawLocale } = await props.params;
    const product = await getProductBySlug(slug, parseLocale(rawLocale));
    if (!product) return {};

    const description = product.description.slice(0, 160);
    const url = `/products/${product.slug}`;
    return {
        title: product.name,
        description,
        alternates: { canonical: url },
        openGraph: {
            title: product.name,
            description,
            url,
            images: product.images[0] ? [{ url: product.images[0] }] : undefined,
        },
    };
}

export default async function ProductPage(props: PageProps<"/[locale]/products/[slug]">) {
    const { slug, locale: rawLocale } = await props.params;
    const locale = parseLocale(rawLocale);
    setRequestLocale(locale);
    const t = await getTranslations("Product");
    const tType = await getTranslations("Types");
    const tCategory = await getTranslations("Categories");
    const product = await getProductBySlug(slug, locale);
    if (!product) notFound();

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.name,
        description: product.description,
        image: product.images,
        ...(product.composition ? { material: product.composition } : {}),
        ...(product.variants[0]?.color ? { color: product.variants[0].color } : {}),
        offers: {
            "@type": "Offer",
            price: (product.priceCents / 100).toFixed(2),
            priceCurrency: product.currency.toUpperCase(),
            availability: product.inStock
                ? "https://schema.org/InStock"
                : "https://schema.org/OutOfStock",
        },
    };

    return (
        <div className="mx-auto grid max-w-6xl gap-12 px-6 py-12 md:grid-cols-2">
            <ProductGallery images={product.images} name={product.name} />

            <div className="flex flex-col gap-6">
                <div>
                    <p className="text-sm capitalize text-muted">
                        {product.type ? tType(product.type) : tCategory(product.category)}
                    </p>
                    <h1 className="font-display mt-2 text-4xl">{product.name}</h1>
                    <p className="mt-4 text-xl">
                        <PriceTag
                            priceCents={product.priceCents}
                            compareAtCents={product.compareAtCents}
                            percentOff={product.percentOff}
                            currency={product.currency}
                        />
                    </p>
                </div>

                <p className="max-w-prose text-muted">{product.description}</p>

                <SizeSelector product={product} />

                {(product.composition || product.fabricNotes) && (
                    <section className="border-t border-border pt-6">
                        <h2 className="text-xs uppercase tracking-[0.2em] text-muted">{t("material")}</h2>
                        {product.composition && <p className="mt-3">{product.composition}</p>}
                        {product.fabricNotes && <p className="mt-2 max-w-prose text-muted">{product.fabricNotes}</p>}
                    </section>
                )}
            </div>

            <script
                type="application/ld+json"
                // "<" escaped so admin-entered text can never close the script tag
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
                }}
            />
        </div>
    );
}
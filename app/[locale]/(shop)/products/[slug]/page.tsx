import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { PriceTag } from "@/components/shop/price-tag";
import { ProductGallery } from "@/components/shop/product-gallery";
import { typeLabel } from "@/server/modules/products/product.schema";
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
    const { slug } = await props.params;
    const product = await getProductBySlug(slug);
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
    const product = await getProductBySlug(slug);
    if (!product) notFound();

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.name,
        description: product.description,
        image: product.images,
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
                        {product.type ? typeLabel(product.type) : product.category}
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
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { formatPrice } from "@/components/shop/product-card";
import { ProductImage } from "@/components/shop/product-image";
import { SizeSelector } from "@/components/shop/size-selector";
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
    props: PageProps<"/products/[slug]">,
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

export default async function ProductPage(props: PageProps<"/products/[slug]">) {
    const { slug } = await props.params;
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
            <ProductImage
                src={product.images[0]}
                alt={product.name}
                sizes="(min-width: 768px) 50vw, 100vw"
                priority
            />

            <div className="flex flex-col gap-6">
                <div>
                    <p className="text-sm capitalize text-muted">{product.category}</p>
                    <h1 className="font-display mt-2 text-4xl">{product.name}</h1>
                    <p className="mt-4 text-xl">
                        {formatPrice(product.priceCents, product.currency)}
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

// import type { Metadata } from "next";
// import Link from "next/link";
// import { ProductCard } from "@/components/shop/product-card";
// import { categorySchema } from "@/server/modules/products/product.schema";
// import { listProducts } from "@/server/modules/products/product.service";
//
// export const metadata: Metadata = { title: "Products" };
//
// const FILTERS = [
//     { label: "All", href: "/products", value: undefined },
//     { label: "Clothing", href: "/products?category=clothing", value: "clothing" },
//     { label: "Jewelry", href: "/products?category=jewelry", value: "jewelry" },
// ] as const;
//
// export default async function ProductsPage(props: PageProps<"/products">) {
//     const { category: raw } = await props.searchParams;
//     const parsed = categorySchema.safeParse(raw); // anything invalid falls back to "all"
//     const category = parsed.success ? parsed.data : undefined;
//
//     const products = await listProducts({ category });
//
//     return (
//         <div className="mx-auto max-w-6xl px-6 py-12">
//             <h1 className="font-display text-4xl">Products</h1>
//
//             <nav aria-label="Filter" className="mt-8 flex gap-6 text-sm">
//                 {FILTERS.map((f) => (
//                     <Link
//                         key={f.label}
//                         href={f.href}
//                         aria-current={f.value === category ? "page" : undefined}
//                         className={
//                             f.value === category
//                                 ? "border-b border-foreground pb-1"
//                                 : "pb-1 text-muted hover:text-foreground"
//                         }
//                     >
//                         {f.label}
//                     </Link>
//                 ))}
//             </nav>
//
//             {products.length === 0 ? (
//                 <p className="mt-16 text-muted">No products yet.</p>
//             ) : (
//                 <ul className="mt-10 grid grid-cols-2 gap-x-6 gap-y-12 sm:grid-cols-3 lg:grid-cols-4">
//                     {products.map((p) => (
//                         <li key={p.id}>
//                             <ProductCard product={p} />
//                         </li>
//                     ))}
//                 </ul>
//             )}
//         </div>
//     );
// }
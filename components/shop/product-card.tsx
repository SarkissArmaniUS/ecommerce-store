import { Link } from "@/i18n/navigation";
import type { ProductDTO } from "@/server/modules/products/product.service";
import { PriceTag } from "./price-tag";
import { ProductImage } from "./product-image";

export function formatPrice(cents: number, currency: string) {
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: currency.toUpperCase(),
    }).format(cents / 100);
}

export function ProductCard({ product }: { product: ProductDTO }) {
    return (
        <Link href={`/products/${product.slug}`} className="group block">
            <ProductImage
                src={product.images[0]}
                hoverSrc={product.images[1]}
                alt={product.name}
                sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            />
            <div className="mt-4 flex items-start justify-between gap-4">
                <h2 className="text-sm group-hover:underline">{product.name}</h2>
                <p className="text-sm text-muted">
                    {product.inStock ? (
                        <PriceTag
                            priceCents={product.priceCents}
                            compareAtCents={product.compareAtCents}
                            percentOff={product.percentOff}
                            currency={product.currency}
                        />
                    ) : (
                        "Sold out"
                    )}
                </p>
            </div>
        </Link>
    );
}
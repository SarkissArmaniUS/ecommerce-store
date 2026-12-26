"use client";

import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { cartStore } from "@/components/cart/cart-store";
import { useColorLabel } from "@/i18n/color-client";
import type { ProductDTO } from "@/server/modules/products/product.service";

export function SizeSelector({ product }: { product: ProductDTO }) {
    const t = useTranslations("Product");
    const colorLabel = useColorLabel();
    const colors = [...new Set(product.variants.map((v) => v.color))];
    const hexOf = (c: string) => product.variants.find((v) => v.color === c && v.colorHex)?.colorHex;
    const [color, setColor] = useState(
        () => (product.variants.find((v) => v.inStock) ?? product.variants[0])?.color,
    );
    const [sku, setSku] = useState<string | null>(null);
    const [added, setAdded] = useState(false);

    if (!product.inStock) {
        return <p className="text-sm text-muted">{t("soldOut")}</p>;
    }

    const options = product.variants.filter((v) => v.color === color);
    const selected = options.find((v) => v.sku === sku);

    function addToCart() {
        if (!selected) return;
        cartStore.add(
            {
                sku: selected.sku,
                name: product.name,
                slug: product.slug,
                size: selected.size,
                color: selected.color,
                priceCents: product.priceCents,
                currency: product.currency,
                image: product.images[0],
            },
            1,
        );
        setAdded(true);
    }

    return (
        <div className="flex flex-col gap-6">
            {colors.length > 1 && (
                <div>
                    <p className="text-sm">{t("color", { color: colorLabel(color ?? "") })}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                        {colors.map((c) => (
                            <button
                                key={c}
                                type="button"
                                aria-pressed={c === color}
                                onClick={() => {
                                    setColor(c);
                                    setSku(null);
                                    setAdded(false);
                                }}
                                title={colorLabel(c)}
                                aria-label={hexOf(c) ? colorLabel(c) : undefined}
                                className={
                                    hexOf(c)
                                        ? `size-8 rounded-full border p-0.5 ${c === color ? "border-foreground" : "border-border"}`
                                        : c === color
                                            ? "border border-foreground px-4 py-2 text-sm"
                                            : "border border-border px-4 py-2 text-sm text-muted"
                                }
                            >
                                {hexOf(c) ? (
                                    <span className="block size-full rounded-full border border-border/60" style={{ backgroundColor: hexOf(c) }} />
                                ) : (
                                    colorLabel(c)
                                )}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            <div>
                <p className="text-sm">{t("size")}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                    {options.map((v) => (
                        <button
                            key={v.sku}
                            type="button"
                            disabled={!v.inStock}
                            aria-pressed={v.sku === sku}
                            onClick={() => {
                                setSku(v.sku);
                                setAdded(false);
                            }}
                            className={
                                v.sku === sku
                                    ? "border border-foreground bg-foreground px-4 py-2 text-sm text-background"
                                    : v.inStock
                                        ? "border border-border px-4 py-2 text-sm hover:border-foreground"
                                        : "border border-border px-4 py-2 text-sm text-muted line-through"
                            }
                        >
                            {v.size}
                        </button>
                    ))}
                </div>
            </div>

            <div>
                <button
                    type="button"
                    onClick={addToCart}
                    disabled={!selected}
                    className="w-full bg-foreground px-8 py-3 text-sm text-background transition-colors hover:bg-foreground/85 disabled:opacity-40 md:w-auto"
                >
                    {selected ? t("addToCart") : t("selectSize")}
                </button>
                <p role="status" className="mt-3 min-h-5 text-sm text-muted">
                    {added && (
                        <>
                            {t("added")}{" "}
                            <Link href="/cart" className="border-b border-foreground text-foreground">
                                {t("viewCart")}
                            </Link>
                        </>
                    )}
                </p>
            </div>
        </div>
    );
}
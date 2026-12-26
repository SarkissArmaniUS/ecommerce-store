import { getLocale, getTranslations } from "next-intl/server";
import { formatPrice } from "./product-card";

type Props = {
    priceCents: number;
    compareAtCents?: number;
    percentOff?: number;
    currency: string;
    className?: string;
};

/** Current price; during a sale also the old price struck through and the percentage. */
export async function PriceTag({ priceCents, compareAtCents, percentOff, currency, className }: Props) {
    const locale = await getLocale();
    if (!compareAtCents) {
        return <span className={className}>{formatPrice(priceCents, currency, locale)}</span>;
    }
    const t = await getTranslations("Product");
    return (
        <span className={`inline-flex flex-wrap items-baseline justify-end gap-x-2 ${className ?? ""}`}>
            <s className="text-muted/70">
                <span className="sr-only">{t("regularPrice")} </span>
                {formatPrice(compareAtCents, currency, locale)}
            </s>
            <span>
                <span className="sr-only">{t("salePrice")} </span>
                {formatPrice(priceCents, currency, locale)}
            </span>
            {percentOff ? <span className="text-xs uppercase tracking-wide">−{percentOff}%</span> : null}
        </span>
    );
}

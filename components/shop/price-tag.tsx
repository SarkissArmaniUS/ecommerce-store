import { formatPrice } from "./product-card";

type Props = {
    priceCents: number;
    compareAtCents?: number;
    percentOff?: number;
    currency: string;
    className?: string;
};

/** Current price; during a sale also the old price struck through and the percentage. */
export function PriceTag({ priceCents, compareAtCents, percentOff, currency, className }: Props) {
    if (!compareAtCents) {
        return <span className={className}>{formatPrice(priceCents, currency)}</span>;
    }
    return (
        <span className={`inline-flex flex-wrap items-baseline justify-end gap-x-2 ${className ?? ""}`}>
            <s className="text-muted/70">
                <span className="sr-only">Regular price </span>
                {formatPrice(compareAtCents, currency)}
            </s>
            <span>
                <span className="sr-only">Sale price </span>
                {formatPrice(priceCents, currency)}
            </span>
            {percentOff ? <span className="text-xs uppercase tracking-wide">−{percentOff}%</span> : null}
        </span>
    );
}

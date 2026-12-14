// Pure price rules. The server is the only place that decides what a customer pays.

export const MIN_SALE_PERCENT = 1;
export const MAX_SALE_PERCENT = 90;

export type SaleWindow = {
    percent: number;
    startsAt?: Date | null;
    endsAt?: Date | null;
};

export type PriceInfo = {
    /** What the customer pays now, in cents. */
    priceCents: number;
    /** The regular price, set only while a sale is running. */
    compareAtCents?: number;
    percentOff?: number;
};

export function isSaleActive(sale: SaleWindow | null | undefined, now: Date): sale is SaleWindow {
    if (!sale) return false;
    if (!Number.isInteger(sale.percent) || sale.percent < MIN_SALE_PERCENT || sale.percent > MAX_SALE_PERCENT) {
        return false;
    }
    if (sale.startsAt && now < sale.startsAt) return false;
    if (sale.endsAt && now >= sale.endsAt) return false; // endsAt is exclusive
    return true;
}

/** Integer math only; a discounted price never drops below 1 cent. */
export function priceInfo(baseCents: number, sale: SaleWindow | null | undefined, now: Date): PriceInfo {
    if (!isSaleActive(sale, now)) return { priceCents: baseCents };
    const discounted = Math.max(1, Math.round((baseCents * (100 - sale.percent)) / 100));
    if (discounted >= baseCents) return { priceCents: baseCents };
    return { priceCents: discounted, compareAtCents: baseCents, percentOff: sale.percent };
}

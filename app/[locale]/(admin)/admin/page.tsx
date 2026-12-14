import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { formatPrice } from "@/components/shop/product-card";
import { requireAdmin } from "@/server/lib/require-admin";
import { getOrderStats } from "@/server/modules/orders/order.service";
import { countProductsAdmin } from "@/server/modules/products/product.admin";

export const metadata: Metadata = { title: "Overview" };

export default async function AdminOverviewPage() {
    await requireAdmin();
    const [stats, productCount] = await Promise.all([getOrderStats(), countProductsAdmin()]);

    const revenue = Object.entries(stats.revenueByCurrency);

    const cards = [
        { label: "To ship (paid)", value: String(stats.counts.paid), href: "/admin/orders?status=paid" },
        { label: "Awaiting payment", value: String(stats.counts.pending), href: "/admin/orders?status=pending" },
        { label: "Shipped", value: String(stats.counts.shipped), href: "/admin/orders?status=shipped" },
        { label: "Cancelled", value: String(stats.counts.cancelled), href: "/admin/orders?status=cancelled" },
        { label: "Refunded", value: String(stats.counts.refunded), href: "/admin/orders?status=refunded" },
        { label: "Products", value: String(productCount), href: "/admin/products" },
    ];

    return (
        <div>
            <h1 className="font-display text-4xl">Overview</h1>

            <section className="mt-10">
                <h2 className="text-sm text-muted">Revenue (paid and shipped orders)</h2>
                {revenue.length === 0 ? (
                    <p className="mt-2 text-3xl">{formatPrice(0, "usd")}</p>
                ) : (
                    revenue.map(([currency, cents]) => (
                        <p key={currency} className="mt-2 text-3xl">
                            {formatPrice(cents, currency)}
                        </p>
                    ))
                )}
            </section>

            <ul className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3">
                {cards.map((card) => (
                    <li key={card.label}>
                        <Link href={card.href} className="block border border-border bg-surface p-5 hover:border-foreground">
                            <p className="text-sm text-muted">{card.label}</p>
                            <p className="mt-2 text-2xl">{card.value}</p>
                        </Link>
                    </li>
                ))}
            </ul>
        </div>
    );
}

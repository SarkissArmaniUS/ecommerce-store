import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { headers } from "next/headers";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { formatPrice } from "@/components/shop/product-card";
import { redirect } from "@/i18n/navigation";
import { auth } from "@/server/lib/auth";
import { listOrdersForUser } from "@/server/modules/orders/order.service";
import type { OrderStatus } from "@/server/modules/orders/status";
import { parseLocale } from "@/i18n/locale";

export const metadata: Metadata = {
    title: "Account",
    robots: { index: false },
};

const STATUS_LABEL: Partial<Record<OrderStatus, string>> = {
    paid: "Paid",
    shipped: "Shipped",
    refunded: "Refunded",
};

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

export default async function AccountPage(props: PageProps<"/[locale]/account">) {
    const locale = parseLocale((await props.params).locale);
    setRequestLocale(locale);

    // Authorization is checked on the server, not only in the UI.
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) redirect({ href: { pathname: "/login", query: { next: "/account" } }, locale });

    const orders = await listOrdersForUser(session.user.id);

    return (
        <div className="mx-auto max-w-6xl px-6 py-12">
            <div className="flex flex-wrap items-start justify-between gap-6">
                <div>
                    <h1 className="font-display text-4xl">Account</h1>
                    <p className="mt-3 text-sm text-muted">
                        {session.user.name} · {session.user.email}
                    </p>
                </div>
                <SignOutButton />
            </div>

            <h2 className="mt-14 text-lg">Orders</h2>

            {orders.length === 0 ? (
                <div className="mt-6">
                    <p className="text-muted">You have no completed orders yet.</p>
                    <Link href="/products" className="mt-6 inline-block border-b border-foreground pb-1 text-sm">
                        Browse the collection
                    </Link>
                </div>
            ) : (
                <ul className="mt-6 divide-y divide-border border-y border-border">
                    {orders.map((order) => (
                        <li key={order.id} className="py-6">
                            <div className="flex flex-wrap items-baseline justify-between gap-4">
                                <p className="text-sm">
                                    Order {order.id.slice(-8).toUpperCase()}
                                    <span className="ml-3 text-muted">{dateFormat.format(new Date(order.createdAt))}</span>
                                </p>
                                <p className="text-sm text-muted">{STATUS_LABEL[order.status] ?? order.status}</p>
                            </div>

                            <ul className="mt-4 flex flex-col gap-2 text-sm">
                                {order.items.map((item) => (
                                    <li key={item.sku} className="flex justify-between gap-4">
                                        <span>
                                            {item.qty} × {item.name}
                                            <span className="text-muted">
                                                {" "}
                                                ({item.color}, {item.size})
                                            </span>
                                        </span>
                                        <span>{formatPrice(item.unitPriceCents * item.qty, order.currency)}</span>
                                    </li>
                                ))}
                            </ul>

                            <p className="mt-4 flex justify-between text-sm">
                                <span>Total</span>
                                <span>{formatPrice(order.totalCents, order.currency)}</span>
                            </p>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

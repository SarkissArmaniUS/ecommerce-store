import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { z } from "zod";
import { formatPrice } from "@/components/shop/product-card";
import { SubmitButton } from "@/components/ui/submit-button";
import { requireAdmin } from "@/server/lib/require-admin";
import { listOrdersAdmin } from "@/server/modules/orders/order.service";
import { ORDER_STATUSES } from "@/server/modules/orders/status";
import { cancelOrderAction, shipOrderAction } from "./actions";

export const metadata: Metadata = { title: "Orders" };

const statusSchema = z.enum(ORDER_STATUSES);
const dateFormat = new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
});

const buttonClass =
    "border border-foreground px-4 py-1.5 text-xs transition-colors hover:bg-foreground hover:text-background disabled:opacity-60";

export default async function AdminOrdersPage(props: PageProps<"/[locale]/admin/orders">) {
    await requireAdmin();

    const { status: raw } = await props.searchParams;
    const parsed = statusSchema.safeParse(raw);
    const status = parsed.success ? parsed.data : undefined;

    const orders = await listOrdersAdmin({ status });

    return (
        <div>
            <h1 className="font-display text-4xl">Orders</h1>

            <nav aria-label="Filter by status" className="mt-8 flex flex-wrap gap-6 text-sm">
                <Link
                    href="/admin/orders"
                    className={!status ? "border-b border-foreground pb-1" : "pb-1 text-muted hover:text-foreground"}
                >
                    All
                </Link>
                {ORDER_STATUSES.map((s) => (
                    <Link
                        key={s}
                        href={`/admin/orders?status=${s}`}
                        className={
                            s === status ? "border-b border-foreground pb-1" : "pb-1 text-muted hover:text-foreground"
                        }
                    >
                        {s}
                    </Link>
                ))}
            </nav>

            {orders.length === 0 ? (
                <p className="mt-12 text-muted">No orders.</p>
            ) : (
                <div className="mt-8 overflow-x-auto">
                    <table className="w-full min-w-[48rem] border-collapse text-left text-sm">
                        <thead>
                            <tr className="border-b border-border text-muted">
                                <th className="py-3 pr-4 font-normal">Order</th>
                                <th className="py-3 pr-4 font-normal">Date (UTC)</th>
                                <th className="py-3 pr-4 font-normal">Customer</th>
                                <th className="py-3 pr-4 font-normal">Items</th>
                                <th className="py-3 pr-4 font-normal">Total</th>
                                <th className="py-3 pr-4 font-normal">Status</th>
                                <th className="py-3 font-normal">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {orders.map((order) => (
                                <tr key={order.id} className="border-b border-border align-top">
                                    <td className="py-4 pr-4">{order.id.slice(-8).toUpperCase()}</td>
                                    <td className="py-4 pr-4 whitespace-nowrap">
                                        {dateFormat.format(new Date(order.createdAt))}
                                    </td>
                                    <td className="py-4 pr-4">{order.email ?? "Guest"}</td>
                                    <td className="py-4 pr-4">
                                        <ul className="flex flex-col gap-1">
                                            {order.items.map((item) => (
                                                <li key={item.sku}>
                                                    {item.qty} × {item.name}{" "}
                                                    <span className="text-muted">
                                                        ({item.color}, {item.size})
                                                    </span>
                                                </li>
                                            ))}
                                        </ul>
                                    </td>
                                    <td className="py-4 pr-4 whitespace-nowrap">
                                        {formatPrice(order.totalCents, order.currency)}
                                    </td>
                                    <td className="py-4 pr-4">{order.status}</td>
                                    <td className="py-4">
                                        {order.status === "paid" && (
                                            <form action={shipOrderAction}>
                                                <input type="hidden" name="orderId" value={order.id} />
                                                <SubmitButton className={buttonClass} pendingLabel="Shipping…">
                                                    Mark shipped
                                                </SubmitButton>
                                            </form>
                                        )}
                                        {order.status === "pending" && (
                                            <form action={cancelOrderAction}>
                                                <input type="hidden" name="orderId" value={order.id} />
                                                <SubmitButton className={buttonClass} pendingLabel="Cancelling…">
                                                    Cancel
                                                </SubmitButton>
                                            </form>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            {orders.length === 200 && <p className="mt-6 text-sm text-muted">Showing the 200 newest orders.</p>}
        </div>
    );
}

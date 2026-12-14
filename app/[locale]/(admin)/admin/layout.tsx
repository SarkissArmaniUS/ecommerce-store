import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { requireAdmin } from "@/server/lib/require-admin";

export const metadata: Metadata = {
    title: { default: "Admin", template: "%s | Admin" },
    robots: { index: false, follow: false },
};

const NAV = [
    { href: "/admin", label: "Overview" },
    { href: "/admin/orders", label: "Orders" },
    { href: "/admin/products", label: "Products" },
    { href: "/admin/banners", label: "Banners" },
];

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    await requireAdmin();

    return (
        <div className="min-h-screen">
            <header className="border-b border-border bg-surface">
                <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-6 py-4">
                    <nav aria-label="Admin" className="flex items-center gap-6 text-sm">
                        <span className="font-medium">Admin</span>
                        {NAV.map((item) => (
                            <Link key={item.href} href={item.href} className="text-muted hover:text-foreground">
                                {item.label}
                            </Link>
                        ))}
                    </nav>
                    <Link href="/" className="text-sm text-muted hover:text-foreground">
                        Back to store
                    </Link>
                </div>
            </header>
            <main className="mx-auto max-w-6xl px-6 py-10">{children}</main>
        </div>
    );
}

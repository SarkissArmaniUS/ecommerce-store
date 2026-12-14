import { setRequestLocale } from "next-intl/server";
import { Footer } from "@/components/shop/footer";
import { Header } from "@/components/shop/header";
import { parseLocale } from "@/i18n/locale";

export default async function ShopLayout({ children, params }: LayoutProps<"/[locale]">) {
    const locale = parseLocale((await params).locale);
    setRequestLocale(locale);

    return (
        <div className="flex min-h-screen flex-col">
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
        </div>
    );
}

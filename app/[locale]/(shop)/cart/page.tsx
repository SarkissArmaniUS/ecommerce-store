import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CartView } from "@/components/cart/cart-view";
import { parseLocale } from "@/i18n/locale";

export async function generateMetadata(props: PageProps<"/[locale]/cart">): Promise<Metadata> {
    const locale = parseLocale((await props.params).locale);
    const t = await getTranslations({ locale, namespace: "Cart" });
    return { title: t("title"), robots: { index: false } };
}

export default async function CartPage(props: PageProps<"/[locale]/cart">) {
    const locale = parseLocale((await props.params).locale);
    setRequestLocale(locale);
    const t = await getTranslations("Cart");

    return (
        <div className="mx-auto max-w-6xl px-6 py-12">
            <h1 className="font-display text-4xl">{t("title")}</h1>
            <CartView />
        </div>
    );
}

import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ClearCart } from "@/components/cart/clear-cart";
import { parseLocale } from "@/i18n/locale";

export async function generateMetadata(props: PageProps<"/[locale]/checkout/success">): Promise<Metadata> {
    const locale = parseLocale((await props.params).locale);
    const t = await getTranslations({ locale, namespace: "Success" });
    return { title: t("title"), robots: { index: false } };
}

// This page never claims that payment succeeded: only the signed Stripe webhook does that.
export default async function CheckoutSuccessPage(props: PageProps<"/[locale]/checkout/success">) {
    const locale = parseLocale((await props.params).locale);
    setRequestLocale(locale);
    const t = await getTranslations("Success");

    return (
        <div className="mx-auto flex max-w-xl flex-col items-start gap-6 px-6 py-24">
            <ClearCart />
            <h1 className="font-display text-4xl">{t("title")}</h1>
            <p className="text-muted">{t("text")}</p>
            <Link href="/products" className="border-b border-foreground pb-1 text-sm">
                {t("continue")}
            </Link>
        </div>
    );
}

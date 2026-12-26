import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function ProductNotFound() {
    const t = await getTranslations("Product");
    return (
        <div className="mx-auto flex max-w-xl flex-col items-start gap-6 px-6 py-24">
            <h1 className="font-display text-4xl">{t("notFoundTitle")}</h1>
            <p className="text-muted">{t("notFoundText")}</p>
            <Link href="/products" className="border-b border-foreground pb-1 text-sm">
                {t("backToAll")}
            </Link>
        </div>
    );
}

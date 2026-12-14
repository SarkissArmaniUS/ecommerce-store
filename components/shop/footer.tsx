import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export async function Footer() {
    const t = await getTranslations();

    return (
        <footer className="bg-inverse text-inverse-foreground">
            <div className="mx-auto flex max-w-6xl flex-col gap-10 px-6 py-14 md:flex-row md:justify-between">
                <div className="max-w-xs">
                    <p className="text-lg font-medium uppercase tracking-[0.25em]">
                        Atelier
                    </p>
                    <p className="mt-4 text-sm text-inverse-foreground/60">
                        {t("Footer.tagline")}
                    </p>
                </div>
                <nav aria-label={t("Footer.nav")} className="flex flex-col gap-3 text-sm">
                    <Link href="/products?category=clothing" className="hover:underline">
                        {t("Header.clothing")}
                    </Link>
                    <Link href="/products?category=jewelry" className="hover:underline">
                        {t("Header.jewelry")}
                    </Link>
                    <Link href="/products" className="hover:underline">
                        {t("Header.allProducts")}
                    </Link>
                </nav>
            </div>
            <div className="border-t border-inverse-foreground/15">
                <p className="mx-auto max-w-6xl px-6 py-5 text-xs text-inverse-foreground/50">
                    © {new Date().getFullYear()} Atelier
                </p>
            </div>
        </footer>
    );
}
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function NotFound() {
    const t = await getTranslations("NotFound");

    return (
        <main className="mx-auto flex min-h-screen max-w-xl flex-col items-start justify-center gap-6 px-6">
            <p className="text-sm text-muted">404</p>
            <h1 className="font-display text-4xl md:text-5xl">{t("title")}</h1>
            <p className="text-muted">{t("text")}</p>
            <Link
                href="/"
                className="inline-flex bg-foreground px-8 py-3 text-sm text-background transition-colors hover:bg-foreground/85"
            >
                {t("back")}
            </Link>
        </main>
    );
}

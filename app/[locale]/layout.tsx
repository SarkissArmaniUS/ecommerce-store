import type { Metadata } from "next";
import { Jost } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import "../globals.css";
import { parseLocale } from "@/i18n/locale";

const jost = Jost({
    subsets: ["latin", "cyrillic"],
    variable: "--font-jost",
    display: "swap",
});

export function generateStaticParams() {
    return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(props: LayoutProps<"/[locale]">): Promise<Metadata> {
    const locale = parseLocale((await props.params).locale);
    if (!hasLocale(routing.locales, locale)) return {};
    const t = await getTranslations({ locale, namespace: "Meta" });

    return {
        metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
        title: {
            default: "Atelier",
            template: "%s | Atelier",
        },
        description: t("description"),
        openGraph: {
            type: "website",
            siteName: "Atelier",
            title: "Atelier",
            description: t("description"),
        },
    };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[locale]">) {
    const { locale } = await params;
    if (!hasLocale(routing.locales, locale)) notFound();
    setRequestLocale(locale);

    return (
        <html lang={locale} className={jost.variable} suppressHydrationWarning>
            <body className="min-h-screen font-sans">
                <NextIntlClientProvider>{children}</NextIntlClientProvider>
            </body>
        </html>
    );
}

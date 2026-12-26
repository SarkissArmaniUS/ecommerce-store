import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { BannerDTO } from "@/server/modules/banners/banner.service";
import { ProductImage } from "./product-image";

const buttonClass =
    "inline-flex w-fit bg-foreground px-8 py-3 text-sm text-background transition-colors hover:bg-foreground/85";

/** The large banner: text on one side, picture on the other. */
export function HeroBanner({ banner }: { banner: BannerDTO }) {
    return (
        <section className="grid bg-surface md:min-h-[34rem] md:grid-cols-2">
            <div className="flex flex-col justify-center gap-6 px-6 py-12 md:px-12 lg:px-20">
                {banner.label && <p className="text-xs uppercase tracking-[0.25em] text-muted">{banner.label}</p>}
                <h1 className="font-display max-w-xl text-4xl leading-[1.1] md:text-6xl">{banner.title}</h1>
                {banner.subtitle && <p className="max-w-md text-muted">{banner.subtitle}</p>}
                <Link href={banner.href} className={buttonClass}>
                    {banner.ctaLabel}
                </Link>
            </div>
            {/* The mask fades the picture into the page background: on its left edge (desktop) or bottom edge (phone). */}
            <div className="relative order-first aspect-[4/5] [mask-image:linear-gradient(to_bottom,black_75%,transparent)] md:order-none md:aspect-auto md:[mask-image:linear-gradient(to_right,transparent,black_35%)]">
                <Image
                    src={banner.image}
                    alt=""
                    fill
                    priority
                    sizes="(min-width: 768px) 50vw, 100vw"
                    className="object-cover object-[90%_center]"
                />
            </div>
        </section>
    );
}

/** Row of four on desktop, two by two on a phone. */
export async function BannerPanels({ banners }: { banners: BannerDTO[] }) {
    if (banners.length === 0) return null;
    const t = await getTranslations("Home");
    return (
        <section aria-label={t("featured")} className="mx-auto max-w-6xl px-6 py-16">
            <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:grid-cols-4">
                {banners.map((banner) => (
                    <li key={banner.id}>
                        <Link href={banner.href} className="group block">
                            <ProductImage
                                src={banner.image}
                                alt=""
                                sizes="(min-width: 1024px) 25vw, 50vw"
                            />
                            <div className="mt-4">
                                {banner.label && (
                                    <p className="text-xs uppercase tracking-[0.2em] text-muted">{banner.label}</p>
                                )}
                                <h2 className="mt-1 text-sm group-hover:underline">{banner.title}</h2>
                                {banner.subtitle && <p className="mt-1 text-sm text-muted">{banner.subtitle}</p>}
                            </div>
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}

/** Shown when no banner is live. */
export async function DefaultHero() {
    const t = await getTranslations("Home");

    return (
        <section className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-24 md:py-36">
            <h1 className="font-display max-w-3xl text-4xl leading-[1.1] md:text-6xl">
                {t("defaultTitle")}
            </h1>
            <p className="max-w-md text-muted">{t("defaultText")}</p>
            <Link href="/products" className={buttonClass}>
                {t("browse")}
            </Link>
        </section>
    );
}

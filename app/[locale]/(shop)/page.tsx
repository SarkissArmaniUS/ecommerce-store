import { setRequestLocale } from "next-intl/server";
import { BannerPanels, DefaultHero, HeroBanner } from "@/components/shop/home-banners";
import { getHomeBanners } from "@/server/modules/banners/banner.service";
import { parseLocale } from "@/i18n/locale";

// Rotation changes hourly; a short revalidate is enough.
export const revalidate = 60;

export default async function HomePage(props: PageProps<"/[locale]">) {
    const locale = parseLocale((await props.params).locale);
    setRequestLocale(locale);

    const { hero, panels } = await getHomeBanners(locale).catch((err) => {
        // The home page must still render if the database is unreachable (for example during a build).
        console.error("home banners failed", err);
        return { hero: null, panels: [] };
    });

    return (
        <>
            {hero ? <HeroBanner banner={hero} /> : <DefaultHero />}
            <BannerPanels banners={panels} />
        </>
    );
}

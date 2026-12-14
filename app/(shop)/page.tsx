import { BannerPanels, DefaultHero, HeroBanner } from "@/components/shop/home-banners";
import { getHomeBanners } from "@/server/modules/banners/banner.service";

// Rotation changes hourly and the admin panel refreshes this page on every save,
// so a short revalidate is enough.
export const revalidate = 60;

export default async function HomePage() {
    const { hero, panels } = await getHomeBanners().catch((err) => {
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

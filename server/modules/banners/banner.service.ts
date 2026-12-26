import type { Types } from "mongoose";
import { connectDB } from "@/server/lib/db";
import { isTranslatedLocale, localized } from "@/server/lib/translations";
import { routing, type Locale } from "@/i18n/routing";
import { BannerModel, type BannerDoc } from "./banner.model";
import { bannerStatus, pickHomeLayout } from "./banner.layout";

type BannerLean = BannerDoc & { _id: Types.ObjectId };

export type BannerDTO = {
    id: string;
    title: string;
    subtitle: string;
    label: string;
    image: string;
    ctaLabel: string;
    href: string;
};

function toDTO(doc: BannerLean, locale: Locale): BannerDTO {
    const text = isTranslatedLocale(locale) ? doc.translations?.[locale] : undefined;
    return {
        id: doc._id.toString(),
        title: localized(doc.title, text?.title),
        subtitle: localized(doc.subtitle ?? "", text?.subtitle),
        label: localized(doc.label ?? "", text?.label),
        image: doc.image,
        ctaLabel: localized(doc.ctaLabel, text?.ctaLabel),
        href: doc.href,
    };
}

/** The hero and the panels to show right now. Returns an empty layout if nothing is live. */
export async function getHomeBanners(
    locale: Locale = routing.defaultLocale,
    now = new Date(),
): Promise<{ hero: BannerDTO | null; panels: BannerDTO[] }> {
    await connectDB();
    const docs = await BannerModel.find({ isActive: true })
        .sort({ priority: -1, createdAt: -1 })
        .lean<BannerLean[]>();

    const live = docs.filter((doc) => bannerStatus(doc, now) === "live").map((doc) => toDTO(doc, locale));
    return pickHomeLayout(live, now);
}

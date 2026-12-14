import type { Types } from "mongoose";
import { connectDB } from "@/server/lib/db";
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

function toDTO(doc: BannerLean): BannerDTO {
    return {
        id: doc._id.toString(),
        title: doc.title,
        subtitle: doc.subtitle ?? "",
        label: doc.label ?? "",
        image: doc.image,
        ctaLabel: doc.ctaLabel,
        href: doc.href,
    };
}

/** The hero and the panels to show right now. Returns an empty layout if nothing is live. */
export async function getHomeBanners(now = new Date()): Promise<{ hero: BannerDTO | null; panels: BannerDTO[] }> {
    await connectDB();
    const docs = await BannerModel.find({ isActive: true })
        .sort({ priority: -1, createdAt: -1 })
        .lean<BannerLean[]>();

    const live = docs.filter((doc) => bannerStatus(doc, now) === "live").map(toDTO);
    return pickHomeLayout(live, now);
}

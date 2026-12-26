import type { Types } from "mongoose";
import { connectDB } from "@/server/lib/db";
import { dayString } from "@/server/lib/day";
import { isObjectIdString } from "@/server/lib/object-id";
import { BannerModel, type BannerDoc } from "./banner.model";
import { bannerStatus, type BannerStatus } from "./banner.layout";
import type { BannerInput, BannerTranslations } from "./banner.schema";
import { TRANSLATED_LOCALES } from "@/server/lib/translations";

type BannerLean = BannerDoc & { _id: Types.ObjectId };

export type AdminBanner = {
    id: string;
    title: string;
    subtitle: string;
    label: string;
    image: string;
    ctaLabel: string;
    href: string;
    translations: BannerTranslations;
    priority: number;
    isActive: boolean;
    startsAt: string; // YYYY-MM-DD or ""
    endsAt: string; // last day shown, YYYY-MM-DD or ""
    status: BannerStatus;
};

/** Keeps only the text fields the admin form knows about (drops Mongoose internals). */
function cleanTranslations(stored: BannerDoc["translations"]): BannerTranslations {
    const out: BannerTranslations = {};
    for (const locale of TRANSLATED_LOCALES) {
        const text = stored?.[locale];
        if (!text) continue;
        out[locale] = {
            ...(text.title ? { title: text.title } : {}),
            ...(text.subtitle ? { subtitle: text.subtitle } : {}),
            ...(text.label ? { label: text.label } : {}),
            ...(text.ctaLabel ? { ctaLabel: text.ctaLabel } : {}),
        };
    }
    return out;
}

function toAdmin(doc: BannerLean, now: Date): AdminBanner {
    return {
        id: doc._id.toString(),
        title: doc.title,
        subtitle: doc.subtitle ?? "",
        label: doc.label ?? "",
        image: doc.image,
        ctaLabel: doc.ctaLabel,
        href: doc.href,
        translations: cleanTranslations(doc.translations),
        priority: doc.priority,
        isActive: doc.isActive,
        startsAt: dayString(doc.startsAt),
        endsAt: dayString(doc.endsAt, true),
        status: bannerStatus(doc, now),
    };
}

export async function listBannersAdmin(): Promise<AdminBanner[]> {
    await connectDB();
    const now = new Date();
    const docs = await BannerModel.find().sort({ priority: -1, createdAt: -1 }).lean<BannerLean[]>();
    return docs.map((doc) => toAdmin(doc, now));
}

export async function getBannerForEdit(id: string): Promise<AdminBanner | null> {
    if (!isObjectIdString(id)) return null;
    await connectDB();
    const doc = await BannerModel.findById(id).lean<BannerLean>();
    return doc ? toAdmin(doc, new Date()) : null;
}

export async function createBanner(input: BannerInput): Promise<void> {
    await connectDB();
    await BannerModel.create(input);
}

/** Returns false if the banner does not exist. Dates that were cleared in the form are removed. */
export async function updateBanner(id: string, input: BannerInput): Promise<boolean> {
    if (!isObjectIdString(id)) return false;
    await connectDB();
    const { startsAt, endsAt, ...fields } = input;
    const unset = {
        ...(startsAt ? {} : { startsAt: "" }),
        ...(endsAt ? {} : { endsAt: "" }),
    };
    const result = await BannerModel.updateOne(
        { _id: id },
        {
            $set: { ...fields, ...(startsAt ? { startsAt } : {}), ...(endsAt ? { endsAt } : {}) },
            ...(Object.keys(unset).length > 0 ? { $unset: unset } : {}),
        },
    );
    return result.matchedCount === 1;
}

export async function setBannerActive(id: string, isActive: boolean): Promise<void> {
    if (!isObjectIdString(id)) return;
    await connectDB();
    await BannerModel.updateOne({ _id: id }, { $set: { isActive } });
}

export async function deleteBanner(id: string): Promise<void> {
    if (!isObjectIdString(id)) return;
    await connectDB();
    await BannerModel.deleteOne({ _id: id });
}

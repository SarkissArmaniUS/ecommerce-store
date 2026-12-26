import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

// Text per language; a missing value falls back to the English fields of the banner.
const bannerTextSchema = new Schema(
    {
        title: { type: String, trim: true, maxlength: 80 },
        subtitle: { type: String, trim: true, maxlength: 160 },
        label: { type: String, trim: true, maxlength: 30 },
        ctaLabel: { type: String, trim: true, maxlength: 30 },
    },
    { _id: false },
);

const bannerSchema = new Schema(
    {
        title: { type: String, required: true, trim: true },
        subtitle: { type: String, trim: true, default: "" },
        label: { type: String, trim: true, default: "" }, // small line above the title, e.g. "Exclusive"
        image: { type: String, required: true, trim: true },
        ctaLabel: { type: String, required: true, trim: true, default: "Shop now" },
        translations: {
            type: new Schema(
                { fr: bannerTextSchema, de: bannerTextSchema, it: bannerTextSchema },
                { _id: false },
            ),
            required: false,
        },
        href: { type: String, required: true, trim: true },
        priority: { type: Number, required: true, default: 0, min: 0, max: 100 },
        isActive: { type: Boolean, default: true, index: true },
        startsAt: { type: Date },
        endsAt: { type: Date }, // exclusive
    },
    { timestamps: true },
);

export type BannerDoc = InferSchemaType<typeof bannerSchema>;

export const BannerModel: Model<BannerDoc> =
    models.Banner ?? model<BannerDoc>("Banner", bannerSchema);

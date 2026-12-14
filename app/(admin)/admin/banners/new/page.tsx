import type { Metadata } from "next";
import { requireAdmin } from "@/server/lib/require-admin";
import { createBannerAction } from "../actions";
import { BannerForm } from "../banner-form";

export const metadata: Metadata = { title: "New banner" };

export default async function NewBannerPage() {
    await requireAdmin();

    return (
        <div>
            <h1 className="font-display text-4xl">New banner</h1>
            <div className="mt-10">
                <BannerForm action={createBannerAction} />
            </div>
        </div>
    );
}

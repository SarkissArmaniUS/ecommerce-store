import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/server/lib/require-admin";
import { getBannerForEdit } from "@/server/modules/banners/banner.admin";
import { updateBannerAction } from "../../actions";
import { BannerForm } from "../../banner-form";

export const metadata: Metadata = { title: "Edit banner" };

export default async function EditBannerPage(props: PageProps<"/[locale]/admin/banners/[id]/edit">) {
    await requireAdmin();

    const { id } = await props.params;
    const banner = await getBannerForEdit(id);
    if (!banner) notFound();

    return (
        <div>
            <h1 className="font-display text-4xl">Edit banner</h1>
            <div className="mt-10">
                <BannerForm action={updateBannerAction} banner={banner} />
            </div>
        </div>
    );
}

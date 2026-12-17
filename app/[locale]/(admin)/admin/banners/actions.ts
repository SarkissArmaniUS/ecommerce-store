"use server";

import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { isObjectIdString } from "@/server/lib/object-id";
import { requireAdmin } from "@/server/lib/require-admin";
import {
    createBanner,
    deleteBanner,
    setBannerActive,
    updateBanner,
} from "@/server/modules/banners/banner.admin";
import { parseBannerForm, type BannerFormState } from "@/server/modules/banners/banner.schema";

// Server actions are public endpoints: every action checks the admin role itself.

function refreshHome() {
    revalidatePath("/");
    revalidatePath("/admin/banners");
}

export async function createBannerAction(_prev: BannerFormState, formData: FormData): Promise<BannerFormState> {
    await requireAdmin();

    const parsed = parseBannerForm(formData);
    if (!parsed.ok) {
        return { error: "Please fix the highlighted fields.", fieldErrors: parsed.fieldErrors, values: parsed.values };
    }

    await createBanner(parsed.data);
    refreshHome();
    redirect({ href: { pathname: "/admin/banners", query: { notice: "created" } }, locale: await getLocale() });
}

export async function updateBannerAction(_prev: BannerFormState, formData: FormData): Promise<BannerFormState> {
    await requireAdmin();

    const id = formData.get("id");
    if (!isObjectIdString(id)) return { error: "Banner not found." };

    const parsed = parseBannerForm(formData);
    if (!parsed.ok) {
        return { error: "Please fix the highlighted fields.", fieldErrors: parsed.fieldErrors, values: parsed.values };
    }

    const found = await updateBanner(id, parsed.data);
    if (!found) return { error: "Banner not found.", values: parsed.values };

    refreshHome();
    redirect({ href: { pathname: "/admin/banners", query: { notice: "updated" } }, locale: await getLocale() });
}

export async function setBannerActiveAction(formData: FormData): Promise<void> {
    await requireAdmin();
    const id = formData.get("id");
    if (!isObjectIdString(id)) return;

    await setBannerActive(id, formData.get("active") === "1");
    refreshHome();
}

export async function deleteBannerAction(formData: FormData): Promise<void> {
    await requireAdmin();
    const id = formData.get("id");
    if (!isObjectIdString(id)) return;

    await deleteBanner(id);
    refreshHome();
    redirect({ href: { pathname: "/admin/banners", query: { notice: "deleted" } }, locale: await getLocale() });
}

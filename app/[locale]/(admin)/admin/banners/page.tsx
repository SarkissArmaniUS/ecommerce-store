import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { DeleteButton } from "@/components/ui/delete-button";
import { SubmitButton } from "@/components/ui/submit-button";
import { requireAdmin } from "@/server/lib/require-admin";
import { listBannersAdmin } from "@/server/modules/banners/banner.admin";
import type { BannerStatus } from "@/server/modules/banners/banner.layout";
import { deleteBannerAction, setBannerActiveAction } from "./actions";

export const metadata: Metadata = { title: "Banners" };

const NOTICES: Record<string, string> = {
    created: "Banner created.",
    updated: "Banner updated.",
    deleted: "Banner deleted.",
};

const STATUS_LABEL: Record<BannerStatus, string> = {
    live: "Live",
    scheduled: "Scheduled",
    ended: "Ended",
    off: "Off",
};

export default async function AdminBannersPage(props: PageProps<"/[locale]/admin/banners">) {
    await requireAdmin();

    const { notice: rawNotice } = await props.searchParams;
    const notice = typeof rawNotice === "string" ? NOTICES[rawNotice] : undefined;
    const banners = await listBannersAdmin();
    const heroId = banners.find((b) => b.status === "live")?.id;

    return (
        <div>
            <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="font-display text-4xl">Banners</h1>
                <Link
                    href="/admin/banners/new"
                    className="bg-foreground px-6 py-2 text-sm text-background hover:bg-foreground/85"
                >
                    New banner
                </Link>
            </div>
            <p className="mt-4 max-w-prose text-sm text-muted">
                The live banner with the highest priority is the large one on the home page. The next live banners fill
                four panels; if there are more than four, they take turns every hour.
            </p>

            {notice && (
                <p role="status" className="mt-6 border border-border bg-surface px-4 py-3 text-sm">
                    {notice}
                </p>
            )}

            {banners.length === 0 ? (
                <p className="mt-12 text-muted">No banners yet. The home page shows its default text.</p>
            ) : (
                <div className="mt-8 overflow-x-auto">
                    <table className="w-full min-w-[44rem] border-collapse text-left text-sm">
                        <thead>
                            <tr className="border-b border-border text-muted">
                                <th className="py-3 pr-4 font-normal">Title</th>
                                <th className="py-3 pr-4 font-normal">Priority</th>
                                <th className="py-3 pr-4 font-normal">Status</th>
                                <th className="py-3 pr-4 font-normal">Dates</th>
                                <th className="py-3 font-normal">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {banners.map((b) => (
                                <tr key={b.id} className="border-b border-border">
                                    <td className="py-4 pr-4">
                                        {b.title}
                                        {b.id === heroId && <span className="ml-2 text-xs text-muted">(large banner)</span>}
                                    </td>
                                    <td className="py-4 pr-4">{b.priority}</td>
                                    <td className="py-4 pr-4">{STATUS_LABEL[b.status]}</td>
                                    <td className="py-4 pr-4 text-muted">
                                        {b.startsAt || b.endsAt ? `${b.startsAt || "…"} → ${b.endsAt || "…"}` : "Always"}
                                    </td>
                                    <td className="py-4">
                                        <div className="flex items-center gap-5">
                                            <Link href={`/admin/banners/${b.id}/edit`} className="hover:underline">
                                                Edit
                                            </Link>
                                            <form action={setBannerActiveAction}>
                                                <input type="hidden" name="id" value={b.id} />
                                                <input type="hidden" name="active" value={b.isActive ? "0" : "1"} />
                                                <SubmitButton
                                                    pendingLabel="…"
                                                    className="text-muted hover:text-foreground disabled:opacity-60"
                                                >
                                                    {b.isActive ? "Turn off" : "Turn on"}
                                                </SubmitButton>
                                            </form>
                                            <DeleteButton id={b.id} name={b.title} action={deleteBannerAction} />
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

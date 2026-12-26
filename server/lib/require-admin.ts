import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { auth } from "./auth";

/** Call in the admin layout, every admin page and every server action. Non-admins get a 404. */
export async function requireAdmin() {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
        redirect({ href: { pathname: "/login", query: { next: "/admin" } }, locale: await getLocale() });
    }
    if (session.user.role !== "admin") notFound();
    return session;
}

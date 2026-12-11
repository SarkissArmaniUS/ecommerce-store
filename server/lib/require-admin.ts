import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { auth } from "./auth";

/**
 * Call this in the admin layout, in EVERY admin page and in EVERY server action:
 * layouts do not protect server actions, which are public HTTP endpoints.
 * Signed-out visitors go to the login page; signed-in non-admins get a plain 404.
 */
export async function requireAdmin() {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) redirect(`/login?next=${encodeURIComponent("/admin")}`);
    if (session.user.role !== "admin") notFound();
    return session;
}

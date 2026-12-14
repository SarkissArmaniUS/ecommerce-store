import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { headers } from "next/headers";
import { AuthForm } from "@/components/auth/auth-form";
import { auth, googleEnabled } from "@/server/lib/auth";
import { redirect } from "@/i18n/navigation";
import { safeNext } from "@/server/lib/safe-next";
import { parseLocale } from "@/i18n/locale";

export const metadata: Metadata = {
    title: "Sign in",
    robots: { index: false },
};

export default async function LoginPage(props: PageProps<"/[locale]/login">) {
    const locale = parseLocale((await props.params).locale);
    setRequestLocale(locale);
    const { next } = await props.searchParams;
    const target = safeNext(next);

    const session = await auth.api.getSession({ headers: await headers() });
    if (session) redirect({ href: target, locale });

    return (
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-8 px-6 py-16">
            <h1 className="font-display text-4xl">Sign in</h1>
            <AuthForm mode="login" next={target} googleEnabled={googleEnabled} />
        </div>
    );
}

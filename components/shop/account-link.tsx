"use client";

import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { authClient } from "@/components/auth/auth-client";

export function AccountLink({ className }: { className?: string }) {
    const t = useTranslations("Header");
    const { data: session, isPending } = authClient.useSession();
    // While loading, render the same label as the signed-in state to avoid layout jumps.
    const signedInOrLoading = isPending || Boolean(session);

    return (
        <Link href={signedInOrLoading ? "/account" : "/login"} className={className}>
            {signedInOrLoading ? t("account") : t("signIn")}
        </Link>
    );
}

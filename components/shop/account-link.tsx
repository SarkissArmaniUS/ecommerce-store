"use client";

import Link from "next/link";
import { authClient } from "@/components/auth/auth-client";

export function AccountLink({ className }: { className?: string }) {
    const { data: session, isPending } = authClient.useSession();
    // While loading, render the same label as the signed-in state to avoid layout jumps.
    const signedInOrLoading = isPending || Boolean(session);

    return (
        <Link href={signedInOrLoading ? "/account" : "/login"} className={className}>
            {signedInOrLoading ? "Account" : "Sign in"}
        </Link>
    );
}

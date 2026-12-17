"use client";

import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { authClient } from "./auth-client";

export function SignOutButton() {
    const router = useRouter();
    const [pending, setPending] = useState(false);

    async function signOut() {
        setPending(true);
        await authClient.signOut();
        router.push("/");
        router.refresh();
    }

    return (
        <button
            type="button"
            onClick={signOut}
            disabled={pending}
            className="border border-foreground px-6 py-2 text-sm transition-colors hover:bg-foreground hover:text-background disabled:opacity-60"
        >
            {pending ? "Signing out…" : "Sign out"}
        </button>
    );
}

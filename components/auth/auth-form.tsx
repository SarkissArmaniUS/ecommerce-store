"use client";

import { Link } from "@/i18n/navigation";
import { useLocale } from "next-intl";
import { useState, type FormEvent } from "react";
import { getPathname, useRouter } from "@/i18n/navigation";
import { authClient } from "./auth-client";

type Props = {
    mode: "login" | "register";
    /** Already sanitized on the server with safeNext. */
    next: string;
    googleEnabled: boolean;
};

const inputClass =
    "w-full border border-border bg-surface px-4 py-3 text-sm outline-none focus:border-foreground";

export function AuthForm({ mode, next, googleEnabled }: Props) {
    const router = useRouter();
    const locale = useLocale();
    const [error, setError] = useState<string | null>(null);
    const [pending, setPending] = useState(false);
    const isRegister = mode === "register";
    const nextParam = next === "/" ? "" : `?next=${encodeURIComponent(next)}`;

    async function onSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setError(null);
        setPending(true);

        const form = new FormData(e.currentTarget);
        const email = String(form.get("email") ?? "").trim();
        const password = String(form.get("password") ?? "");
        const name = String(form.get("name") ?? "").trim();

        try {
            const result = isRegister
                ? await authClient.signUp.email({ name, email, password })
                : await authClient.signIn.email({ email, password });

            if (result.error) {
                setError(result.error.message ?? "Something went wrong. Please try again.");
                setPending(false);
                return;
            }
            router.push(next);
            router.refresh();
        } catch {
            setError("Network error. Please try again.");
            setPending(false);
        }
    }

    async function signInWithGoogle() {
        setError(null);
        setPending(true);
        try {
            const result = await authClient.signIn.social({ provider: "google", callbackURL: getPathname({ href: next, locale }) });
            if (result.error) {
                setError(result.error.message ?? "Google sign-in failed. Please try again.");
                setPending(false);
            }
        } catch {
            setError("Network error. Please try again.");
            setPending(false);
        }
    }

    return (
        <div className="w-full max-w-sm">
            <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate={false}>
                {isRegister && (
                    <div className="flex flex-col gap-2">
                        <label htmlFor="name" className="text-sm">
                            Name
                        </label>
                        <input id="name" name="name" type="text" required autoComplete="name" className={inputClass} />
                    </div>
                )}

                <div className="flex flex-col gap-2">
                    <label htmlFor="email" className="text-sm">
                        Email
                    </label>
                    <input id="email" name="email" type="email" required autoComplete="email" className={inputClass} />
                </div>

                <div className="flex flex-col gap-2">
                    <label htmlFor="password" className="text-sm">
                        Password
                    </label>
                    <input
                        id="password"
                        name="password"
                        type="password"
                        required
                        minLength={8}
                        autoComplete={isRegister ? "new-password" : "current-password"}
                        className={inputClass}
                    />
                    {isRegister && <p className="text-xs text-muted">At least 8 characters.</p>}
                </div>

                <button
                    type="submit"
                    disabled={pending}
                    className="bg-foreground px-8 py-3 text-sm text-background transition-colors hover:bg-foreground/85 disabled:opacity-60"
                >
                    {pending ? "Please wait…" : isRegister ? "Create account" : "Sign in"}
                </button>

                {error && (
                    <p role="alert" className="text-sm text-red-700">
                        {error}
                    </p>
                )}
            </form>

            {googleEnabled && (
                <>
                    <div className="my-6 flex items-center gap-4 text-xs text-muted">
                        <span className="h-px flex-1 bg-border" />
                        or
                        <span className="h-px flex-1 bg-border" />
                    </div>
                    <button
                        type="button"
                        onClick={signInWithGoogle}
                        disabled={pending}
                        className="w-full border border-foreground px-8 py-3 text-sm transition-colors hover:bg-foreground hover:text-background disabled:opacity-60"
                    >
                        Continue with Google
                    </button>
                </>
            )}

            <p className="mt-8 text-sm text-muted">
                {isRegister ? "Already have an account? " : "New here? "}
                <Link
                    href={`${isRegister ? "/login" : "/register"}${nextParam}`}
                    className="border-b border-foreground text-foreground"
                >
                    {isRegister ? "Sign in" : "Create an account"}
                </Link>
            </p>
        </div>
    );
}

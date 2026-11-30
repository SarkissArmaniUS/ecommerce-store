"use client";

import { useEffect } from "react";

export default function Error({
                                  error,
                                  reset,
                              }: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        console.error(error);
    }, [error]);

    return (
        <main className="mx-auto flex min-h-screen max-w-xl flex-col items-start justify-center gap-6 px-6">
            <h1 className="font-display text-4xl md:text-5xl">Something went wrong</h1>
            <p className="text-muted">
                An unexpected error occurred. Please try again.
            </p>
            {error.digest && (
                <p className="text-xs text-muted">Reference: {error.digest}</p>
            )}
            <button
                type="button"
                onClick={reset}
                className="inline-flex bg-foreground px-8 py-3 text-sm text-background transition-colors hover:bg-foreground/85"
            >
                Try again
            </button>
        </main>
    );
}
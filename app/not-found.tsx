import Link from "next/link";

export default function NotFound() {
    return (
        <main className="mx-auto flex min-h-screen max-w-xl flex-col items-start justify-center gap-6 px-6">
            <p className="text-sm text-muted">404</p>
            <h1 className="font-display text-4xl md:text-5xl">Page not found</h1>
            <p className="text-muted">
                The page you are looking for does not exist or has been moved.
            </p>
            <Link
                href="/"
                className="inline-flex bg-foreground px-8 py-3 text-sm text-background transition-colors hover:bg-foreground/85"
            >
                Back to the store
            </Link>
        </main>
    );
}
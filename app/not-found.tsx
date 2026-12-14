import "./globals.css";

// Only reached for addresses outside every language (for example /xx/page).
// Localized 404 pages live in app/[locale]/not-found.tsx.
export default function RootNotFound() {
    return (
        <html lang="en">
            <body className="min-h-screen font-sans">
                <main className="mx-auto flex min-h-screen max-w-xl flex-col items-start justify-center gap-6 px-6">
                    <p className="text-sm text-muted">404</p>
                    <h1 className="text-4xl md:text-5xl">Page not found</h1>
                    {/* A plain anchor: this page has no language context for the localized Link. */}
                    {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
                    <a
                        href="/"
                        className="inline-flex bg-foreground px-8 py-3 text-sm text-background transition-colors hover:bg-foreground/85"
                    >
                        Back to the store
                    </a>
                </main>
            </body>
        </html>
    );
}

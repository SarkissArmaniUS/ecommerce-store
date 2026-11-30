import Link from "next/link";

export default function HomePage() {
    return (
        <section className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-24 md:py-36">
            <h1 className="font-display max-w-3xl text-4xl leading-[1.1] md:text-6xl">
                Quiet clothing and jewelry, made to last.
            </h1>
            <p className="max-w-md text-muted">
                Placeholder hero. Real content comes with the catalog.
            </p>
            <Link
                href="/products"
                className="inline-flex w-fit bg-foreground px-8 py-3 text-sm text-background transition-colors hover:bg-foreground/85"
            >
                Browse the collection
            </Link>
        </section>
    );
}
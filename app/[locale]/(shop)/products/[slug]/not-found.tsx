import { Link } from "@/i18n/navigation";

export default function ProductNotFound() {
    return (
        <div className="mx-auto flex max-w-xl flex-col items-start gap-6 px-6 py-24">
            <h1 className="font-display text-4xl">Product not found</h1>
            <p className="text-muted">It may have been removed or is no longer available.</p>
            <Link href="/products" className="border-b border-foreground pb-1 text-sm">
                Back to all products
            </Link>
        </div>
    );
}
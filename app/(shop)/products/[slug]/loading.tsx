export default function Loading() {
    return (
        <div className="mx-auto grid max-w-6xl gap-12 px-6 py-12 md:grid-cols-2">
            <div className="aspect-[4/5] animate-pulse bg-border" />
            <div className="flex flex-col gap-4">
                <div className="h-10 w-3/4 animate-pulse bg-border" />
                <div className="h-6 w-24 animate-pulse bg-border" />
                <div className="h-20 w-full animate-pulse bg-border" />
            </div>
        </div>
    );
}
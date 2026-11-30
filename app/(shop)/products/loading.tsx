export default function Loading() {
    return (
        <div className="mx-auto max-w-6xl px-6 py-12">
            <div className="h-10 w-48 animate-pulse bg-border" />
            <ul className="mt-16 grid grid-cols-2 gap-x-6 gap-y-12 sm:grid-cols-3 lg:grid-cols-4">
                {Array.from({ length: 8 }).map((_, i) => (
                    <li key={i}>
                        <div className="aspect-[4/5] animate-pulse bg-border" />
                        <div className="mt-4 h-4 w-2/3 animate-pulse bg-border" />
                    </li>
                ))}
            </ul>
        </div>
    );
}
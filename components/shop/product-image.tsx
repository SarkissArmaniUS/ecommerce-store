import Image from "next/image";

type Props = {
    src?: string;
    alt: string;
    sizes: string;
    priority?: boolean; // true only for the LCP image
};

export function ProductImage({ src, alt, sizes, priority = false }: Props) {
    return (
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-surface">
            {src ? (
                <Image
                    src={src}
                    alt={alt}
                    fill
                    sizes={sizes}
                    className="object-cover"
                    preload={priority}
                    fetchPriority={priority ? "high" : "auto"}
                    loading={priority ? "eager" : "lazy"}
                />
            ) : (
                <div className="flex h-full items-center justify-center text-sm text-muted">
                    No image
                </div>
            )}
        </div>
    );
}
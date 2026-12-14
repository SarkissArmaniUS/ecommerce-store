import Image from "next/image";

type Props = {
    src?: string;
    alt: string;
    sizes: string;
    priority?: boolean; // true only for the LCP image
    hoverSrc?: string; // shown instead of src while a parent with the "group" class is hovered
};

export function ProductImage({ src, alt, sizes, priority = false, hoverSrc }: Props) {
    return (
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-surface">
            {src ? (
                <>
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
                    {hoverSrc && (
                        <Image
                            src={hoverSrc}
                            alt=""
                            fill
                            sizes={sizes}
                            className="object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
                            loading="lazy"
                        />
                    )}
                </>
            ) : (
                <div className="flex h-full items-center justify-center text-sm text-muted">
                    No image
                </div>
            )}
        </div>
    );
}
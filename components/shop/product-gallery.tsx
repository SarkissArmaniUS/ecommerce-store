"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useRef, useState, type PointerEvent } from "react";
import { ProductImage } from "./product-image";

const ZOOM_SCALE = 2.5;
const DRAG_SLOP_PX = 8;

type Props = {
    images: string[];
    name: string;
};

export function ProductGallery({ images, name }: Props) {
    const t = useTranslations("Product");
    const [active, setActive] = useState(0);
    const [zoomed, setZoomed] = useState(false);
    const [origin, setOrigin] = useState("50% 50%");
    const dialogRef = useRef<HTMLDialogElement>(null);
    const pointerStart = useRef<{ x: number; y: number } | null>(null);

    const count = images.length;
    if (count === 0) {
        return <ProductImage alt={name} sizes="(min-width: 768px) 50vw, 100vw" />;
    }

    function select(index: number) {
        setActive((index + count) % count);
        setZoomed(false);
    }

    function originFrom(event: PointerEvent<HTMLDivElement>) {
        const rect = event.currentTarget.getBoundingClientRect();
        const x = ((event.clientX - rect.left) / rect.width) * 100;
        const y = ((event.clientY - rect.top) / rect.height) * 100;
        setOrigin(`${x.toFixed(1)}% ${y.toFixed(1)}%`);
    }

    function openLightbox() {
        dialogRef.current?.showModal();
    }

    return (
        <div className="flex flex-col gap-3">
            <button
                type="button"
                onClick={openLightbox}
                aria-label={t("openFullscreen")}
                className="block w-full cursor-zoom-in"
            >
                <ProductImage
                    src={images[active]}
                    alt={count > 1 ? t("viewOf", { name, current: active + 1, count }) : name}
                    sizes="(min-width: 768px) 50vw, 100vw"
                    priority={active === 0}
                />
            </button>

            {count > 1 && (
                <ul className="grid grid-cols-5 gap-2">
                    {images.map((src, index) => (
                        <li key={src}>
                            <button
                                type="button"
                                onClick={() => select(index)}
                                aria-label={t("showView", { index: index + 1, count })}
                                aria-current={index === active}
                                className={`relative block aspect-[4/5] w-full overflow-hidden border bg-surface ${
                                    index === active ? "border-foreground" : "border-transparent hover:border-border"
                                }`}
                            >
                                <Image
                                    src={src}
                                    alt=""
                                    fill
                                    sizes="(min-width: 768px) 10vw, 20vw"
                                    className="object-cover"
                                />
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            <dialog
                ref={dialogRef}
                onClose={() => setZoomed(false)}
                onKeyDown={(event) => {
                    if (count < 2) return;
                    if (event.key === "ArrowRight") select(active + 1);
                    if (event.key === "ArrowLeft") select(active - 1);
                }}
                aria-label={t("viewer", { name })}
                className="m-0 h-dvh max-h-none w-screen max-w-none border-0 bg-background p-0 text-foreground backdrop:bg-background"
            >
                <div className="flex h-full flex-col">
                    <div className="flex items-center justify-between px-6 py-4 text-sm">
                        <span className="text-muted">
                            {active + 1} / {count}
                        </span>
                        <button
                            type="button"
                            onClick={() => dialogRef.current?.close()}
                            className="hover:underline"
                        >
                            Close
                        </button>
                    </div>

                    <div
                        className={`relative min-h-0 flex-1 overflow-hidden ${
                            zoomed ? "cursor-zoom-out touch-none" : "cursor-zoom-in"
                        }`}
                        onPointerDown={(event) => {
                            pointerStart.current = { x: event.clientX, y: event.clientY };
                        }}
                        onPointerMove={(event) => {
                            // Zoomed: the image follows the pointer (mouse hover or finger drag).
                            if (zoomed) originFrom(event);
                        }}
                        onClick={(event) => {
                            const start = pointerStart.current;
                            const moved = start
                                ? Math.hypot(event.clientX - start.x, event.clientY - start.y)
                                : 0;
                            if (moved > DRAG_SLOP_PX) return; // it was a drag, not a tap
                            if (!zoomed) {
                                const rect = event.currentTarget.getBoundingClientRect();
                                const x = ((event.clientX - rect.left) / rect.width) * 100;
                                const y = ((event.clientY - rect.top) / rect.height) * 100;
                                setOrigin(`${x.toFixed(1)}% ${y.toFixed(1)}%`);
                            }
                            setZoomed((value) => !value);
                        }}
                    >
                        <div
                            className="absolute inset-0 transition-transform duration-200"
                            style={{
                                transform: zoomed ? `scale(${ZOOM_SCALE})` : "scale(1)",
                                transformOrigin: origin,
                            }}
                        >
                            <Image
                                src={images[active]}
                                alt={t("viewOf", { name, current: active + 1, count })}
                                fill
                                sizes="100vw"
                                className="object-contain"
                                draggable={false}
                            />
                        </div>
                    </div>

                    <div className="flex items-center justify-between px-6 py-4 text-sm">
                        <span className="text-muted">
                            {zoomed ? t("zoomOut") : t("zoomIn")}
                        </span>
                        {count > 1 && (
                            <span className="flex gap-6">
                                <button type="button" onClick={() => select(active - 1)} className="hover:underline">
                                    Previous
                                </button>
                                <button type="button" onClick={() => select(active + 1)} className="hover:underline">
                                    Next
                                </button>
                            </span>
                        )}
                    </div>
                </div>
            </dialog>
        </div>
    );
}

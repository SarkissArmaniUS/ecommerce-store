"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";

const NAV = [
    { href: "/products?category=clothing", label: "Clothing" },
    { href: "/products?category=jewelry", label: "Jewelry" },
    { href: "/products", label: "All products" },
];

export function Header() {
    const [open, setOpen] = useState(false);

    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") setOpen(false);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open]);

    return (
        <MotionConfig reducedMotion="user">
            <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
                <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
                    <Link
                        href="/"
                        className="text-lg font-medium uppercase tracking-[0.25em]"
                        onClick={() => setOpen(false)}
                    >
                        Atelier
                    </Link>

                    <nav aria-label="Main" className="hidden items-center gap-8 md:flex">
                        {NAV.map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                className="text-sm text-muted transition-colors hover:text-foreground"
                            >
                                {item.label}
                            </Link>
                        ))}
                    </nav>

                    <div className="flex items-center gap-6">
                        {/* Placeholders: replaced by cart-link.tsx (step 4) and account-link.tsx (step 8) */}
                        <Link
                            href="/cart"
                            className="text-sm text-muted transition-colors hover:text-foreground"
                        >
                            Cart
                        </Link>
                        <Link
                            href="/login"
                            className="hidden text-sm text-muted transition-colors hover:text-foreground md:inline"
                        >
                            Account
                        </Link>
                        <button
                            type="button"
                            className="text-sm md:hidden"
                            aria-expanded={open}
                            aria-controls="mobile-menu"
                            onClick={() => setOpen((v) => !v)}
                        >
                            {open ? "Close" : "Menu"}
                        </button>
                    </div>
                </div>

                <AnimatePresence>
                    {open && (
                        <motion.div
                            id="mobile-menu"
                            key="mobile-menu"
                            className="border-t border-border bg-background md:hidden"
                            initial={{ opacity: 0, y: -8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.18, ease: "easeOut" }}
                        >
                            <nav aria-label="Mobile" className="flex flex-col px-6 py-4">
                                {[...NAV, { href: "/login", label: "Account" }].map((item) => (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        className="border-b border-border py-4 text-base last:border-b-0"
                                        onClick={() => setOpen(false)}
                                    >
                                        {item.label}
                                    </Link>
                                ))}
                            </nav>
                        </motion.div>
                    )}
                </AnimatePresence>
            </header>
        </MotionConfig>
    );
}
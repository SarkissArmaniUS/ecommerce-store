"use client";

import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { Suspense, useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { CartLink } from "@/components/cart/cart-link";
import { AccountLink } from "@/components/shop/account-link";
import { LanguageSwitcher } from "@/components/shop/language-switcher";

export function Header() {
    const t = useTranslations("Header");
    const [open, setOpen] = useState(false);

    const nav = [
        { href: "/products?category=clothing", label: t("clothing") },
        { href: "/products?category=jewelry", label: t("jewelry") },
        { href: "/products", label: t("allProducts") },
    ];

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
                <div className="mx-auto grid h-16 max-w-6xl grid-cols-[1fr_auto_1fr] items-center px-6">
                    <div className="flex items-center justify-start">
                        <nav aria-label={t("mainNav")} className="hidden items-center gap-8 md:flex">
                            {nav.map((item) => (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className="text-sm text-muted transition-colors hover:text-foreground"
                                >
                                    {item.label}
                                </Link>
                            ))}
                        </nav>
                        <button
                            type="button"
                            className="text-sm md:hidden"
                            aria-expanded={open}
                            aria-controls="mobile-menu"
                            onClick={() => setOpen((v) => !v)}
                        >
                            {open ? t("close") : t("menu")}
                        </button>
                    </div>

                    <Link
                        href="/"
                        className="text-lg font-medium uppercase tracking-[0.25em]"
                        onClick={() => setOpen(false)}
                    >
                        Atelier
                    </Link>

                    <div className="flex items-center justify-end gap-6">
                        <Suspense fallback={null}>
                            <LanguageSwitcher className="hidden md:flex" />
                        </Suspense>
                        <CartLink />
                        <AccountLink className="hidden text-sm text-muted transition-colors hover:text-foreground md:inline" />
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
                            <nav aria-label={t("mobileNav")} className="flex flex-col px-6 py-4">
                                {[...nav, { href: "/account", label: t("account") }].map((item) => (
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
                            <div className="px-6 pb-5">
                                <Suspense fallback={null}>
                                    <LanguageSwitcher />
                                </Suspense>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </header>
        </MotionConfig>
    );
}
"use client";

import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion } from "motion/react";
import { useCart } from "./use-cart";

export function CartLink() {
    const t = useTranslations("Header");
    const { count } = useCart();

    return (
        <Link
            href="/cart"
            aria-label={count > 0 ? t("cartWithCount", { count }) : t("cart")}
            className="inline-flex items-center text-sm text-muted transition-colors hover:text-foreground"
        >
            {t("cart")}
            <AnimatePresence mode="popLayout" initial={false}>
                {count > 0 && (
                    <motion.span
                        key={count}
                        initial={{ y: -6, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.15 }}
                        className="ml-1.5 inline-flex min-w-5 justify-center bg-foreground px-1.5 text-xs text-background"
                    >
                        {count}
                    </motion.span>
                )}
            </AnimatePresence>
        </Link>
    );
}
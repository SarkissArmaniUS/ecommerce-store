"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

type Props = {
    children: ReactNode;
    pendingLabel?: string;
    className?: string;
};

const DEFAULT_CLASS =
    "bg-foreground px-6 py-2 text-sm text-background transition-colors hover:bg-foreground/85 disabled:opacity-60";

export function SubmitButton({ children, pendingLabel = "Please wait…", className = DEFAULT_CLASS }: Props) {
    const { pending } = useFormStatus();
    return (
        <button type="submit" disabled={pending} className={className}>
            {pending ? pendingLabel : children}
        </button>
    );
}

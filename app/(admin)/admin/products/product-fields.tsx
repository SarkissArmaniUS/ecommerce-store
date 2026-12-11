import type { ReactNode } from "react";

export const inputClass =
    "w-full border border-border bg-surface px-4 py-3 text-sm outline-none focus:border-foreground";

type FieldProps = {
    name: string;
    label: string;
    error?: string;
    hint?: string;
    children: ReactNode;
};

export function Field({ name, label, error, hint, children }: FieldProps) {
    return (
        <div className="flex flex-col gap-2">
            <label htmlFor={name} className="text-sm">
                {label}
            </label>
            {children}
            {hint && !error && <p className="text-xs text-muted">{hint}</p>}
            {error && (
                <p role="alert" className="text-xs text-red-700">
                    {error}
                </p>
            )}
        </div>
    );
}

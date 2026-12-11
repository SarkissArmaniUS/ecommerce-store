"use client";

import { SubmitButton } from "@/components/ui/submit-button";

type Props = {
    id: string;
    name: string;
    action: (formData: FormData) => Promise<void>;
};

export function DeleteProductButton({ id, name, action }: Props) {
    return (
        <form
            action={action}
            onSubmit={(event) => {
                if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) event.preventDefault();
            }}
        >
            <input type="hidden" name="id" value={id} />
            <SubmitButton
                pendingLabel="Deleting…"
                className="text-sm text-red-700 hover:underline disabled:opacity-60"
            >
                Delete
            </SubmitButton>
        </form>
    );
}

"use client";

import Link from "next/link";
import { useActionState } from "react";
import { SubmitButton } from "@/components/ui/submit-button";
import { CATEGORIES, type ProductFormState } from "@/server/modules/products/product.schema";
import { Field, inputClass } from "./product-fields";

type Props = {
    action: (prev: ProductFormState, formData: FormData) => Promise<ProductFormState>;
};

const INITIAL: ProductFormState = {};

export function ProductForm({ action }: Props) {
    const [state, formAction] = useActionState(action, INITIAL);
    const v = state.values ?? {};
    const e = state.fieldErrors ?? {};

    return (
        <form action={formAction} className="flex max-w-xl flex-col gap-6">
            <Field name="name" label="Name" error={e.name}>
                <input id="name" name="name" required defaultValue={v.name} className={inputClass} />
            </Field>

            <Field
                name="slug"
                label="Slug"
                error={e.slug}
                hint="Part of the product URL. Leave empty to generate it from the name. Cannot be changed later."
            >
                <input id="slug" name="slug" defaultValue={v.slug} className={inputClass} />
            </Field>

            <Field name="category" label="Category" error={e.category}>
                <select id="category" name="category" required defaultValue={v.category ?? ""} className={inputClass}>
                    <option value="" disabled>
                        Choose…
                    </option>
                    {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                            {c}
                        </option>
                    ))}
                </select>
            </Field>

            <Field name="price" label="Price (USD)" error={e.price} hint="For example 129.00">
                <input
                    id="price"
                    name="price"
                    required
                    inputMode="decimal"
                    defaultValue={v.price}
                    className={inputClass}
                />
            </Field>

            <Field name="description" label="Description" error={e.description}>
                <textarea
                    id="description"
                    name="description"
                    required
                    rows={5}
                    defaultValue={v.description}
                    className={inputClass}
                />
            </Field>

            <Field name="color" label="Color / material" error={e.color}>
                <input id="color" name="color" required defaultValue={v.color} className={inputClass} />
            </Field>

            <Field
                name="sizes"
                label="Sizes"
                error={e.sizes}
                hint='Separated by commas, for example "S, M, L, XL" or "One size". SKUs are generated and cannot be changed later.'
            >
                <input id="sizes" name="sizes" required defaultValue={v.sizes} className={inputClass} />
            </Field>

            <Field name="stock" label="Initial stock per size" error={e.stock}>
                <input
                    id="stock"
                    name="stock"
                    required
                    inputMode="numeric"
                    defaultValue={v.stock ?? "0"}
                    className={inputClass}
                />
            </Field>

            <Field
                name="images"
                label="Image paths"
                error={e.images}
                hint="One path per line, for example /products/my-item.jpg. Put the file in public/products first."
            >
                <textarea id="images" name="images" rows={2} defaultValue={v.images} className={inputClass} />
            </Field>

            <label className="flex items-center gap-3 text-sm">
                <input
                    type="checkbox"
                    name="isActive"
                    defaultChecked={state.values ? v.isActive === "on" : true}
                />
                Visible in the store
            </label>

            {state.error && (
                <p role="alert" className="text-sm text-red-700">
                    {state.error}
                </p>
            )}

            <div className="flex items-center gap-6">
                <SubmitButton pendingLabel="Saving…" className="bg-foreground px-8 py-3 text-sm text-background hover:bg-foreground/85 disabled:opacity-60">
                    Create product
                </SubmitButton>
                <Link href="/admin/products" className="text-sm text-muted hover:text-foreground">
                    Cancel
                </Link>
            </div>
        </form>
    );
}

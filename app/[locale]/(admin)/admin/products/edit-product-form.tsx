"use client";

import { Link } from "@/i18n/navigation";
import { useActionState } from "react";
import { SubmitButton } from "@/components/ui/submit-button";
import type { AdminProductDetail } from "@/server/modules/products/product.admin";
import { COLOR_HEX_PREFIX, STOCK_DELTA_PREFIX, type ProductFormState } from "@/server/modules/products/product.schema";
import { TranslationFields } from "@/components/ui/translation-fields";
import { Field, PRODUCT_TRANSLATION_FIELDS, TypeSelect, inputClass } from "./product-fields";

type Props = {
    product: AdminProductDetail;
    action: (prev: ProductFormState, formData: FormData) => Promise<ProductFormState>;
};

const INITIAL: ProductFormState = {};

export function EditProductForm({ product, action }: Props) {
    const [state, formAction] = useActionState(action, INITIAL);
    const v = state.values ?? {};
    const e = state.fieldErrors ?? {};
    const edited = Boolean(state.values);
    const colors = [...new Map(product.variants.map((x) => [x.color, { color: x.color, hex: x.colorHex }])).values()];

    return (
        <form action={formAction} className="flex max-w-xl flex-col gap-6">
            <input type="hidden" name="id" value={product.id} />

            <p className="text-sm text-muted">
                Slug: <span className="text-foreground">{product.slug}</span> (cannot be changed)
            </p>

            <Field name="name" label="Name" error={e.name}>
                <input id="name" name="name" required defaultValue={v.name ?? product.name} className={inputClass} />
            </Field>

            <Field name="type" label="Type" error={e.type}>
                <TypeSelect defaultValue={v.type ?? product.type ?? ""} />
            </Field>

            <Field
                name="price"
                label="Price (USD)"
                error={e.price}
                hint="Orders already placed keep the price they were bought at."
            >
                <input
                    id="price"
                    name="price"
                    required
                    inputMode="decimal"
                    defaultValue={v.price ?? (product.priceCents / 100).toFixed(2)}
                    className={inputClass}
                />
            </Field>

            <Field name="description" label="Description" error={e.description}>
                <textarea
                    id="description"
                    name="description"
                    required
                    rows={5}
                    defaultValue={v.description ?? product.description}
                    className={inputClass}
                />
            </Field>

            <Field name="composition" label="Composition" error={e.composition} hint='For example "100% virgin wool". Optional.'>
                <input
                    id="composition"
                    name="composition"
                    defaultValue={v.composition ?? product.composition}
                    className={inputClass}
                />
            </Field>

            <Field
                name="fabricNotes"
                label="Fabric notes"
                error={e.fabricNotes}
                hint="What makes the fabric or the piece special. Optional."
            >
                <textarea
                    id="fabricNotes"
                    name="fabricNotes"
                    rows={3}
                    defaultValue={v.fabricNotes ?? product.fabricNotes}
                    className={inputClass}
                />
            </Field>

            <fieldset className="flex flex-col gap-3">
                <legend className="text-sm">Color swatches</legend>
                <p className="text-xs text-muted">Hex value like #8b7d6b. Leave empty to show the color as text.</p>
                {colors.map(({ color, hex }) => (
                    <label key={color} className="flex items-center justify-between gap-4 text-sm">
                        <span>{color}</span>
                        <input
                            name={`${COLOR_HEX_PREFIX}${color}`}
                            aria-label={`Swatch for ${color}`}
                            placeholder="#8b7d6b"
                            defaultValue={v[`${COLOR_HEX_PREFIX}${color}`] ?? hex}
                            className="w-32 border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-foreground"
                        />
                    </label>
                ))}
                {e.colors && (
                    <p role="alert" className="text-xs text-red-700">
                        {e.colors}
                    </p>
                )}
            </fieldset>

            <Field
                name="images"
                label="Image paths"
                error={e.images}
                hint="One path per line, for example /products/my-item.jpg."
            >
                <textarea
                    id="images"
                    name="images"
                    rows={2}
                    defaultValue={v.images ?? product.images.join("\n")}
                    className={inputClass}
                />
            </Field>

            <fieldset className="flex flex-col gap-4">
                <legend className="text-sm">Sale</legend>
                <p className="text-xs text-muted">
                    Leave the percentage empty for no sale. Dates are optional and count in UTC: the sale starts at the
                    beginning of the first day and ends after the last day.
                </p>
                <Field name="salePercent" label="Discount, %" error={e.salePercent} hint="From 1 to 90">
                    <input
                        id="salePercent"
                        name="salePercent"
                        inputMode="numeric"
                        defaultValue={v.salePercent ?? product.salePercent}
                        className={inputClass}
                    />
                </Field>
                <div className="grid grid-cols-2 gap-4">
                    <Field name="saleStarts" label="First day (optional)" error={e.saleStarts}>
                        <input
                            id="saleStarts"
                            name="saleStarts"
                            type="date"
                            defaultValue={v.saleStarts ?? product.saleStarts}
                            className={inputClass}
                        />
                    </Field>
                    <Field name="saleEnds" label="Last day (optional)" error={e.saleEnds}>
                        <input
                            id="saleEnds"
                            name="saleEnds"
                            type="date"
                            defaultValue={v.saleEnds ?? product.saleEnds}
                            className={inputClass}
                        />
                    </Field>
                </div>
            </fieldset>

            <fieldset className="flex flex-col gap-3">
                <legend className="text-sm">Stock</legend>
                <p className="text-xs text-muted">
                    Enter a change such as +5 or -2, not a new total. This stays correct even if a customer buys while
                    you edit.
                </p>
                <ul className="divide-y divide-border border-y border-border">
                    {product.variants.map((variant) => (
                        <li key={variant.sku} className="flex items-center justify-between gap-4 py-3 text-sm">
                            <span>
                                {variant.size} <span className="text-muted">({variant.color}, {variant.sku})</span>
                            </span>
                            <span className="flex items-center gap-3">
                                <span className="text-muted">now {variant.stock}</span>
                                <input
                                    aria-label={`Stock change for ${variant.sku}`}
                                    name={`${STOCK_DELTA_PREFIX}${variant.sku}`}
                                    inputMode="numeric"
                                    placeholder="+0"
                                    defaultValue={v[`${STOCK_DELTA_PREFIX}${variant.sku}`] ?? ""}
                                    className="w-20 border border-border bg-surface px-3 py-2 text-right text-sm outline-none focus:border-foreground"
                                />
                            </span>
                        </li>
                    ))}
                </ul>
                {e.stock && (
                    <p role="alert" className="text-xs text-red-700">
                        {e.stock}
                    </p>
                )}
            </fieldset>

            <label className="flex items-center gap-3 text-sm">
                <input
                    type="checkbox"
                    name="isActive"
                    defaultChecked={edited ? v.isActive === "on" : product.isActive}
                />
                Visible in the store
            </label>

            <TranslationFields
                fields={PRODUCT_TRANSLATION_FIELDS}
                saved={product.translations}
                values={state.values}
                errors={e}
            />

            {state.error && (
                <p role="alert" className="text-sm text-red-700">
                    {state.error}
                </p>
            )}

            <div className="flex items-center gap-6">
                <SubmitButton pendingLabel="Saving…" className="bg-foreground px-8 py-3 text-sm text-background hover:bg-foreground/85 disabled:opacity-60">
                    Save changes
                </SubmitButton>
                <Link href="/admin/products" className="text-sm text-muted hover:text-foreground">
                    Cancel
                </Link>
            </div>
        </form>
    );
}

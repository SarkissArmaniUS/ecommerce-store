"use client";

import { Link } from "@/i18n/navigation";
import { useActionState } from "react";
import { Field, inputClass } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { TranslationFields } from "@/components/ui/translation-fields";
import type { AdminBanner } from "@/server/modules/banners/banner.admin";
import type { BannerFormState } from "@/server/modules/banners/banner.schema";

type Props = {
    action: (prev: BannerFormState, formData: FormData) => Promise<BannerFormState>;
    banner?: AdminBanner;
};

const INITIAL: BannerFormState = {};

const BANNER_TRANSLATION_FIELDS = [
    { key: "title", label: "Title" },
    { key: "label", label: "Small label" },
    { key: "subtitle", label: "Subtitle" },
    { key: "ctaLabel", label: "Button text" },
];

export function BannerForm({ action, banner }: Props) {
    const [state, formAction] = useActionState(action, INITIAL);
    const v = state.values ?? {};
    const e = state.fieldErrors ?? {};
    const edited = Boolean(state.values);

    return (
        <form action={formAction} className="flex max-w-xl flex-col gap-6">
            {banner && <input type="hidden" name="id" value={banner.id} />}

            <Field name="title" label="Title" error={e.title}>
                <input id="title" name="title" required defaultValue={v.title ?? banner?.title} className={inputClass} />
            </Field>

            <Field name="label" label="Small label (optional)" error={e.label} hint='For example "Exclusive" or "Most popular".'>
                <input id="label" name="label" defaultValue={v.label ?? banner?.label} className={inputClass} />
            </Field>

            <Field name="subtitle" label="Subtitle (optional)" error={e.subtitle}>
                <input id="subtitle" name="subtitle" defaultValue={v.subtitle ?? banner?.subtitle} className={inputClass} />
            </Field>

            <Field
                name="image"
                label="Image path"
                error={e.image}
                hint="A file in public/banners or public/products, for example /banners/winter.jpg."
            >
                <input id="image" name="image" required defaultValue={v.image ?? banner?.image} className={inputClass} />
            </Field>

            <div className="grid grid-cols-2 gap-4">
                <Field name="ctaLabel" label="Button text" error={e.ctaLabel}>
                    <input
                        id="ctaLabel"
                        name="ctaLabel"
                        required
                        defaultValue={v.ctaLabel ?? banner?.ctaLabel ?? "Shop now"}
                        className={inputClass}
                    />
                </Field>
                <Field name="href" label="Link" error={e.href} hint="A page on this site.">
                    <input
                        id="href"
                        name="href"
                        required
                        defaultValue={v.href ?? banner?.href ?? "/products"}
                        className={inputClass}
                    />
                </Field>
            </div>

            <Field
                name="priority"
                label="Priority (0 to 100)"
                error={e.priority}
                hint="The highest priority becomes the large banner at the top. The others fill the four panels."
            >
                <input
                    id="priority"
                    name="priority"
                    inputMode="numeric"
                    defaultValue={v.priority ?? String(banner?.priority ?? 0)}
                    className={inputClass}
                />
            </Field>

            <TranslationFields
                fields={BANNER_TRANSLATION_FIELDS}
                saved={banner?.translations}
                values={state.values}
                errors={e}
            />

            <fieldset className="flex flex-col gap-4">
                <legend className="text-sm">Schedule (optional)</legend>
                <p className="text-xs text-muted">
                    Dates are whole days in UTC. The banner appears on the first day and disappears after the last day.
                    Without dates it shows whenever it is switched on.
                </p>
                <div className="grid grid-cols-2 gap-4">
                    <Field name="startsAt" label="First day" error={e.startsAt}>
                        <input
                            id="startsAt"
                            name="startsAt"
                            type="date"
                            defaultValue={v.startsAt ?? banner?.startsAt}
                            className={inputClass}
                        />
                    </Field>
                    <Field name="endsAt" label="Last day" error={e.endsAt}>
                        <input
                            id="endsAt"
                            name="endsAt"
                            type="date"
                            defaultValue={v.endsAt ?? banner?.endsAt}
                            className={inputClass}
                        />
                    </Field>
                </div>
            </fieldset>

            <label className="flex items-center gap-3 text-sm">
                <input
                    type="checkbox"
                    name="isActive"
                    defaultChecked={edited ? v.isActive === "on" : (banner?.isActive ?? true)}
                />
                Switched on
            </label>

            {state.error && (
                <p role="alert" className="text-sm text-red-700">
                    {state.error}
                </p>
            )}

            <div className="flex items-center gap-6">
                <SubmitButton
                    pendingLabel="Saving…"
                    className="bg-foreground px-8 py-3 text-sm text-background hover:bg-foreground/85 disabled:opacity-60"
                >
                    {banner ? "Save changes" : "Create banner"}
                </SubmitButton>
                <Link href="/admin/banners" className="text-sm text-muted hover:text-foreground">
                    Cancel
                </Link>
            </div>
        </form>
    );
}

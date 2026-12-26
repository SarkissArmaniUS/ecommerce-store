import { CATEGORIES, PRODUCT_TYPES } from "@/server/modules/products/product.schema";

export { Field, inputClass } from "@/components/ui/field";
import { inputClass } from "@/components/ui/field";

/** One select for the type; the category follows from the type on the server. */
export function TypeSelect({ defaultValue }: { defaultValue: string }) {
    return (
        <select id="type" name="type" required defaultValue={defaultValue} className={inputClass}>
            <option value="" disabled>
                Choose…
            </option>
            {CATEGORIES.map((category) => (
                <optgroup key={category} label={category}>
                    {Object.entries(PRODUCT_TYPES[category]).map(([value, label]) => (
                        <option key={value} value={value}>
                            {label}
                        </option>
                    ))}
                </optgroup>
            ))}
        </select>
    );
}

export const PRODUCT_TRANSLATION_FIELDS = [
    { key: "name", label: "Name" },
    { key: "description", label: "Description", multiline: true, rows: 4 },
    { key: "composition", label: "Composition" },
    { key: "fabricNotes", label: "Fabric notes", multiline: true, rows: 3 },
];

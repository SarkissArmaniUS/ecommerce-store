const PLAIN = /^\d{1,9}(?:\.\d{1,2})?$/;
const WITH_THOUSANDS = /^\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?$/;

/** "129.50" -> 12950 (integer cents, no floats). Returns null for invalid input. */
export function dollarsToCents(input: string): number | null {
    const value = input.trim();
    if (!PLAIN.test(value) && !WITH_THOUSANDS.test(value)) return null;

    const [whole, fraction = ""] = value.replace(/,/g, "").split(".");
    const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
    return Number.isSafeInteger(cents) ? cents : null;
}

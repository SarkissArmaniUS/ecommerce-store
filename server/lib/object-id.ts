/** Strict 24-hex check. mongoose.isValidObjectId also accepts any 12-character string. */
export function isObjectIdString(value: unknown): value is string {
    return typeof value === "string" && /^[a-f0-9]{24}$/i.test(value);
}

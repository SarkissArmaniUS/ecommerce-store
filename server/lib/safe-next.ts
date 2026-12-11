/**
 * Open-redirect guard for ?next= values.
 * Only a same-site relative path is returned; anything else falls back.
 */
export function safeNext(value: unknown, fallback = "/"): string {
    if (typeof value !== "string") return fallback;
    // Must be a single-slash relative path ("//host" and "/\host" are treated as other hosts by browsers).
    if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
    if (/[\u0000-\u001f\u007f]/.test(value)) return fallback;

    try {
        const url = new URL(value, "http://localhost");
        if (url.origin !== "http://localhost") return fallback;
    } catch {
        return fallback;
    }
    return value;
}

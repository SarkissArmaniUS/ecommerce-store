export const DAY_MS = 24 * 60 * 60 * 1000;

/** "2026-12-31" -> UTC midnight of that day, or null if it is not a real date. */
export function parseDay(value: string): Date | null {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const date = new Date(`${value}T00:00:00.000Z`);
    return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
}

/** Date input value for a stored date. An exclusive end is shown as its last day. */
export function dayString(date: Date | null | undefined, inclusiveEnd = false): string {
    if (!date) return "";
    return new Date(date.getTime() - (inclusiveEnd ? DAY_MS : 0)).toISOString().slice(0, 10);
}

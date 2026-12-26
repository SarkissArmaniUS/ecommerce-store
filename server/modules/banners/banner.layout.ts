// Pure rules for the home page banners: which ones are live, which is the hero,
// and which ones fill the four panels at a given moment.

export type BannerWindow = {
    isActive: boolean;
    startsAt?: Date | null;
    endsAt?: Date | null; // exclusive
};

export type BannerStatus = "live" | "scheduled" | "ended" | "off";

export function bannerStatus(banner: BannerWindow, now: Date): BannerStatus {
    if (!banner.isActive) return "off";
    if (banner.startsAt && now < banner.startsAt) return "scheduled";
    if (banner.endsAt && now >= banner.endsAt) return "ended";
    return "live";
}

export const PANEL_SLOTS = 4;
/** How long one set of panels stays before the next banner takes a slot. */
export const ROTATION_WINDOW_MS = 60 * 60 * 1000;

// Seeded generator: the same seed gives the same order everywhere.
function mulberry32(seed: number): () => number {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function shuffled<T>(items: T[], seed: number): T[] {
    const random = mulberry32(seed);
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

/** `live` is sorted by priority. The first banner is the hero; the rest rotate through the panels. */
export function pickHomeLayout<T extends { id: string }>(
    live: T[],
    now: Date,
    slots = PANEL_SLOTS,
    windowMs = ROTATION_WINDOW_MS,
): { hero: T | null; panels: T[] } {
    const [hero = null, ...rest] = live;
    if (rest.length <= slots) return { hero, panels: rest };

    const step = Math.floor(now.getTime() / windowMs);
    const cycle = Math.floor(step / rest.length);
    const order = shuffled(
        [...rest].sort((a, b) => a.id.localeCompare(b.id)),
        cycle,
    );
    const start = step % rest.length;
    const panels = Array.from({ length: slots }, (_, i) => order[(start + i) % rest.length]);
    return { hero, panels };
}

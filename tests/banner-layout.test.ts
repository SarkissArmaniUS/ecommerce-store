import { describe, expect, it } from "vitest";
import {
    ROTATION_WINDOW_MS,
    bannerStatus,
    pickHomeLayout,
} from "@/server/modules/banners/banner.layout";

const day = (s: string) => new Date(`${s}T00:00:00.000Z`);
const NOW = new Date("2026-12-14T12:00:00.000Z");
const banners = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `b${i}` }));
const at = (step: number) => new Date(step * ROTATION_WINDOW_MS);

describe("bannerStatus", () => {
    it("is off when switched off, whatever the dates", () => {
        expect(bannerStatus({ isActive: false }, NOW)).toBe("off");
    });
    it("is live without dates", () => {
        expect(bannerStatus({ isActive: true }, NOW)).toBe("live");
    });
    it("handles the start and the exclusive end", () => {
        const b = { isActive: true, startsAt: day("2026-12-15"), endsAt: day("2026-12-20") };
        expect(bannerStatus(b, NOW)).toBe("scheduled");
        expect(bannerStatus(b, day("2026-12-15"))).toBe("live");
        expect(bannerStatus(b, new Date("2026-12-19T23:59:59.999Z"))).toBe("live");
        expect(bannerStatus(b, day("2026-12-20"))).toBe("ended");
    });
});

describe("pickHomeLayout", () => {
    it("has no hero and no panels when nothing is live", () => {
        expect(pickHomeLayout([], NOW)).toEqual({ hero: null, panels: [] });
    });

    it("makes the first banner the hero and the rest the panels, in order", () => {
        const { hero, panels } = pickHomeLayout(banners(4), NOW);
        expect(hero?.id).toBe("b0");
        expect(panels.map((b) => b.id)).toEqual(["b1", "b2", "b3"]);
    });

    it("keeps all four panels as they are when there are exactly four", () => {
        const { panels } = pickHomeLayout(banners(5), NOW);
        expect(panels.map((b) => b.id)).toEqual(["b1", "b2", "b3", "b4"]);
    });

    it("rotates when there are more banners than slots: 4 distinct panels, every banner gets a turn", () => {
        const all = banners(6); // hero + 5 candidates for 4 slots
        const seen = new Set<string>();
        for (let step = 0; step < 5; step++) {
            const { hero, panels } = pickHomeLayout(all, at(step));
            expect(hero?.id).toBe("b0");
            expect(panels).toHaveLength(4);
            expect(new Set(panels.map((b) => b.id)).size).toBe(4);
            panels.forEach((b) => seen.add(b.id));
        }
        expect([...seen].sort()).toEqual(["b1", "b2", "b3", "b4", "b5"]);
    });

    it("changes by one banner per step", () => {
        const all = banners(6);
        const first = pickHomeLayout(all, at(100)).panels.map((b) => b.id);
        const second = pickHomeLayout(all, at(101)).panels.map((b) => b.id);
        const shared = first.filter((id) => second.includes(id));
        expect(shared).toHaveLength(3);
    });

    it("is stable inside one window and independent of the input order of the rest", () => {
        const all = banners(7);
        const a = pickHomeLayout(all, at(42)).panels.map((b) => b.id);
        const b = pickHomeLayout(all, new Date(at(42).getTime() + ROTATION_WINDOW_MS - 1)).panels.map((x) => x.id);
        const shuffledRest = [all[0], ...all.slice(1).reverse()];
        const c = pickHomeLayout(shuffledRest, at(42)).panels.map((x) => x.id);
        expect(b).toEqual(a);
        expect(c).toEqual(a);
    });
});

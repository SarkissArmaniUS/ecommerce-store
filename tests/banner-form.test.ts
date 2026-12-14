import { describe, expect, it } from "vitest";
import { parseBannerForm } from "@/server/modules/banners/banner.schema";

function form(entries: Record<string, string>): FormData {
    const fd = new FormData();
    for (const [k, v] of Object.entries(entries)) fd.set(k, v);
    return fd;
}

const valid = {
    title: "Winter edit",
    label: "Exclusive",
    subtitle: "",
    image: "/banners/winter.jpg",
    ctaLabel: "Shop now",
    href: "/products?type=blazers",
    priority: "80",
    isActive: "on",
};

describe("parseBannerForm", () => {
    it("accepts a valid banner", () => {
        const r = parseBannerForm(form(valid));
        expect(r.ok).toBe(true);
        if (r.ok) expect(r.data).toMatchObject({ title: "Winter edit", priority: 80, isActive: true });
    });

    it("turns the dates into a start and an exclusive end", () => {
        const r = parseBannerForm(form({ ...valid, startsAt: "2026-12-14", endsAt: "2026-12-20" }));
        expect(r.ok && r.data.startsAt?.toISOString()).toBe("2026-12-14T00:00:00.000Z");
        expect(r.ok && r.data.endsAt?.toISOString()).toBe("2026-12-21T00:00:00.000Z");
    });

    it.each([
        ["href", "//evil.example/x"],
        ["href", "https://evil.example"],
        ["href", "/ok\\evil"],
        ["href", "javascript:alert(1)"],
        ["image", "https://evil.example/x.jpg"],
        ["image", "/banners/../secret.jpg"],
        ["image", "/other/x.jpg"],
        ["priority", "101"],
        ["priority", "-1"],
        ["priority", "abc"],
        ["title", "x"],
        ["ctaLabel", ""],
    ])("rejects %s=%j", (key, value) => {
        const r = parseBannerForm(form({ ...valid, [key]: value }));
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.fieldErrors).toHaveProperty(key);
    });

    it("rejects an end before the start and impossible dates", () => {
        expect(parseBannerForm(form({ ...valid, startsAt: "2026-12-20", endsAt: "2026-12-10" })).ok).toBe(false);
        expect(parseBannerForm(form({ ...valid, startsAt: "2026-02-30" })).ok).toBe(false);
    });

    it("is off without the checkbox", () => {
        const { isActive: _omit, ...rest } = valid;
        void _omit;
        const r = parseBannerForm(form(rest));
        expect(r.ok && r.data.isActive).toBe(false);
    });
});

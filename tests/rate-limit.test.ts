import { describe, expect, it } from "vitest";
import { clientIp, windowStart } from "@/server/lib/rate-limit";

const headers = (init: Record<string, string>) => new Headers(init);

describe("windowStart", () => {
    it("aligns to the window boundary", () => {
        expect(windowStart(125_000, 60_000)).toBe(120_000);
        expect(windowStart(120_000, 60_000)).toBe(120_000);
        expect(windowStart(179_999, 60_000)).toBe(120_000);
    });
});

describe("clientIp", () => {
    it("prefers x-real-ip", () => {
        expect(clientIp(headers({ "x-real-ip": "1.1.1.1", "x-forwarded-for": "2.2.2.2" }))).toBe("1.1.1.1");
    });
    it("falls back to the first x-forwarded-for entry", () => {
        expect(clientIp(headers({ "x-forwarded-for": "2.2.2.2, 3.3.3.3" }))).toBe("2.2.2.2");
    });
    it("returns unknown without headers", () => {
        expect(clientIp(headers({}))).toBe("unknown");
    });
});

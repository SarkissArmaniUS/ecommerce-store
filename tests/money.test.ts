import { describe, expect, it } from "vitest";
import { dollarsToCents } from "@/server/lib/money";

describe("dollarsToCents", () => {
    it.each([
        ["129", 12900],
        ["129.5", 12950],
        ["129.50", 12950],
        ["0.07", 7],
        ["0.1", 10],
        ["19.99", 1999],
    ])("parses %s", (input, cents) => {
        expect(dollarsToCents(input)).toBe(cents);
    });

    it("avoids float errors (1.15 and 4.35 are classic traps)", () => {
        expect(dollarsToCents("1.15")).toBe(115);
        expect(dollarsToCents("4.35")).toBe(435);
    });

    it.each(["", "abc", "-5", "1.234", "1,5", ".5", "5.", "1e3", "$12"])("rejects %j", (input) => {
        expect(dollarsToCents(input)).toBeNull();
    });
});

describe("dollarsToCents whitespace", () => {
    it("ignores surrounding spaces", () => {
        expect(dollarsToCents(" 12 ")).toBe(1200);
    });
});

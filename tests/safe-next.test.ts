import { describe, expect, it } from "vitest";
import { safeNext } from "@/server/lib/safe-next";

describe("safeNext", () => {
    it.each(["/", "/account", "/products?category=jewelry", "/products/silk-crewneck-shirt#sizes"])(
        "keeps the relative path %s",
        (path) => {
            expect(safeNext(path)).toBe(path);
        },
    );

    it.each([
        "//evil.com",
        "///evil.com",
        "https://evil.com",
        "http://evil.com/path",
        "javascript:alert(1)",
        "data:text/html,<script>alert(1)</script>",
        "/\\evil.com",
        "\\\\evil.com",
        " /account",
        "account",
        "evil.com",
        "/\n/evil.com",
        "/\t/evil.com",
        "",
    ])("rejects %j", (value) => {
        expect(safeNext(value)).toBe("/");
    });

    it("falls back for non-string values", () => {
        expect(safeNext(undefined)).toBe("/");
        expect(safeNext(null)).toBe("/");
        expect(safeNext(["/account"])).toBe("/");
        expect(safeNext(42)).toBe("/");
    });

    it("uses a custom fallback", () => {
        expect(safeNext("https://evil.com", "/account")).toBe("/account");
    });
});

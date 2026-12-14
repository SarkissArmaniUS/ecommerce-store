import type en from "../messages/en.json";
import type { routing } from "./routing";

// English is the source of truth: a key missing from it, or a typo in a key, fails the type check.
declare module "next-intl" {
    interface AppConfig {
        Locale: (typeof routing.locales)[number];
        Messages: typeof en;
    }
}

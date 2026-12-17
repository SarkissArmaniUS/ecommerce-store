import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

const navigation = createNavigation(routing);

// Use these instead of next/link and next/navigation: they add the language prefix for you.
export const { Link, usePathname, useRouter, getPathname } = navigation;

/** Like next/navigation's redirect: it never returns, so code after it is known to be unreachable. */
export function redirect(...args: Parameters<typeof navigation.redirect>): never {
    navigation.redirect(...args);
    throw new Error("unreachable: redirect always throws");
}

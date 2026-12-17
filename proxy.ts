import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

// Picks the language (address, cookie, browser setting) and redirects/rewrites accordingly.
export default createMiddleware(routing);

export const config = {
    // Everything except the API, Next internals and files with an extension (images, favicon, ...).
    matcher: ["/((?!api|trpc|_next|_vercel|.*\\..*).*)"],
};

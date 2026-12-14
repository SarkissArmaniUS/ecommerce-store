import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { getMongoClient } from "./mongo-client";

const client = getMongoClient();

const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

/** The Google button is shown only when both keys are configured. */
export const googleEnabled = Boolean(googleClientId && googleClientSecret);

export const auth = betterAuth({
    baseURL: process.env.NEXT_PUBLIC_APP_URL,
    secret: process.env.BETTER_AUTH_SECRET,
    // `client` enables transactions (Atlas is a replica set).
    database: mongodbAdapter(client.db(), { client }),
    // Default storage is per-instance memory, useless on serverless; keep counters in the database.
    // Better Auth already applies stricter built-in limits to sign-in and sign-up.
    rateLimit: { enabled: true, storage: "database", window: 60, max: 60 },
    emailAndPassword: {
        enabled: true,
        minPasswordLength: 8,
    },
    socialProviders:
        googleClientId && googleClientSecret
            ? { google: { clientId: googleClientId, clientSecret: googleClientSecret } }
            : {},
    user: {
        additionalFields: {
            // input: false means nobody can set the role through sign-up or update requests.
            role: {
                type: ["user", "admin"],
                required: false,
                defaultValue: "user",
                input: false,
            },
        },
    },
    // Must be the last plugin.
    plugins: [nextCookies()],
});

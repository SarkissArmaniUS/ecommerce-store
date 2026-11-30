import Stripe from "stripe";

let client: Stripe | undefined;

// Lazy: importing this file must not crash `next build` when the key is absent.
export function getStripe(): Stripe {
    if (!client) {
        const key = process.env.STRIPE_SECRET_KEY;
        if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
        client = new Stripe(key, { maxNetworkRetries: 2 });
    }
    return client;
}
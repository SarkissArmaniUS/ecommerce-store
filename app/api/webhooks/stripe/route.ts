import { NextResponse } from "next/server";
import { getStripe } from "@/server/lib/stripe";
import { handleStripeEvent } from "@/server/modules/payments/webhook.service";

export async function POST(req: Request) {
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret) {
        console.error("[webhook] STRIPE_WEBHOOK_SECRET is not set");
        return NextResponse.json({ error: "Webhook not configured" }, { status: 500 });
    }

    const signature = req.headers.get("stripe-signature");
    if (!signature) {
        return NextResponse.json({ error: "Missing signature" }, { status: 400 });
    }

    // Raw body: the signature is computed over the exact bytes Stripe sent.
    const body = await req.text();

    let event;
    try {
        event = getStripe().webhooks.constructEvent(body, signature, secret);
    } catch {
        return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }

    try {
        await handleStripeEvent(event);
        return NextResponse.json({ received: true });
    } catch (err) {
        console.error("[webhook] handler failed", event.id, err);
        return NextResponse.json({ error: "Handler failed" }, { status: 500 });
    }
}
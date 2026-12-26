import { getMongoClient } from "./mongo-client";

// Fixed-window counter in MongoDB (serverless instances share no memory).

type CounterDoc = { _id: string; count: number; expiresAt: Date };

export type RateLimitResult = { ok: boolean; retryAfter: number };

let indexReady: Promise<unknown> | null = null;

function counters() {
    const col = getMongoClient().db().collection<CounterDoc>("rate_limits");
    indexReady ??= col
        .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
        .catch((err) => {
            indexReady = null; // retry on the next request
            throw err;
        });
    return { col, ready: indexReady };
}

/** Start of the window that contains `nowMs`. */
export function windowStart(nowMs: number, windowMs: number): number {
    return Math.floor(nowMs / windowMs) * windowMs;
}

/** Client address from proxy headers (trustworthy on Vercel only). */
export function clientIp(h: Pick<Headers, "get">): string {
    const real = h.get("x-real-ip")?.trim();
    if (real) return real.slice(0, 64);
    const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
    return forwarded ? forwarded.slice(0, 64) : "unknown";
}

function isDuplicateKey(err: unknown): boolean {
    return typeof err === "object" && err !== null && (err as { code?: number }).code === 11000;
}

/** Counts one request. Fails open if the database is unavailable. */
export async function rateLimit(
    scope: string,
    ip: string,
    opts: { limit: number; windowSeconds: number },
    nowMs: number = Date.now(),
): Promise<RateLimitResult> {
    const windowMs = opts.windowSeconds * 1000;
    const start = windowStart(nowMs, windowMs);
    const id = `${scope}:${ip}:${start}`;
    const expiresAt = new Date(start + windowMs * 2);

    try {
        const { col, ready } = counters();
        await ready;

        let doc: CounterDoc | null = null;
        for (let attempt = 0; attempt < 2 && !doc; attempt++) {
            try {
                doc = await col.findOneAndUpdate(
                    { _id: id },
                    { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
                    { upsert: true, returnDocument: "after" },
                );
            } catch (err) {
                // Two first requests can race on the upsert; the second one just retries.
                if (!isDuplicateKey(err) || attempt === 1) throw err;
            }
        }

        const count = doc?.count ?? 1;
        const retryAfter = Math.max(1, Math.ceil((start + windowMs - nowMs) / 1000));
        return { ok: count <= opts.limit, retryAfter };
    } catch (err) {
        console.error("rate limit unavailable, allowing request", err);
        return { ok: true, retryAfter: 0 };
    }
}

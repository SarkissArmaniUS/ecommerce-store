import { z } from "zod";

export const MAX_QTY = 10;
const STORAGE_KEY = "atelier-cart-v1";

export const cartItemSchema = z.object({
    sku: z.string().min(1).max(64),
    qty: z.int().min(1).max(MAX_QTY),
    // display only: the server never trusts these fields
    name: z.string().max(200),
    slug: z.string().max(200),
    size: z.string().max(40),
    color: z.string().max(40),
    priceCents: z.int().min(0),
    currency: z.string().length(3),
    image: z.string().max(500).optional(),
});

const cartSchema = z.array(cartItemSchema).max(50);

export type CartItem = z.infer<typeof cartItemSchema>;

const EMPTY: CartItem[] = [];
let cache: CartItem[] = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function read(): CartItem[] {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return EMPTY;
        const parsed = cartSchema.safeParse(JSON.parse(raw));
        return parsed.success ? parsed.data : EMPTY;
    } catch {
        return EMPTY;
    }
}

function emit() {
    listeners.forEach((l) => l());
}

function write(items: CartItem[]) {
    cache = items.length > 0 ? items : EMPTY;
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
    } catch {
        // storage full or blocked: keep the in-memory cart for this session
    }
    emit();
}

// another tab changed the cart
function onStorage(e: StorageEvent) {
    if (e.key === STORAGE_KEY || e.key === null) {
        cache = read();
        loaded = true;
        emit();
    }
}

export const cartStore = {
    subscribe(listener: () => void) {
        if (listeners.size === 0) window.addEventListener("storage", onStorage);
        listeners.add(listener);
        return () => {
            listeners.delete(listener);
            if (listeners.size === 0) window.removeEventListener("storage", onStorage);
        };
    },

    getSnapshot(): CartItem[] {
        if (!loaded) {
            cache = read();
            loaded = true;
        }
        return cache;
    },

    getServerSnapshot(): CartItem[] {
        return EMPTY;
    },

    add(item: Omit<CartItem, "qty">, qty = 1) {
        const items = cartStore.getSnapshot();
        const existing = items.find((i) => i.sku === item.sku);
        if (existing) {
            write(
                items.map((i) =>
                    i.sku === item.sku ? { ...i, qty: Math.min(MAX_QTY, i.qty + qty) } : i,
                ),
            );
        } else {
            write([...items, { ...item, qty: Math.min(MAX_QTY, qty) }]);
        }
    },

    setQty(sku: string, qty: number) {
        const clamped = Math.max(1, Math.min(MAX_QTY, Math.floor(qty)));
        write(
            cartStore.getSnapshot().map((i) => (i.sku === sku ? { ...i, qty: clamped } : i)),
        );
    },

    /** Replaces the displayed price of items; the server stays the source of truth at checkout. */
    updatePrices(prices: Record<string, number>) {
        write(
            cartStore
                .getSnapshot()
                .map((i) => (i.sku in prices ? { ...i, priceCents: prices[i.sku] } : i)),
        );
    },

    /** Replaces the displayed name of items, for example after a language switch. */
    updateNames(names: Record<string, string>) {
        write(cartStore.getSnapshot().map((i) => (i.sku in names ? { ...i, name: names[i.sku] } : i)));
    },

    remove(sku: string) {
        write(cartStore.getSnapshot().filter((i) => i.sku !== sku));
    },

    clear() {
        write([]);
    },
};
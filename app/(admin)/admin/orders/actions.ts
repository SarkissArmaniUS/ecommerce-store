"use server";

import { revalidatePath } from "next/cache";
import { isObjectIdString } from "@/server/lib/object-id";
import { requireAdmin } from "@/server/lib/require-admin";
import { cancelUnpaidOrder, shipOrder } from "@/server/modules/orders/order.service";

// Server actions are public endpoints: authorization is checked here, not only in the layout.

export async function shipOrderAction(formData: FormData): Promise<void> {
    await requireAdmin();
    const orderId = formData.get("orderId");
    if (!isObjectIdString(orderId)) return;

    await shipOrder(orderId);
    revalidatePath("/admin", "layout");
}

export async function cancelOrderAction(formData: FormData): Promise<void> {
    await requireAdmin();
    const orderId = formData.get("orderId");
    if (!isObjectIdString(orderId)) return;

    await cancelUnpaidOrder(orderId);
    revalidatePath("/admin", "layout");
    revalidatePath("/products", "layout");
}

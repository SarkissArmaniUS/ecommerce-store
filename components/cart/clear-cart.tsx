"use client";

import { useEffect } from "react";
import { cartStore } from "./cart-store";

export function ClearCart() {
    useEffect(() => {
        cartStore.clear();
    }, []);
    return null;
}
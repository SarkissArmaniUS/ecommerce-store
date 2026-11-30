import { z } from "zod";

export const CATEGORIES = ["clothing", "jewelry"] as const;
export type Category = (typeof CATEGORIES)[number];

export const categorySchema = z.enum(CATEGORIES);
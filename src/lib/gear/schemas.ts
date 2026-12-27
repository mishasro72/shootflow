import { z } from "zod";

import { GEAR_KINDS } from "./catalog";

/**
 * What "My kit" accepts. The database checks the same limits (gear_items: name 1–120,
 * notes up to 500) and keeps one active item per name and kind in a studio.
 */

export const gearKindSchema = z.enum(GEAR_KINDS);

export const kitItemSchema = z.object({
  kind: gearKindSchema,
  name: z
    .string()
    .trim()
    .transform((name) => name.replace(/\s+/g, " "))
    .pipe(z.string().min(1).max(120)),
  notes: z
    .string()
    .trim()
    .max(500)
    .transform((notes) => notes || null)
    .nullable(),
});
export type KitItemInput = z.input<typeof kitItemSchema>;

export const kitItemUpdateSchema = kitItemSchema.extend({ id: z.uuid() });
export type KitItemUpdateInput = z.input<typeof kitItemUpdateSchema>;

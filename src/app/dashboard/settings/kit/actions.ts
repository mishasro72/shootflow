"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getPhotographerContext } from "@/lib/auth/session";
import { kitItemSchema, kitItemUpdateSchema, type KitItemInput, type KitItemUpdateInput } from "@/lib/gear/schemas";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * "My kit": the studio's own list of cameras, lenses, lights, modifiers and small things.
 * Every write goes through RLS (only the photographer's own studio). An item is never
 * deleted from here, only put away (archived_at): old projects and cards keep pointing at it.
 */

export type KitActionResult = { ok: true } | { ok: false; error: "invalid" | "duplicate" | "failed" };

const INVALID = { ok: false, error: "invalid" } as const;
const FAILED = { ok: false, error: "failed" } as const;
const DUPLICATE = { ok: false, error: "duplicate" } as const;

/** Postgres "unique_violation": the studio already has an item with this name and kind. */
const UNIQUE_VIOLATION = "23505";

const idSchema = z.uuid();

function refresh() {
  revalidatePath("/dashboard/settings/kit");
  revalidatePath("/dashboard/settings");
}

export async function addKitItem(input: KitItemInput): Promise<KitActionResult> {
  const parsed = kitItemSchema.safeParse(input);
  if (!parsed.success) return INVALID;
  const context = await getPhotographerContext();
  if (!context) return INVALID;

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("gear_items").insert({ workspace_id: context.workspace.id, ...parsed.data });
  if (error) return error.code === UNIQUE_VIOLATION ? DUPLICATE : FAILED;

  refresh();
  return { ok: true };
}

export async function updateKitItem(input: KitItemUpdateInput): Promise<KitActionResult> {
  const parsed = kitItemUpdateSchema.safeParse(input);
  if (!parsed.success) return INVALID;
  const { id, ...fields } = parsed.data;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("gear_items").update(fields).eq("id", id).select("id").maybeSingle();
  if (error) return error.code === UNIQUE_VIOLATION ? DUPLICATE : FAILED;
  if (!data) return INVALID;

  refresh();
  return { ok: true };
}

/** Puts an item away: it leaves the pickers, but projects that used it still show it. */
export async function archiveKitItem(id: string): Promise<KitActionResult> {
  return setArchived(id, new Date().toISOString());
}

/** Brings an item back into the kit (refused if an active item already has its name). */
export async function restoreKitItem(id: string): Promise<KitActionResult> {
  return setArchived(id, null);
}

async function setArchived(id: string, archivedAt: string | null): Promise<KitActionResult> {
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return INVALID;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("gear_items")
    .update({ archived_at: archivedAt })
    .eq("id", parsed.data)
    .select("id")
    .maybeSingle();
  if (error) return error.code === UNIQUE_VIOLATION ? DUPLICATE : FAILED;
  if (!data) return INVALID;

  refresh();
  return { ok: true };
}

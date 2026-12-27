import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { redirect } from "next/navigation";

import { getPhotographerContext } from "@/lib/auth/session";
import type { GearKind } from "@/lib/gear/catalog";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { KitManager, type KitItem } from "./kit-manager";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Kit");
  return { title: t("title") };
}

/**
 * "My kit": the studio's gear, filled once and used in every project (lenses on board
 * cards, the packing list of a shoot). Read through RLS: only the photographer's studio.
 */
export default async function KitPage() {
  const context = await getPhotographerContext();
  if (!context) redirect("/login");

  const t = await getTranslations("Kit");
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("gear_items")
    .select("id, kind, name, notes, archived_at")
    .eq("workspace_id", context.workspace.id)
    .order("name");

  const items: KitItem[] = (data ?? []).map((item) => ({ ...item, kind: item.kind as GearKind }));

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <Link
        href="/dashboard/settings"
        className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {t("back")}
      </Link>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("lead")}</p>
      </div>
      <KitManager items={items} />
    </div>
  );
}

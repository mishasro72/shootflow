"use client";

import { Archive, Pencil, Plus, RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useState, useTransition, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { GEAR_KINDS, suggestionsFor, type GearKind } from "@/lib/gear/catalog";

import { addKitItem, archiveKitItem, restoreKitItem, updateKitItem, type KitActionResult } from "./actions";

export type KitItem = { id: string; kind: GearKind; name: string; notes: string | null; archived_at: string | null };

type KitError = Exclude<KitActionResult, { ok: true }>["error"];

/**
 * The kit page: a form to add an item (with suggestions from the built-in catalog for the
 * chosen kind), the active items grouped by kind, each editable in place, and the items
 * put away, which can be brought back.
 */
export function KitManager({ items }: { items: KitItem[] }) {
  const t = useTranslations("Kit");
  const [error, setError] = useState<KitError | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const active = items.filter((item) => !item.archived_at);
  const archived = items.filter((item) => item.archived_at);

  /** Runs an action; on success calls `done`, otherwise shows the error. */
  function run(action: () => Promise<KitActionResult>, done?: () => void) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (result.ok) done?.();
      else setError(result.error);
    });
  }

  return (
    <div className="flex flex-col gap-6" aria-busy={pending}>
      <AddForm active={active} pending={pending} run={run} />

      {error && (
        <p role="alert" className="rounded-md border border-destructive/40 px-3 py-2 text-sm text-destructive">
          {t(`errors.${error}`)}
        </p>
      )}

      {active.length === 0 ? (
        <p className="rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
          {t("empty")}
        </p>
      ) : (
        GEAR_KINDS.map((kind) => {
          const ofKind = active.filter((item) => item.kind === kind);
          if (ofKind.length === 0) return null;
          return (
            <section key={kind} aria-labelledby={`kit-${kind}`} className="flex flex-col gap-2">
              <h2 id={`kit-${kind}`} className="text-sm font-medium text-muted-foreground">
                {t(`kindsPlural.${kind}`)} · {ofKind.length}
              </h2>
              <ul className="flex flex-col divide-y rounded-xl border bg-card">
                {ofKind.map((item) =>
                  editingId === item.id ? (
                    <li key={item.id} className="p-3">
                      <EditForm
                        item={item}
                        pending={pending}
                        onCancel={() => setEditingId(null)}
                        onSave={(fields) => run(() => updateKitItem({ id: item.id, ...fields }), () => setEditingId(null))}
                      />
                    </li>
                  ) : (
                    <li key={item.id} data-testid="kit-item" className="flex items-center gap-2 p-3 text-sm">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium break-words">{item.name}</p>
                        {item.notes && <p className="text-muted-foreground break-words">{item.notes}</p>}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={t("edit", { name: item.name })}
                        disabled={pending}
                        onClick={() => setEditingId(item.id)}
                      >
                        <Pencil aria-hidden />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={t("archive", { name: item.name })}
                        disabled={pending}
                        onClick={() => run(() => archiveKitItem(item.id))}
                      >
                        <Archive aria-hidden />
                      </Button>
                    </li>
                  ),
                )}
              </ul>
            </section>
          );
        })
      )}

      {archived.length > 0 && (
        <details className="rounded-xl border bg-card p-3 text-sm">
          <summary className="cursor-pointer font-medium">{t("archivedTitle", { count: archived.length })}</summary>
          <p className="mt-2 text-muted-foreground">{t("archivedLead")}</p>
          <ul className="mt-2 flex flex-col divide-y">
            {archived.map((item) => (
              <li key={item.id} data-testid="kit-archived" className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0 break-words">
                  {item.name} <span className="text-muted-foreground">· {t(`kinds.${item.kind}`)}</span>
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pending}
                  onClick={() => run(() => restoreKitItem(item.id))}
                >
                  <RotateCcw aria-hidden />
                  {t("restore")}
                </Button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

/** Kind, name (with suggestions for that kind) and an optional note. */
function AddForm({
  active,
  pending,
  run,
}: {
  active: KitItem[];
  pending: boolean;
  run: (action: () => Promise<KitActionResult>, done?: () => void) => void;
}) {
  const t = useTranslations("Kit");
  const tCatalog = useTranslations("GearCatalog");
  const id = useId();
  const [kind, setKind] = useState<GearKind>("LENS");
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");

  const suggestions = suggestionsFor(
    kind,
    (key) => tCatalog(key),
    active.filter((item) => item.kind === kind).map((item) => item.name),
  );

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    run(
      () => addKitItem({ kind, name, notes }),
      () => {
        setName("");
        setNotes("");
      },
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{t("addTitle")}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="flex flex-col gap-3" data-testid="kit-add">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)]">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`${id}-kind`}>{t("kindLabel")}</Label>
              <NativeSelect id={`${id}-kind`} value={kind} onChange={(e) => setKind(e.target.value as GearKind)}>
                {GEAR_KINDS.map((value) => (
                  <option key={value} value={value}>
                    {t(`kinds.${value}`)}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="flex min-w-0 flex-col gap-1.5">
              <Label htmlFor={`${id}-name`}>{t("nameLabel")}</Label>
              <Input
                id={`${id}-name`}
                value={name}
                maxLength={120}
                required
                list={`${id}-suggestions`}
                autoComplete="off"
                placeholder={t("namePlaceholder")}
                onChange={(e) => setName(e.target.value)}
              />
              {/* The browser shows the suggestions that match what is typed. */}
              <datalist id={`${id}-suggestions`}>
                {suggestions.map((suggestion) => (
                  <option key={suggestion} value={suggestion} />
                ))}
              </datalist>
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${id}-notes`}>{t("notesLabel")}</Label>
            <Input
              id={`${id}-notes`}
              value={notes}
              maxLength={500}
              placeholder={t("notesPlaceholder")}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
          <Button type="submit" size="sm" className="w-fit" disabled={pending || !name.trim()}>
            <Plus aria-hidden />
            {t("add")}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function EditForm({
  item,
  pending,
  onSave,
  onCancel,
}: {
  item: KitItem;
  pending: boolean;
  onSave: (fields: { kind: GearKind; name: string; notes: string }) => void;
  onCancel: () => void;
}) {
  const t = useTranslations("Kit");
  const id = useId();
  const [kind, setKind] = useState(item.kind);
  const [name, setName] = useState(item.name);
  const [notes, setNotes] = useState(item.notes ?? "");

  return (
    <form
      data-testid="kit-edit"
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        onSave({ kind, name, notes });
      }}
    >
      <div className="grid gap-3 sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)]">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-kind`}>{t("kindLabel")}</Label>
          <NativeSelect id={`${id}-kind`} value={kind} onChange={(e) => setKind(e.target.value as GearKind)}>
            {GEAR_KINDS.map((value) => (
              <option key={value} value={value}>
                {t(`kinds.${value}`)}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor={`${id}-name`}>{t("nameLabel")}</Label>
          <Input id={`${id}-name`} value={name} maxLength={120} required onChange={(e) => setName(e.target.value)} />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${id}-notes`}>{t("notesLabel")}</Label>
        <Input id={`${id}-notes`} value={notes} maxLength={500} onChange={(e) => setNotes(e.target.value)} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={pending || !name.trim()}>
          {t("save")}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          {t("cancel")}
        </Button>
      </div>
    </form>
  );
}

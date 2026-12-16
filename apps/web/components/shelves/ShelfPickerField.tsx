"use client";

import { Check, Plus } from "lucide-react";
import { useEffect, useState, useTransition } from "react";

import { createShelf, listMyShelves } from "@/app/(main)/library/shelves/actions";
import { labelClass } from "@/components/common/fieldStyles";
import FormError from "@/components/common/FormError";
import { DEFAULT_SHELF_COLOR, SHELF_NAME_MAX, type ShelfSummary } from "@rainbound/core/shelves/rules";

/*
 * Campo "Prateleiras" do cadastro de livro: marca em quais o livro entra
 * (vão no formulário como `shelfIds`) e cria uma nova sem sair da página.
 */
export default function ShelfPickerField() {
  const [shelves, setShelves] = useState<ShelfSummary[] | null>(null);
  const [selected, setSelected] = useState<Set<number>>(() => new Set());
  const [newName, setNewName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    listMyShelves()
      .then(setShelves)
      .catch(() => setShelves([]));
  }, []);

  function toggle(id: number) {
    setSelected((current) => {
      const next = new Set(current);

      if (next.has(id)) next.delete(id);
      else next.add(id);

      return next;
    });
  }

  function create() {
    const name = newName.trim();

    if (!name) return;

    setError(null);

    startTransition(async () => {
      const result = await createShelf({ name, color: DEFAULT_SHELF_COLOR, bookIds: [] });

      if ("error" in result) {
        setError(result.error ?? "Não foi possível criar.");
        return;
      }

      setShelves((current) => [
        ...(current ?? []),
        { id: result.id, name, description: null, color: DEFAULT_SHELF_COLOR },
      ]);
      setSelected((current) => new Set(current).add(result.id));
      setNewName("");
    });
  }

  return (
    <fieldset className="flex flex-col">
      <legend className={labelClass}>Prateleiras</legend>

      {[...selected].map((id) => (
        <input key={id} type="hidden" name="shelfIds" value={id} />
      ))}

      <div className="flex flex-wrap items-center gap-1.5">
        {shelves === null && (
          <span className="text-sm font-normal text-contrast/50">Carregando…</span>
        )}

        {shelves?.map((shelf) => {
          const isOn = selected.has(shelf.id);

          return (
            <button
              key={shelf.id}
              type="button"
              aria-pressed={isOn}
              onClick={() => toggle(shelf.id)}
              className={`inline-flex h-9 cursor-pointer items-center gap-2 px-3 text-sm font-normal transition-colors ${
                isOn
                  ? "bg-contrast text-primary"
                  : "bg-darkest text-contrast/75 ring-1 ring-inset ring-contrast/15 hover:text-contrast hover:ring-contrast/30"
              }`}
            >
              {isOn ? (
                <Check size={14} aria-hidden="true" />
              ) : (
                <span aria-hidden="true" className="size-2" style={{ background: shelf.color }} />
              )}
              {shelf.name}
            </button>
          );
        })}

        {/* Sem <form>: este campo fica dentro do formulário do livro. */}
        <span className="inline-flex h-9 items-center border border-dashed border-contrast/25">
          <input
            value={newName}
            onChange={(event) => setNewName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                create();
              }
            }}
            maxLength={SHELF_NAME_MAX}
            aria-label="Nome da nova prateleira"
            placeholder="Nova prateleira"
            className="h-full w-36 bg-transparent px-3 text-sm font-normal text-contrast outline-none placeholder:text-contrast/40"
          />
          <button
            type="button"
            onClick={create}
            disabled={isPending || !newName.trim()}
            aria-label="Criar prateleira"
            className="flex h-full w-9 cursor-pointer items-center justify-center text-contrast/70 transition-colors hover:text-contrast disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus size={16} aria-hidden="true" />
          </button>
        </span>
      </div>

      <FormError message={error} size="xs" className="mt-2 font-normal" />
    </fieldset>
  );
}

"use client";

import { Library, Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";

import { createShelf, setBookShelves } from "@/app/(main)/library/shelves/actions";
import { useKeepInViewport } from "@/components/common/useKeepInViewport";
import type { ContentType } from "@/generated/prisma/enums";
import { typePluralLabel } from "@/lib/books/labels";
import { DEFAULT_SHELF_COLOR, SHELF_NAME_MAX, type ShelfSummary } from "@/lib/shelves/rules";

type BookShelvesProps = {
  bookId: number;
  bookType: ContentType;
  shelves: ShelfSummary[];
  initialShelfIds: number[];
  initialOpen?: boolean;
};

/*
 * Prateleiras do livro na página dele: etiquetas com as atuais e o botão
 * que abre o seletor (caixas de marcar, salvas na hora, e criar uma nova
 * já com o livro dentro).
 */
export default function BookShelves({
  bookId,
  bookType,
  shelves: initialShelves,
  initialShelfIds,
  initialOpen = false,
}: BookShelvesProps) {
  const [shelves, setShelves] = useState(initialShelves);
  const [selected, setSelected] = useState(() => new Set(initialShelfIds));
  const [isOpen, setIsOpen] = useState(initialOpen);
  const [newName, setNewName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useKeepInViewport(panelRef, isOpen);

  useEffect(() => {
    if (!isOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (!wrapperRef.current?.contains(event.target as Node)) setIsOpen(false);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  function save(next: Set<number>) {
    const previous = selected;

    setSelected(next);
    setError(null);

    startTransition(async () => {
      const result = await setBookShelves(bookId, [...next]);

      if ("error" in result) {
        setSelected(previous);
        setError(result.error ?? "Não foi possível salvar.");
      }
    });
  }

  function toggle(shelfId: number) {
    const next = new Set(selected);

    if (next.has(shelfId)) next.delete(shelfId);
    else next.add(shelfId);

    save(next);
  }

  function createWithBook() {
    const name = newName.trim();

    if (!name) return;

    setError(null);

    startTransition(async () => {
      const result = await createShelf({
        name,
        color: DEFAULT_SHELF_COLOR,
        bookIds: [bookId],
      });

      if ("error" in result) {
        setError(result.error ?? "Não foi possível criar.");
        return;
      }

      setShelves((current) => [
        ...current,
        { id: result.id, name, description: null, color: DEFAULT_SHELF_COLOR },
      ]);
      setSelected((current) => new Set(current).add(result.id));
      setNewName("");
    });
  }

  const current = shelves.filter((shelf) => selected.has(shelf.id));

  return (
    <div ref={wrapperRef} className="relative flex flex-wrap items-center gap-1.5">
      {current.map((shelf) => (
        <Link
          key={shelf.id}
          href={`/library?prateleira=${shelf.id}`}
          className="inline-flex h-8 items-center gap-1.5 bg-primary px-2.5 text-[13px] text-contrast transition-colors hover:bg-darkest max-sm:h-9"
        >
          <span aria-hidden="true" className="size-2" style={{ background: shelf.color }} />
          {shelf.name}
        </Link>
      ))}

      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className="inline-flex h-8 cursor-pointer items-center gap-1.5 border border-dashed border-contrast/35 px-2.5 text-[13px] text-contrast/85 transition-colors hover:border-contrast/60 hover:text-contrast max-sm:h-9"
      >
        <Library size={14} aria-hidden="true" />
        Prateleiras
      </button>

      {isOpen && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label="Prateleiras do livro"
          className="absolute left-0 top-full z-30 mt-2 flex w-72 flex-col bg-contrast pt-1 text-primary shadow-hard max-sm:w-full max-w-[calc(100vw-1rem)]"
        >
          <span className="px-4 pb-1 pt-2.5 text-[11px] font-semibold uppercase tracking-widest text-primary/60">
            Suas prateleiras
          </span>

          {shelves.length === 0 && (
            <p className="px-4 py-2 text-sm text-primary/70">Você ainda não tem prateleiras.</p>
          )}

          {shelves.map((shelf) => (
            <label
              key={shelf.id}
              className="flex min-h-10 cursor-pointer items-center gap-2.5 px-4 text-sm hover:bg-interaction/25 max-sm:min-h-12"
            >
              <input
                type="checkbox"
                checked={selected.has(shelf.id)}
                onChange={() => toggle(shelf.id)}
                className="size-4 cursor-pointer accent-interaction-contrast"
              />
              <span aria-hidden="true" className="size-2" style={{ background: shelf.color }} />
              <span className="min-w-0 flex-1 truncate">{shelf.name}</span>
            </label>
          ))}

          <p className="mt-1 border-t border-primary/15 px-4 py-2.5 text-xs text-primary/60">
            Também em <strong className="font-semibold">{typePluralLabel[bookType]}</strong>, pelo tipo.
          </p>

          {/* Sem <form>: o seletor fica dentro do formulário da página do livro. */}
          <div className="flex items-center gap-2 border-t border-primary/15 px-3 py-2">
            <input
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  createWithBook();
                }
              }}
              maxLength={SHELF_NAME_MAX}
              aria-label="Nome da nova prateleira"
              placeholder="Nova prateleira"
              className="min-w-0 flex-1 border border-primary/20 bg-transparent px-2 py-1.5 text-sm text-primary outline-none placeholder:text-primary/45 focus:border-interaction-contrast"
            />
            <button
              type="button"
              onClick={createWithBook}
              disabled={isPending || !newName.trim()}
              aria-label="Criar prateleira com este livro"
              className="flex size-8 shrink-0 cursor-pointer items-center justify-center bg-primary text-contrast transition-colors hover:bg-interaction-contrast disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus size={16} aria-hidden="true" />
            </button>
          </div>

          {error && (
            <p role="alert" className="px-4 pb-2.5 text-xs text-red-800">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

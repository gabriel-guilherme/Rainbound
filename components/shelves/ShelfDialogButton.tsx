"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";

import {
  createShelf,
  listShelfPickerBooks,
  updateShelf,
} from "@/app/(main)/library/shelves/actions";
import BookSpine from "@/components/books/BookSpine";
import { fieldClass, labelClass, toolbarFieldClass } from "@/components/common/fieldStyles";
import { ContentType } from "@/generated/prisma/enums";
import { typePluralLabel } from "@/lib/books/labels";
import { getSpineLookForBook, type SpineBook } from "@/lib/books/spine";
import {
  DEFAULT_SHELF_COLOR,
  SHELF_COLORS,
  SHELF_DESCRIPTION_MAX,
  SHELF_NAME_MAX,
  type ShelfSummary,
} from "@/lib/shelves/rules";

type ShelfDialogButtonProps = {
  shelf?: ShelfSummary & { bookIds: number[] };
  className?: string;
  children: ReactNode;
};

const TYPE_FILTERS: { value: ContentType | null; label: string }[] = [
  { value: null, label: "Todos" },
  ...Object.values(ContentType).map((value) => ({ value, label: typePluralLabel[value] })),
];

/*
 * Botão que abre o formulário da prateleira: nome, descrição, cor e os
 * livros, escolhidos nas lombadas (a escolhida sobe, como na estante).
 * Os livros são buscados só quando o formulário abre.
 */
export default function ShelfDialogButton({ shelf, className, children }: ShelfDialogButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)} className={className}>
        {children}
      </button>

      {isOpen && <ShelfDialog shelf={shelf} onClose={() => setIsOpen(false)} />}
    </>
  );
}

function ShelfDialog({
  shelf,
  onClose,
}: {
  shelf?: ShelfSummary & { bookIds: number[] };
  onClose: () => void;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isPending, startTransition] = useTransition();

  const [books, setBooks] = useState<SpineBook[] | null>(null);
  const [name, setName] = useState(shelf?.name ?? "");
  const [description, setDescription] = useState(shelf?.description ?? "");
  const [color, setColor] = useState(shelf?.color ?? DEFAULT_SHELF_COLOR);
  const [selected, setSelected] = useState<Set<number>>(() => new Set(shelf?.bookIds));
  const [type, setType] = useState<ContentType | null>(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    dialogRef.current?.showModal();

    let active = true;

    listShelfPickerBooks()
      .then((list) => {
        if (active) setBooks(list);
      })
      .catch(() => {
        if (active) setError("Não foi possível carregar seus livros.");
      });

    return () => {
      active = false;
    };
  }, []);

  function toggle(bookId: number) {
    setSelected((current) => {
      const next = new Set(current);

      if (next.has(bookId)) next.delete(bookId);
      else next.add(bookId);

      return next;
    });
  }

  function submit() {
    setError(null);

    const payload = { name, description, color, bookIds: [...selected] };

    startTransition(async () => {
      const result = shelf
        ? await updateShelf(shelf.id, payload)
        : await createShelf(payload);

      if ("error" in result) {
        setError(result.error ?? "Não foi possível salvar.");
        return;
      }

      onClose();
      router.refresh();
    });
  }

  const normalizedQuery = query.trim().toLocaleLowerCase("pt-BR");
  const visibleBooks = (books ?? []).filter(
    (book) =>
      (!type || book.type === type) &&
      (!normalizedQuery ||
        book.title.toLocaleLowerCase("pt-BR").includes(normalizedQuery) ||
        (book.creator ?? "").toLocaleLowerCase("pt-BR").includes(normalizedQuery)),
  );

  const count = selected.size;
  const title = shelf ? "Editar prateleira" : "Nova prateleira";

  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="m-auto w-[min(50rem,calc(100vw-2rem))] bg-primary p-0 text-contrast shadow-[8px_8px_0_var(--color-shadow)] backdrop:bg-scrim max-sm:h-dvh max-sm:max-h-none max-sm:w-screen max-sm:max-w-none"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        className="flex h-full max-h-[90dvh] flex-col max-sm:max-h-none"
      >
        <div className="flex items-center justify-between gap-3 border-b border-contrast/10 px-4 py-3 sm:px-5">
          <h2 className="title-shelf text-2xl">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="flex size-10 shrink-0 cursor-pointer items-center justify-center text-contrast/70 transition-colors hover:bg-contrast/10 hover:text-contrast"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 py-5 sm:px-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col">
              <span className={labelClass}>Nome</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={SHELF_NAME_MAX}
                required
                autoFocus
                placeholder="Ex.: Para reler"
                className={fieldClass}
              />
            </label>

            <label className="flex flex-col">
              <span className={labelClass}>Descrição (opcional)</span>
              <input
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={SHELF_DESCRIPTION_MAX}
                placeholder="Uma linha sobre o que entra aqui"
                className={fieldClass}
              />
            </label>
          </div>

          <div className="flex flex-col">
            <span className={labelClass}>Cor</span>
            <div role="radiogroup" aria-label="Cor" className="flex flex-wrap gap-2">
              {SHELF_COLORS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={color === option.value}
                  aria-label={option.label}
                  title={option.label}
                  onClick={() => setColor(option.value)}
                  style={{ background: option.value }}
                  className={`size-9 cursor-pointer sm:size-8 ${
                    color === option.value
                      ? "ring-2 ring-contrast ring-offset-2 ring-offset-primary"
                      : ""
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium uppercase tracking-widest text-contrast/55">
                Livros
              </span>

              <div role="group" aria-label="Filtrar por tipo" className="flex flex-wrap gap-0.5">
                {TYPE_FILTERS.map((option) => (
                  <button
                    key={option.label}
                    type="button"
                    aria-pressed={type === option.value}
                    onClick={() => setType(option.value)}
                    className={`cursor-pointer px-3 py-1.5 text-sm transition-colors ${
                      type === option.value
                        ? "bg-contrast/15 text-contrast"
                        : "text-contrast/60 hover:bg-contrast/5 hover:text-contrast"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>

              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label="Buscar livros"
                placeholder="Buscar..."
                className={`${toolbarFieldClass} w-full sm:ml-auto sm:w-48`}
              />
            </div>

            <div className="bg-secondary py-2">
              {books === null ? (
                <p className="px-4 py-10 text-center text-sm text-contrast/60">
                  {error ?? "Carregando seus livros…"}
                </p>
              ) : visibleBooks.length === 0 ? (
                <p className="px-4 py-10 text-center text-sm text-contrast/60">
                  Nenhum livro aqui.
                </p>
              ) : (
                /* Lombadas menores, para caber mais por prateleira. */
                <ul className="bookcase [zoom:0.75]" aria-label="Escolher livros">
                  {visibleBooks.map((book) => (
                    <li key={book.id} className="bookcase-slot">
                      <BookSpine
                        book={book}
                        look={getSpineLookForBook(book)}
                        selected={selected.has(book.id)}
                        onSelect={() => toggle(book.id)}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-contrast/10 px-4 py-3 sm:px-5">
          <span className="text-sm text-contrast/70">
            {count === 1 ? "1 livro escolhido" : `${count} livros escolhidos`}
          </span>

          {error && books !== null && (
            <p role="alert" className="w-full text-sm text-danger sm:order-last">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={onClose}
            className="btn-shelf ml-auto text-contrast ring-1 ring-inset ring-contrast/30 hover:bg-contrast/10 max-sm:hidden"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="btn-shelf bg-danger text-primary hover:bg-contrast disabled:cursor-wait disabled:opacity-60 max-sm:ml-auto"
          >
            {isPending ? "Salvando…" : shelf ? "Salvar" : "Criar"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

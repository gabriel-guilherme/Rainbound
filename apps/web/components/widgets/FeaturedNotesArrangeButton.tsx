"use client";

import { ArrowDown, ArrowUp, X } from "lucide-react";
import { useState, useTransition } from "react";

import { moveFeaturedNote, setNoteFeatured } from "@/app/(main)/library/[id]/noteActions";
import Modal, { ModalFooter, ModalCancelButton } from "@/components/common/Modal";

import CoverThumb from "./parts/CoverThumb";

export type FeaturedNoteItem = {
  id: number;
  text: string;
  location: string | null;
  bookTitle: string;
  coverUrl: string | null;
};

const ICON_BUTTON =
  "flex size-9 shrink-0 cursor-pointer items-center justify-center text-contrast/70 transition-colors hover:bg-contrast/10 hover:text-contrast disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent";

/*
 * "Arrumar" do widget "Anotações em destaque" (só o dono): a vitrine numa
 * janela, com setas para mudar a ordem e o X para tirar. Cada clique
 * salva na hora; a lista anda antes e volta se der erro.
 */
export default function FeaturedNotesArrangeButton({ items }: { items: FeaturedNoteItem[] }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="shrink-0 cursor-pointer text-xs uppercase tracking-widest text-contrast/55 hover:text-danger"
      >
        Arrumar
      </button>

      {/* key: abrir de novo recomeça da vitrine atual. */}
      {open && <ArrangeDialog key={items.map((item) => item.id).join(",")} items={items} onClose={() => setOpen(false)} />}
    </>
  );
}

function ArrangeDialog({ items, onClose }: { items: FeaturedNoteItem[]; onClose: () => void }) {
  const [list, setList] = useState(items);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function run(next: FeaturedNoteItem[], action: () => Promise<unknown>) {
    const previous = list;

    setList(next);
    setError("");

    startTransition(async () => {
      try {
        await action();
      } catch {
        setList(previous);
        setError("Não foi possível salvar. Tente de novo.");
      }
    });
  }

  function move(index: number, step: -1 | 1) {
    const next = [...list];

    [next[index], next[index + step]] = [next[index + step], next[index]];
    run(next, () => moveFeaturedNote(list[index].id, step));
  }

  function remove(index: number) {
    run(
      list.filter((_, position) => position !== index),
      () => setNoteFeatured(list[index].id, false),
    );
  }

  return (
    <Modal
      title="Anotações em destaque"
      description="A ordem daqui é a do seu perfil. Para pôr outra, use “Destacar no perfil” na aba Notas do livro."
      onClose={onClose}
      closeOnBackdrop
    >
      <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin px-4 py-3 sm:px-5">
        {list.length === 0 ? (
          <p className="py-6 text-sm text-contrast/60">Nenhuma anotação em destaque.</p>
        ) : (
          <ol className="flex flex-col" aria-busy={isPending}>
            {list.map((item, index) => (
              <li
                key={item.id}
                className="grid grid-cols-[1.5rem_32px_minmax(0,1fr)_auto] items-center gap-3 border-t border-contrast/10 py-2 first:border-t-0"
              >
                <span className="text-right text-xs tabular-nums text-contrast/50">{index + 1}</span>
                <CoverThumb coverUrl={item.coverUrl} width={32} />
                <span className="min-w-0">
                  <span className="block truncate font-reading text-sm italic">“{item.text}”</span>
                  <span className="block truncate text-xs text-contrast/55">
                    {item.bookTitle}
                    {item.location && ` · ${item.location}`}
                  </span>
                </span>
                <span className="flex">
                  <button
                    type="button"
                    onClick={() => move(index, -1)}
                    disabled={index === 0 || isPending}
                    aria-label={`Subir a anotação de ${item.bookTitle}`}
                    className={ICON_BUTTON}
                  >
                    <ArrowUp size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(index, 1)}
                    disabled={index === list.length - 1 || isPending}
                    aria-label={`Descer a anotação de ${item.bookTitle}`}
                    className={ICON_BUTTON}
                  >
                    <ArrowDown size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    disabled={isPending}
                    aria-label={`Tirar a anotação de ${item.bookTitle} do destaque`}
                    className={`${ICON_BUTTON} hover:text-danger`}
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </span>
              </li>
            ))}
          </ol>
        )}

        {error && (
          <p role="alert" className="mt-2 text-xs text-danger">
            {error}
          </p>
        )}
      </div>

      <ModalFooter className="justify-end">
        <ModalCancelButton>Fechar</ModalCancelButton>
      </ModalFooter>
    </Modal>
  );
}

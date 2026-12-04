"use client";

import { ArrowDown, ArrowUp, ListOrdered, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { resetHomeSections, saveHomeSections } from "@/app/(main)/actions";
import {
  HOME_SECTION_IDS,
  HOME_SECTION_INFO,
  type HomeSectionId,
} from "@/lib/homeSections";

/* Botão "Editar seções" e a janela de arrumar as seções da home. */
export default function HomeSectionsEditor({ sections }: { sections: HomeSectionId[] }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="btn-shelf text-contrast ring-1 ring-inset ring-contrast/30 hover:bg-contrast/10"
      >
        <ListOrdered size={16} aria-hidden="true" />
        Editar seções
      </button>

      {isOpen && <SectionsDialog initial={sections} onClose={() => setIsOpen(false)} />}
    </>
  );
}

function SectionsDialog({ initial, onClose }: { initial: HomeSectionId[]; onClose: () => void }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState<HomeSectionId[]>(initial);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const available = HOME_SECTION_IDS.filter((id) => !draft.includes(id));

  function move(index: number, direction: -1 | 1) {
    setDraft((current) => {
      const next = [...current];
      const target = index + direction;

      [next[index], next[target]] = [next[target], next[index]];

      return next;
    });
  }

  function run(action: () => Promise<void>) {
    setError(null);

    startTransition(async () => {
      try {
        await action();
        onClose();
        router.refresh();
      } catch {
        setError("Não foi possível salvar. Tente de novo.");
      }
    });
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label="Editar seções"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="m-auto w-[min(48rem,calc(100vw-2rem))] bg-primary p-0 text-contrast shadow-[8px_8px_0_var(--color-shadow)] backdrop:bg-scrim"
    >
      <div className="flex max-h-[90dvh] flex-col">
        <div className="flex items-start justify-between gap-3 border-b border-contrast/10 px-4 py-3 sm:px-5">
          <div>
            <h2 className="title-shelf text-2xl">Editar seções</h2>
            <p className="mt-1 text-xs text-contrast/60">
              As faixas largas no fim da página. Vale só para este aparelho.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="flex size-10 shrink-0 cursor-pointer items-center justify-center text-contrast/70 transition-colors hover:bg-contrast/10 hover:text-contrast"
          >
            <X size={18} />
          </button>
        </div>

        <div className="grid min-h-0 gap-6 overflow-y-auto px-4 py-5 sm:grid-cols-2 sm:px-5">
          <section className="flex flex-col gap-2">
            <h3 className="text-xs font-medium uppercase tracking-widest text-contrast/55">
              Na página, nesta ordem
            </h3>

            {draft.length === 0 && (
              <p className="py-4 text-sm text-contrast/55">Nenhuma seção. Adicione pelo catálogo.</p>
            )}

            <ol className="flex flex-col gap-2">
              {draft.map((id, index) => (
                <li key={id} className="flex items-center gap-2 bg-darkest py-2 pl-3 pr-1">
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">
                    {HOME_SECTION_INFO[id].label}
                  </span>

                  <button
                    type="button"
                    onClick={() => move(index, -1)}
                    disabled={index === 0}
                    aria-label={`Subir ${HOME_SECTION_INFO[id].label}`}
                    className="flex size-9 cursor-pointer items-center justify-center text-contrast/60 hover:bg-contrast/10 hover:text-contrast disabled:cursor-default disabled:opacity-25 disabled:hover:bg-transparent"
                  >
                    <ArrowUp size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(index, 1)}
                    disabled={index === draft.length - 1}
                    aria-label={`Descer ${HOME_SECTION_INFO[id].label}`}
                    className="flex size-9 cursor-pointer items-center justify-center text-contrast/60 hover:bg-contrast/10 hover:text-contrast disabled:cursor-default disabled:opacity-25 disabled:hover:bg-transparent"
                  >
                    <ArrowDown size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraft((current) => current.filter((item) => item !== id))}
                    aria-label={`Tirar ${HOME_SECTION_INFO[id].label}`}
                    className="flex size-9 cursor-pointer items-center justify-center text-contrast/60 hover:bg-contrast/10 hover:text-contrast"
                  >
                    <X size={16} />
                  </button>
                </li>
              ))}
            </ol>
          </section>

          <section className="flex flex-col gap-2">
            <h3 className="text-xs font-medium uppercase tracking-widest text-contrast/55">
              Catálogo de seções
            </h3>

            <ul className="flex flex-col gap-2">
              {HOME_SECTION_IDS.map((id) => {
                const isOnPage = !available.includes(id);

                return (
                  <li key={id} className="flex items-start gap-3 border border-contrast/10 bg-darkest/60 p-3">
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{HOME_SECTION_INFO[id].label}</span>
                      <span className="block text-xs text-contrast/55">
                        {HOME_SECTION_INFO[id].description}
                      </span>
                    </span>

                    {isOnPage ? (
                      <span className="shrink-0 bg-interaction px-2 py-1 text-[11px] text-primary">Na página</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDraft((current) => [...current, id])}
                        className="flex shrink-0 cursor-pointer items-center gap-1 bg-contrast/10 px-2 py-1 text-xs hover:bg-contrast/20"
                      >
                        <Plus size={14} aria-hidden="true" />
                        Adicionar
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        {error && <p className="px-4 pb-2 text-sm text-danger sm:px-5">{error}</p>}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-contrast/10 px-4 py-3 sm:px-5">
          <button
            type="button"
            disabled={isPending}
            onClick={() => run(resetHomeSections)}
            className="cursor-pointer text-sm text-contrast/60 hover:text-contrast disabled:cursor-wait"
          >
            Restaurar padrão
          </button>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-shelf text-contrast ring-2 ring-inset ring-secondary hover:bg-secondary"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={() => run(() => saveHomeSections(draft))}
              className="btn-shelf bg-danger text-primary hover:bg-contrast disabled:cursor-wait disabled:opacity-60"
            >
              {isPending ? "Salvando…" : "Salvar"}
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}

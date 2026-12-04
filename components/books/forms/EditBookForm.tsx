"use client";

import { useState, type ReactNode } from "react";

import { BOOK_TABS as TABS, type BookTabId as TabId } from "@/lib/books/labels";
import type {
  ContentType,
  FileFormat,
  ReadingStatus,
} from "@/generated/prisma/enums";
import { fieldClass as stylePattern } from "@/components/common/fieldStyles";
import BookDetailsFields from "./BookDetailsFields";
import BookTabList from "./BookTabList";
import EditBookHeader from "./EditBookHeader";
import SaveStatus from "./SaveStatus";
import { useBookAutoSave } from "./useBookAutoSave";

/*
 * Página do livro em abas: cabeçalho (capa, título, autor, resumo e
 * status) e as abas Leitura / Detalhes / Notas.
 *
 * Tudo fica num único <form> com salvamento automático; as abas só
 * escondem os painéis (`hidden`), então todos os campos continuam no
 * FormData. A aba Leitura recebe o conteúdo pronto em `readingPanel`
 * (sem <form> próprio, já que formulários não podem ser aninhados) e
 * seus campos não têm `name`, então não entram no salvamento daqui.
 */

type EditBookFormProps = {
  book: {
    id: number;
    title: string;
    creator: string | null;
    type: ContentType;
    seriesId: number | null;
    byChapters: boolean;
    format: FileFormat | null;
    status: ReadingStatus;
    rating: number | null;
    notes: string | null;
    coverUrl: string | null;
    filePath: string | null;
    fileSize: number | null;
    readUrl: string | null;
  };
  readingPanel: ReactNode;
  initialTab?: TabId;
  /* Prateleiras do livro (BookShelves), embaixo do autor e do status. */
  shelvesSlot?: ReactNode;
};

export default function EditBookForm({
  book,
  readingPanel,
  initialTab = "reading",
  shelvesSlot,
}: EditBookFormProps) {
  const [tab, setTabState] = useState<TabId>(initialTab);
  /* Livro sem capa: o arquivo adicionado ou trocado aqui dá a capa. */
  const { save, saveState, saveMessage } = useBookAutoSave({ coverFromFile: !book.coverUrl });

  /*
   * Troca a aba e grava em `?aba=` (sem nova navegação), para o recarregar
   * e o voltar do navegador abrirem na mesma aba.
   */
  function setTab(next: TabId) {
    setTabState(next);

    const url = new URL(window.location.href);
    url.searchParams.set(
      "aba",
      TABS.find((item) => item.id === next)?.param ?? "leitura",
    );
    window.history.replaceState(null, "", url);
  }

  const saveStatus = <SaveStatus state={saveState} message={saveMessage} />;

  return (
    <form
      onSubmit={(e) => {
        /* Enter em um campo salva pelo mesmo caminho do salvamento automático. */
        e.preventDefault();
        save(e.currentTarget);
      }}
      onBlur={(e) => {
        const target = e.target as unknown as HTMLInputElement;

        /*
         * Campos de texto salvam ao perder o foco. Escolhas (radios),
         * nota e arquivos salvam no onChange. Campos sem `name` (registro
         * de leitura) não fazem parte deste formulário, salvo os marcados
         * com `data-autosave` (o autor, que manda o valor num campo escondido).
         */
        if (
          (target.name || target.dataset.autosave !== undefined) &&
          ((target.tagName === "INPUT" &&
            target.type !== "file" &&
            target.type !== "radio") ||
            target.tagName === "TEXTAREA")
        ) {
          save(e.currentTarget);
        }
      }}
      className="flex w-full flex-col gap-8"
    >
      <input type="hidden" name="id" value={book.id} />

      <EditBookHeader
        book={book}
        onCoverSelected={(input) => save(input.form)}
        shelvesSlot={shelvesSlot}
      />

      {/* Detalhes e Notas mostram o estado embaixo; na Leitura, só ao salvar o cabeçalho. */}
      {tab === "reading" && saveState !== "idle" && saveStatus}

      <BookTabList tab={tab} onChange={setTab} />

      <div
        role="tabpanel"
        id="panel-reading"
        aria-labelledby="tab-reading"
        hidden={tab !== "reading"}
      >
        {readingPanel}
      </div>

      <div
        role="tabpanel"
        id="panel-details"
        aria-labelledby="tab-details"
        hidden={tab !== "details"}
        className="mx-auto w-full max-w-3xl"
      >
        <div className="flex flex-col gap-6 text-sm font-medium text-contrast">
          <BookDetailsFields book={book} save={save} />
          {saveStatus}
        </div>
      </div>

      <div
        role="tabpanel"
        id="panel-notes"
        aria-labelledby="tab-notes"
        hidden={tab !== "notes"}
        className="mx-auto w-full max-w-3xl"
      >
        <div className="flex flex-col gap-3 text-sm font-medium text-contrast">
          <label htmlFor="notes" className="sr-only">
            Notas
          </label>

          <textarea
            id="notes"
            name="notes"
            defaultValue={book.notes ?? ""}
            rows={12}
            placeholder="Impressões, trechos marcantes, lembretes..."
            className={`${stylePattern} resize-y align-top font-reading text-lg italic`}
          />

          {saveStatus}
        </div>
      </div>
    </form>
  );
}

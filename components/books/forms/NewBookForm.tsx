"use client";

import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { Star } from "lucide-react";
import { useEffect, useState } from "react";

import { createBook, getMyStorageUsage } from "@/app/(main)/library/actions";
import BackButton from "@/components/common/BackButton";
import { SubmitButton } from "@/components/common/SubmitButton";
import { fieldClass, labelClass } from "@/components/common/fieldStyles";
import StorageMeter from "@/components/library/StorageMeter";
import ShelfPickerField from "@/components/shelves/ShelfPickerField";
import { ContentType, ReadingStatus } from "@/generated/prisma/enums";
import {
  MAX_PAGE_COUNT,
  parsePageCount,
  statusColor,
  statusLabel,
  statusOptions,
  typeOptions,
} from "@/lib/books/labels";
import type { SpineBook } from "@/lib/books/spine";
import { prepareBookFormData, UploadError } from "@/lib/books/clientUpload";

import BookSearchStart from "./BookSearchStart";
import InputBookCover from "./InputBookCover";
import InputBookFile from "./InputBookFile";
import OpenLibrarySearch from "./OpenLibrarySearch";
import ShelfPreview from "./ShelfPreview";
import { openLibraryCoverUrl, type OpenLibraryBook } from "./useOpenLibrarySearch";

type BookForm = {
  title: string;
  creator: string;
  type: ContentType;
  pageCount: string;
  status: ReadingStatus;
  rating: number;
  notes: string;
  coverUrl: string;
};

const RATINGS = [1, 2, 3, 4, 5];

const choiceClass =
  "inline-flex h-10 cursor-pointer items-center gap-2 px-4 text-sm font-normal text-contrast/80 ring-1 ring-inset ring-contrast/20 transition-colors hover:text-contrast hover:ring-contrast/40 has-checked:bg-contrast has-checked:text-primary has-checked:ring-contrast has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-interaction";

/*
 * Cadastro de livro. Começa pela busca no Open Library ("Que livro
 * chegou?"); escolher um resultado ou "preencher à mão" abre a ficha em
 * seções, com a prévia do livro na prateleira (embaixo da capa) entre os
 * da pessoa.
 */
export default function NewBookForm({ neighbors }: { neighbors: SpineBook[] }) {
  const [stage, setStage] = useState<"search" | "form">("search");
  const [book, setBook] = useState<BookForm>({
    title: "",
    creator: "",
    type: ContentType.BOOK,
    pageCount: "",
    status: ReadingStatus.WANT_TO_READ,
    rating: 0,
    notes: "",
    coverUrl: "",
  });

  function handleBookSelect(selectedBook: OpenLibraryBook) {
    setBook((current) => ({
      ...current,
      title: selectedBook.title,
      creator: selectedBook.author_name?.[0] ?? "",
      type: ContentType.BOOK,
      /* Mediana das edições no Open Library: só uma sugestão, editável. */
      pageCount: selectedBook.number_of_pages_median
        ? String(selectedBook.number_of_pages_median)
        : current.pageCount,
      coverUrl: selectedBook.cover_i ? openLibraryCoverUrl(selectedBook.cover_i, "L") : "",
    }));
    setStage("form");
  }

  function handleManual(query: string) {
    setBook((current) => ({ ...current, title: query }));
    setStage("form");
  }

  /* Espaço usado e limite, mostrados junto do campo de arquivo. */
  const [storage, setStorage] = useState<Awaited<
    ReturnType<typeof getMyStorageUsage>
  > | null>(null);

  useEffect(() => {
    getMyStorageUsage()
      .then(setStorage)
      .catch(() => setStorage(null));
  }, []);

  const [submitError, setSubmitError] = useState("");
  const [uploadStatus, setUploadStatus] = useState("");

  /*
   * O arquivo do livro vai direto do navegador para o storage;
   * a action recebe só o caminho dele.
   */
  async function handleSubmit(formData: FormData) {
    setSubmitError("");
    setUploadStatus("");

    try {
      await createBook(await prepareBookFormData(formData, setUploadStatus));
    } catch (error) {
      unstable_rethrow(error);

      setSubmitError(
        error instanceof UploadError
          ? error.message
          : "Não foi possível adicionar o livro. Tente de novo.",
      );
      setUploadStatus("");
    }
  }

  function updateField<K extends keyof BookForm>(field: K, value: BookForm[K]) {
    setBook((current) => ({
      ...current,
      [field]: value,
    }));
  }

  if (stage === "search") {
    return (
      <div className="mx-auto max-w-7xl px-4 pb-24 pt-32 sm:px-6 lg:px-10">
        <BackButton />

        <BookSearchStart onSelect={handleBookSelect} onManual={handleManual} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pt-32 sm:px-6 lg:px-10">
      <BackButton />

      {/*
        * Celular: a busca aberta quebra para uma linha própria, com a
        * largura toda (ao lado do título ela ficaria espremida).
        */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <h1 className="title-shelf min-w-0 text-5xl text-contrast max-sm:flex-1 max-sm:basis-0 sm:text-6xl">
          Colocar na estante
        </h1>

        <OpenLibrarySearch onSelect={handleBookSelect} />
      </div>

      <form action={handleSubmit}>
        <div className="grid grid-cols-1 gap-10 md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] md:gap-16 lg:gap-20">
          <div className="flex flex-col gap-4">
            <div className="relative mx-auto flex aspect-[3/4] w-full max-w-64 md:max-w-none">
              <InputBookCover src={book.coverUrl || undefined} alt={`Capa de ${book.title}`} />
            </div>

            <InputBookFile label="Juntar o arquivo (opcional)" />

            {storage && <StorageMeter used={storage.used} limit={storage.limit} />}

            <p className="text-xs text-contrast/55">
              Vai ler em outro lugar? Cadastre sem arquivo e registre as páginas lidas na página do
              livro.
            </p>

            <ShelfPreview
              draft={{
                title: book.title,
                creator: book.creator,
                type: book.type,
                status: book.status,
                pageCount: parsePageCount(book.pageCount),
              }}
              neighbors={neighbors}
            />
          </div>

          <div className="flex min-w-0 flex-col gap-10 text-sm font-medium text-contrast">
            <FormSection number="01" title="O livro">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col">
                  <label htmlFor="title" className={labelClass}>Título</label>

                  <input
                    type="text"
                    id="title"
                    name="title"
                    required
                    value={book.title}
                    onChange={(e) => updateField("title", e.target.value)}
                    className={fieldClass}
                  />
                </div>

                <div className="flex flex-col">
                  <label htmlFor="creator" className={labelClass}>Autor</label>

                  <input
                    type="text"
                    id="creator"
                    name="creator"
                    required
                    value={book.creator}
                    onChange={(e) => updateField("creator", e.target.value)}
                    className={fieldClass}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
                <fieldset className="flex flex-col">
                  <legend className={labelClass}>Tipo</legend>

                  <div className="flex flex-wrap gap-2">
                    {typeOptions.map((type) => (
                      <label key={type.value} className={choiceClass}>
                        <input
                          type="radio"
                          name="type"
                          value={type.value}
                          checked={book.type === type.value}
                          onChange={() => updateField("type", type.value)}
                          className="sr-only"
                        />
                        {type.label}
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div className="flex flex-col">
                  <label htmlFor="pageCount" className={labelClass}>Páginas</label>

                  <input
                    type="number"
                    id="pageCount"
                    name="pageCount"
                    min="1"
                    max={MAX_PAGE_COUNT}
                    inputMode="numeric"
                    placeholder="Opcional"
                    value={book.pageCount}
                    onChange={(e) => updateField("pageCount", e.target.value)}
                    className={`${fieldClass} h-10 w-32 text-center`}
                  />
                </div>
              </div>
            </FormSection>

            <FormSection number="02" title="Sua leitura">
              <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
                <fieldset className="flex flex-col">
                  <legend className={labelClass}>Status</legend>

                  <div className="flex flex-wrap gap-2">
                    {statusOptions.map((status) => (
                      <label key={status} className={choiceClass}>
                        <input
                          type="radio"
                          name="status"
                          value={status}
                          checked={book.status === status}
                          onChange={() => updateField("status", status)}
                          className="sr-only"
                        />
                        <span aria-hidden="true" className={`size-2 ${statusColor[status]}`} />
                        {statusLabel[status]}
                      </label>
                    ))}
                  </div>
                </fieldset>

                <fieldset className="flex flex-col">
                  <legend className={labelClass}>Nota</legend>

                  <input type="hidden" name="rating" value={book.rating} />

                  {/* Tocar na estrela marcada tira a nota. */}
                  <div className="flex">
                    {RATINGS.map((value) => {
                      const isOn = value <= book.rating;

                      return (
                        <button
                          key={value}
                          type="button"
                          aria-label={`${value} ${value === 1 ? "estrela" : "estrelas"}`}
                          aria-pressed={book.rating === value}
                          onClick={() => updateField("rating", book.rating === value ? 0 : value)}
                          className={`flex size-10 cursor-pointer items-center justify-center transition-colors ${
                            isOn ? "text-danger" : "text-contrast/30 hover:text-contrast/60"
                          }`}
                        >
                          <Star size={22} fill={isOn ? "currentColor" : "none"} aria-hidden="true" />
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              </div>
            </FormSection>

            <FormSection number="03" title="Organização">
              <ShelfPickerField />

              <label className="flex cursor-pointer items-start gap-3 text-sm text-contrast">
                <input type="checkbox" name="isPrivate" className="mt-0.5 size-4 cursor-pointer accent-interaction" />
                <span>
                  <span className="block font-medium">Livro privado</span>
                  <span className="block text-xs font-normal text-contrast/60">
                    Só você vê: fica fora do seu perfil e da sua atividade para os outros.
                  </span>
                </span>
              </label>
            </FormSection>

            <FormSection number="04" title="Notas">
              <textarea
                id="notes"
                name="notes"
                aria-label="Notas"
                rows={5}
                value={book.notes}
                onChange={(e) => updateField("notes", e.target.value)}
                placeholder="Impressões, trechos marcantes, lembretes..."
                className={`${fieldClass} resize-y align-top font-reading text-lg font-normal italic`}
              />
            </FormSection>

            <input type="hidden" name="coverUrl" value={book.coverUrl} />
          </div>
        </div>

        {/* Barra fixa no pé da tela: o botão fica sempre à mão. */}
        <div className="sticky bottom-0 z-10 -mx-4 mt-12 flex flex-wrap items-center justify-end gap-x-6 gap-y-2 bg-primary px-4 py-4 shadow-[0_-6px_0_rgb(0_0_0/0.25)] sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
          {submitError ? (
            <p role="alert" className="mr-auto text-sm text-danger">
              {submitError}
            </p>
          ) : (
            <p className="mr-auto hidden text-xs text-contrast/60 sm:block">
              Título e autor são obrigatórios; o resto pode ficar para depois.
            </p>
          )}

          <Link href="/library" className="text-sm text-contrast/70 transition-colors hover:text-contrast">
            Cancelar
          </Link>

          <SubmitButton pendingLabel={uploadStatus || "Enviando..."} className="h-12 px-7">
            Colocar na estante
          </SubmitButton>
        </div>
      </form>
    </div>
  );
}

function FormSection({
  number,
  title,
  children,
}: {
  number: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-5">
      <h2 className="title-shelf flex items-baseline gap-3 text-3xl text-contrast">
        <span className="font-sans text-sm font-medium tracking-widest text-danger">{number}</span>
        {title}
      </h2>

      {children}
    </section>
  );
}

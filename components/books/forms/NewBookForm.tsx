"use client";

import { unstable_rethrow } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { createBook, getMyStorageUsage } from "@/app/(main)/library/actions";
import BackButton from "@/components/common/BackButton";
import { SubmitButton } from "@/components/common/SubmitButton";
import { fieldClass, labelClass } from "@/components/common/fieldStyles";
import StorageMeter from "@/components/library/StorageMeter";
import SeriesPickerField from "@/components/series/SeriesPickerField";
import ShelfPickerField from "@/components/shelves/ShelfPickerField";
import { ContentType, ReadingStatus } from "@/generated/prisma/enums";
import {
  MAX_PAGE_COUNT,
  parsePageCount,
  statusChoices,
  typeOptions,
} from "@/lib/books/labels";
import type { SpineBook } from "@/lib/books/spine";
import type { WorkPrefill } from "@/lib/works/prefill";
import { prepareBookFormData, UploadError } from "@/lib/books/clientUpload";
import { extractFileCover } from "@/lib/books/fileCover";
import { getSelectableFileExtension } from "@/lib/books/files";

import AddModeTabs from "./AddModeTabs";
import BookSearchStart from "./BookSearchStart";
import ChoiceChips from "./ChoiceChips";
import { defaultByChapters, supportsChapters, TRACK_BY_OPTIONS } from "@/lib/chapters/rules";
import InputBookCover from "./InputBookCover";
import InputBookFile from "./InputBookFile";
import ReadUrlField from "./ReadUrlField";
import type { CatalogResult } from "@/lib/search/rules";

import CatalogSearch from "./CatalogSearch";
import FormActionBar from "./FormActionBar";
import FormSection from "./FormSection";
import RatingStars from "./RatingStars";
import CreatorsField from "./CreatorsField";
import ShelfPreview from "./ShelfPreview";

type BookForm = {
  title: string;
  creator: string;
  type: ContentType;
  pageCount: string;
  status: ReadingStatus;
  notes: string;
  coverUrl: string;
  /* Obra escolhida na busca (liga o livro à obra do Explorar). */
  sourceKey: string;
};


/*
 * Cadastro de livro. Começa pela busca nos catálogos (BookSearchStart,
 * com o tipo escolhendo a fonte); escolher um resultado ou "preencher à mão" abre a ficha em
 * seções, com a prévia do livro na prateleira (embaixo da capa) entre os
 * da pessoa. Com `prefill` ("Colocar na estante" no Explorar), a ficha já
 * abre preenchida, ligada à obra (`workId`) e, se for volume de uma série
 * que a pessoa tem, nela e no número certo.
 */
export default function NewBookForm({ neighbors, prefill }: { neighbors: SpineBook[]; prefill?: WorkPrefill | null }) {
  const [stage, setStage] = useState<"search" | "form">(prefill ? "form" : "search");
  const [book, setBook] = useState<BookForm>({
    title: prefill?.title ?? "",
    creator: prefill?.creator ?? "",
    type: prefill?.type ?? ContentType.BOOK,
    pageCount: "",
    status: ReadingStatus.WANT_TO_READ,
    notes: "",
    coverUrl: prefill?.coverUrl ?? "",
    sourceKey: prefill?.sourceKey ?? "",
  });

  /* Resultado da busca: preenche a ficha (as páginas são só sugestão, editáveis). */
  function handleBookSelect(result: CatalogResult, type?: ContentType) {
    setBook((current) => ({
      ...current,
      title: result.title,
      creator: result.creator ?? "",
      type: type ?? current.type,
      pageCount: result.pageCount ? String(result.pageCount) : current.pageCount,
      coverUrl: result.coverUrl ?? "",
      sourceKey: result.sourceKey ?? "",
    }));
    setStage("form");
  }

  function handleManual(query: string, type: ContentType) {
    setBook((current) => ({ ...current, title: query, type, sourceKey: "" }));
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

  /* Tipo da série escolhida em "Organização": trava o tipo do livro. */
  const [seriesType, setSeriesType] = useState<ContentType | null>(null);

  /*
   * Capa tirada do arquivo escolhido (lib/books/fileCover.ts). Só vale
   * sem capa do catálogo e sem uma escolhida à mão; o contador descarta
   * a leitura de um arquivo que já foi trocado por outro. CBR não abre
   * aqui: a capa sai do CBZ convertido, no envio (prepareBookFormData).
   */
  const [fileCover, setFileCover] = useState<{ file: File; url: string } | null>(null);
  const [readingCover, setReadingCover] = useState(false);
  const [ownCover, setOwnCover] = useState(false);
  const [cbrSelected, setCbrSelected] = useState(false);
  const coverRequest = useRef(0);

  useEffect(() => () => {
    if (fileCover) URL.revokeObjectURL(fileCover.url);
  }, [fileCover]);

  async function handleBookFile(input: HTMLInputElement) {
    const file = input.files?.[0];
    const request = ++coverRequest.current;

    setFileCover(null);
    setReadingCover(false);

    const isCbr = file ? getSelectableFileExtension(file.name) === "cbr" : false;

    setCbrSelected(isCbr);
    if (!file || isCbr) return;

    setReadingCover(true);
    const cover = await extractFileCover(file);

    if (request !== coverRequest.current) return;

    setReadingCover(false);
    setFileCover(cover ? { file: cover, url: URL.createObjectURL(cover) } : null);
  }

  const usesFileCover = Boolean(fileCover) && !book.coverUrl && !ownCover;
  const cbrCover = cbrSelected && !book.coverUrl && !ownCover;

  const [submitError, setSubmitError] = useState("");
  const [uploadStatus, setUploadStatus] = useState("");

  /*
   * O arquivo do livro vai direto do navegador para o storage;
   * a action recebe só o caminho dele.
   */
  async function handleSubmit(formData: FormData) {
    setSubmitError("");
    setUploadStatus("");

    const chosenCover = formData.get("cover");

    if (usesFileCover && fileCover && !(chosenCover instanceof File && chosenCover.size > 0)) {
      formData.set("cover", fileCover.file);
    }

    try {
      const result = await createBook(
        await prepareBookFormData(formData, setUploadStatus, { coverFromFile: cbrCover }),
      );

      if (result?.error) {
        setSubmitError(result.error);
        setUploadStatus("");
      }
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
        <div className="flex flex-wrap items-start justify-between gap-x-4">
          <BackButton />
          <AddModeTabs current="obra" />
        </div>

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

        <CatalogSearch onSelect={(result) => handleBookSelect(result)} type={book.type} />
      </div>

      <form action={handleSubmit}>
        <div className="grid grid-cols-1 gap-10 md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] md:gap-16 lg:gap-20">
          <div className="flex flex-col gap-4">
            <div className="relative mx-auto flex aspect-[7/10] w-full max-w-64 md:max-w-none">
              <InputBookCover
                src={book.coverUrl || (usesFileCover ? fileCover?.url : undefined)}
                alt={`Capa de ${book.title}`}
                onFileSelected={() => setOwnCover(true)}
              />
            </div>

            {!book.coverUrl && !ownCover && (readingCover || usesFileCover || cbrCover) && (
              <p className="-mt-2 text-center text-xs text-contrast/55">
                {readingCover
                  ? "Procurando a capa no arquivo..."
                  : cbrCover
                    ? "A capa sai da primeira página do arquivo, ao enviar."
                    : "Capa tirada do arquivo; clique nela para trocar."}
              </p>
            )}

            <InputBookFile label="Juntar o arquivo (opcional)" onFileSelected={handleBookFile} />

            {storage && <StorageMeter used={storage.used} limit={storage.limit} />}

            <p className="text-xs text-contrast/55">
              Vai ler em outro lugar? Cadastre sem arquivo e registre as páginas lidas na página do
              livro.
            </p>

            <ReadUrlField />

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
            <FormSection title="O livro">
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

                <CreatorsField
                  id="creator"
                  required
                  value={book.creator}
                  onChange={(value) => updateField("creator", value)}
                />
              </div>

              <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
                <ChoiceChips
                  legend="Tipo"
                  name="type"
                  options={typeOptions}
                  value={book.type}
                  onChange={(value) => updateField("type", value)}
                  disabled={seriesType !== null}
                  note={seriesType ? "Segue o tipo da série escolhida." : undefined}
                />

                {/* Mangá/webtoon fora de série: volumes (como um livro) ou capítulos semanais. */}
                {supportsChapters(book.type) && seriesType === null && (
                  <ChoiceChips
                    key={book.type}
                    legend="Acompanhar por"
                    name="trackBy"
                    options={TRACK_BY_OPTIONS}
                    defaultValue={defaultByChapters(book.type) ? "chapters" : "volumes"}
                  />
                )}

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

            <FormSection title="Sua leitura">
              <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
                <ChoiceChips
                  legend="Status"
                  name="status"
                  options={statusChoices}
                  value={book.status}
                  onChange={(value) => updateField("status", value)}
                />

                <RatingStars />
              </div>
            </FormSection>

            <FormSection title="Organização">
              <ShelfPickerField />

              <SeriesPickerField
                title={book.title}
                creator={book.creator}
                initial={prefill?.seriesSlot ?? null}
                onSeriesTypeChange={(type) => {
                  setSeriesType(type);
                  if (type) updateField("type", type);
                }}
              />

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

            <FormSection title="Notas">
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
            <input type="hidden" name="sourceKey" value={book.sourceKey} />
            {prefill && <input type="hidden" name="workId" value={prefill.workId} />}
          </div>
        </div>

        <FormActionBar
          error={submitError}
          hint="Título e autor são obrigatórios; o resto pode ficar para depois."
          cancelHref="/library"
        >
          <SubmitButton pendingLabel={uploadStatus || "Enviando..."} className="h-12 px-7">
            Colocar na estante
          </SubmitButton>
        </FormActionBar>
      </form>
    </div>
  );
}

import Link from "next/link";
import { BookOpen, ExternalLink } from "lucide-react";
import { prisma } from "@/lib/services/prisma";
import { notFound } from "next/navigation";
import { deleteBookAndRedirect } from "./actions";
import BackButton from "@/components/common/BackButton";
import ConfirmSubmitButton from "@/components/common/ConfirmSubmitButton";
import ProgressBar from "@/components/books/ProgressBar";
import { bookTabFromParam } from "@/lib/books/labels";
import { readUrlLabel } from "@/lib/books/readUrl";
import { getSpineLook } from "@/lib/books/spine";
import EditBookForm from "@/components/books/forms/EditBookForm";
import SpineColorPicker from "@/components/books/SpineColorPicker";
import LogReadingForm from "@/components/books/forms/LogReadingForm";
import { requireApprovedUser } from "@/lib/auth/session";
import { parseBookId } from "@/lib/books/utils";
import { getBatchNavigation, getNextVolume } from "@/lib/series/server";
import SeriesBatchBar from "@/components/books/SeriesBatchBar";
import BookSeriesField from "@/components/series/BookSeriesField";
import NextVolumeCard from "@/components/series/NextVolumeCard";
import SessionToggle from "@/components/reading-session/SessionToggle";
import ChapterLogForm from "@/components/chapters/ChapterLogForm";
import ChapterReleasePanel from "@/components/chapters/ChapterReleasePanel";
import { chapterFromLocator, estimateLatestChapter, tracksChapters } from "@/lib/chapters/rules";

import BookShelves from "@/components/shelves/BookShelves";
import BookPrivacyToggle from "@/components/books/BookPrivacyToggle";
import OfflineDownloadButton from "@/components/offline/OfflineDownloadButton";
import { getBookShelfIds, getUserShelves } from "@/lib/shelves/server";

export default async function BookDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    aba?: string | string[];
    prateleiras?: string;
    serie?: string;
    lote?: string;
    volumes?: string;
    de?: string;
    ate?: string;
  }>;
}) {
  const { id: userId } = await requireApprovedUser();
  const id = parseBookId((await params).id);
  const query = await searchParams;
  const initialTab = bookTabFromParam(query.aba);

  if (id === null) {
    notFound();
  }

  /* Livro de outra pessoa responde 404, como se não existisse. */
  const [book, shelves, bookShelfIds, batchNav] = await Promise.all([
    prisma.book.findFirst({
      where: { id, userId },
      include: {
        progress: true,
        series: { select: { id: true, name: true, spineColor: true } },
        notes: {
          select: { id: true, text: true, location: true, featuredPosition: true, createdAt: true, updatedAt: true },
          orderBy: { createdAt: "desc" },
        },
      },
    }),
    getUserShelves(userId),
    getBookShelfIds(userId, id),
    /* Edição em sequência depois do cadastro de uma série (?lote=). */
    query.lote ? getBatchNavigation(userId, id, query) : null,
  ]);

  if (!book) {
    notFound();
  }

  const nextVolume =
    book.status === "READ" && book.seriesId ? await getNextVolume(userId, book.id) : null;

  /*
   * Aba Leitura: no modo capítulo (mangá/webtoon lido semana a semana),
   * o marcador de capítulo e a publicação; sem arquivo, o livro é lido fora
   * do site e o progresso é anotado à mão; com arquivo, vem do leitor.
   */
  const latestEstimate = estimateLatestChapter(book);

  /*
   * Sem arquivo, o livro é lido fora: o link de onde (aba nova) e a
   * sessão, de onde vem o tempo da sequência, lado a lado antes do
   * registro. No modo capítulo, na coluna dele, à esquerda; no registro
   * de páginas, centralizado como ele.
   */
  const centerOutside = !tracksChapters(book);
  const readOutside = book.filePath ? null : (
    <div className="flex flex-col gap-2.5">
      <div className={`flex flex-wrap items-start gap-3 ${centerOutside ? "justify-center" : ""}`}>
        {book.readUrl && (
          <a
            href={book.readUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-shelf bg-danger text-primary hover:bg-contrast max-sm:w-full"
          >
            <ExternalLink size={18} aria-hidden="true" />
            {readUrlLabel(book.readUrl)}
          </a>
        )}
        <SessionToggle inRow />
      </div>
      <p className={`text-xs text-contrast/55 ${centerOutside ? "text-center" : ""}`}>
        Lendo fora do site? Ligue o cronômetro para o tempo contar na sua sequência.
      </p>
    </div>
  );

  const fileOrManualPanel = tracksChapters(book) ? (
    <div className="mx-auto grid w-full max-w-4xl gap-8 md:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="flex min-w-0 flex-col gap-8">
        {readOutside}
        <ChapterLogForm
          key={book.progress?.locator ?? "none"}
          bookId={book.id}
          readChapter={chapterFromLocator(book.progress?.locator)}
          latest={latestEstimate}
        />
      </div>
      <ChapterReleasePanel
        key={`${book.releaseStatus}-${book.latestChapter}-${latestEstimate}`}
        bookId={book.id}
        releaseStatus={book.releaseStatus}
        releaseWeekday={book.releaseWeekday}
        latestChapter={book.latestChapter}
        latestChapterAt={book.latestChapterAt}
        latestEstimate={latestEstimate}
      />
    </div>
  ) : book.filePath ? (
    <section
      aria-label="Progresso de leitura"
      className="mx-auto flex w-full max-w-2xl flex-col gap-5 pt-2"
    >
      <ProgressBar
        percentage={book.status === "READ" ? 100 : (book.progress?.percentage ?? 0)}
      />

      <p className="text-sm text-contrast/60">
        O progresso é salvo pelo leitor do site enquanto você lê.
      </p>

      <Link
        href={`/read/${book.id}`}
        className="btn-shelf self-start bg-danger text-primary hover:bg-contrast max-sm:w-full"
      >
        <BookOpen size={18} aria-hidden="true" />
        Continuar lendo
      </Link>

      {book.format && book.format !== "CBR" && <OfflineDownloadButton bookId={book.id} />}
    </section>
  ) : (
    <LogReadingForm
      key={book.status}
      bookId={book.id}
      pageCount={book.pageCount}
      progress={book.progress}
    />
  );

  const manualOutside =
    readOutside && !tracksChapters(book) ? (
      <div className="mx-auto w-full max-w-2xl">{readOutside}</div>
    ) : null;

  const readingPanel =
    nextVolume || manualOutside ? (
      <div className="flex flex-col gap-8">
        {manualOutside}
        {fileOrManualPanel}
        {nextVolume && (
          <NextVolumeCard
            next={nextVolume}
            eyebrow="Próximo da série"
            className="mx-auto w-full max-w-2xl"
          />
        )}
      </div>
    ) : (
      fileOrManualPanel
    );

  return (
    <div className="mx-auto max-w-7xl px-4 py-4 pt-32">
      {batchNav ? <SeriesBatchBar nav={batchNav} /> : <BackButton />}

      {/* key: ao passar de um volume para o outro, os campos recomeçam do livro novo. */}
      <div key={book.id} className="flex flex-col py-4 sm:p-6 md:p-10">
        <EditBookForm
          book={book}
          readingPanel={readingPanel}
          initialTab={initialTab}
          shelvesSlot={
            <>
              <BookSeriesField
                bookId={book.id}
                title={book.title}
                creator={book.creator}
                initialOpen={query.serie === "abrir"}
                current={
                  book.series
                    ? { id: book.series.id, name: book.series.name, volumeNumber: book.volumeNumber }
                    : null
                }
              />
              <BookShelves
                bookId={book.id}
                bookType={book.type}
                shelves={shelves.map(({ id, name, description, color }) => ({ id, name, description, color }))}
                initialShelfIds={bookShelfIds}
                initialOpen={query.prateleiras === "abrir"}
              />
              <BookPrivacyToggle bookId={book.id} initialPrivate={book.isPrivate} />
              {book.series ? (
                <SpineColorPicker
                  target={{ kind: "series", id: book.series.id }}
                  initialColor={book.series.spineColor}
                  autoBackground={getSpineLook(`series-${book.series.id}`, book.type, null).background}
                />
              ) : (
                <SpineColorPicker
                  target={{ kind: "book", id: book.id }}
                  initialColor={book.spineColor}
                  autoBackground={getSpineLook(`book-${book.id}`, book.type, null).background}
                />
              )}
            </>
          }
        />

        <div className="mt-10 border-t-[12px] border-primary pt-6">
          <form action={deleteBookAndRedirect} className="w-full md:w-auto">
            <input type="hidden" name="id" value={book.id} />
            <ConfirmSubmitButton
              message="Excluir livro?"
              detail={`“${book.title}” sai da estante com o arquivo, as notas e o progresso. Não dá para desfazer.`}
              confirmLabel="Excluir"
              className="btn-shelf w-full text-danger ring-1 ring-inset ring-danger/45 hover:bg-danger/10 md:w-auto"
            >
              Excluir livro
            </ConfirmSubmitButton>
          </form>
        </div>
      </div>
    </div>
  );
}

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { DEFAULT_COVER } from "@rainbound/core/books/labels";
import { getReadPages } from "@rainbound/core/reading/pages";

import HomeRainWindow from "./HomeRainWindow";

export type ContinueReadingBook = {
  id: number;
  title: string;
  coverUrl: string | null;
  filePath: string | null;
  progress: {
    percentage: number;
    currentPosition: number;
    totalPositions: number | null;
    locator: string | null;
  } | null;
};

type HeroProps = {
  continueReading: ContinueReadingBook | null;
  timeZone: string;
};

function describeNow(timeZone: string) {
  const now = new Date();
  const hour = Number(
    new Intl.DateTimeFormat("pt-BR", { hour: "numeric", hourCycle: "h23", timeZone }).format(now),
  );
  const greeting =
    hour >= 5 && hour < 12 ? "Bom dia" : hour >= 12 && hour < 18 ? "Boa tarde" : "Boa noite";
  const date = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone,
  }).format(now);

  return { greeting, date };
}

function describeProgress(book: ContinueReadingBook) {
  const progress = book.progress;

  if (!progress || progress.percentage <= 0) {
    return "Ainda não começou";
  }

  const percentage = `${Math.round(progress.percentage)}%`;
  const pages =
    getReadPages(progress) ??
    (book.filePath && progress.totalPositions
      ? { current: progress.currentPosition + 1, total: progress.totalPositions }
      : null);

  if (pages) {
    return `Página ${pages.current} de ${pages.total} · ${percentage}`;
  }

  return `${percentage} lido`;
}

/* Com arquivo, abre o leitor; sem, a aba Leitura (registro manual). */
function continueHref(book: ContinueReadingBook) {
  return book.filePath ? `/read/${book.id}` : `/library/${book.id}?aba=leitura`;
}

/*
 * Coluna da esquerda da home logada: saudação, título, "Continuar" e a
 * janela de chuva. No computador a janela vem em cima; no celular, depois
 * do "Continuar".
 */
export default function Hero({ continueReading, timeZone }: HeroProps) {
  const { greeting, date } = describeNow(timeZone);

  return (
    <div data-tour="home-hero" className="flex flex-col gap-8">
      <div className="order-last lg:order-first">
        <HomeRainWindow fill />
      </div>

      <div className="flex flex-col items-center gap-5 text-center lg:items-start lg:text-left">
        <p className="flex flex-col items-center gap-1 text-xs uppercase tracking-[0.2em] text-danger sm:flex-row sm:gap-3 sm:text-sm sm:tracking-[0.3em] lg:flex-col lg:items-start lg:gap-1">
          <span>{greeting}</span>
          <span aria-hidden="true" className="hidden sm:inline lg:hidden">
            ·
          </span>
          <span>{date}</span>
        </p>

        <h1 className="title-shelf text-[clamp(3.25rem,13vw,4.75rem)] text-contrast lg:text-[4.25rem]">
          Seu cantinho <br /> <span className="text-danger">de leitura</span>
        </h1>

        <p className="max-w-md text-pretty font-reading text-lg italic text-contrast/70">
          Um lugar tranquilo para seus livros, suas anotações e as histórias que você ainda não terminou.
        </p>

        {continueReading ? (
          <ContinueCard book={continueReading} />
        ) : (
          <Link
            href="/library"
            className="btn-shelf h-13 bg-danger px-6 text-primary shadow-hard hover:bg-contrast"
          >
            Abrir a estante
          </Link>
        )}
      </div>
    </div>
  );
}

function ContinueCard({ book }: { book: ContinueReadingBook }) {
  return (
    <Link
      href={continueHref(book)}
      className="group grid w-full max-w-md grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-4 border-l-[6px] border-danger bg-primary py-2.5 pl-2.5 pr-4 text-left transition-colors hover:bg-darkest"
    >
      <span className="relative aspect-[7/10] w-full">
        <Image src={book.coverUrl ?? DEFAULT_COVER} alt="" fill sizes="44px" className="object-cover" />
      </span>

      <span className="min-w-0">
        <span className="block truncate font-medium text-contrast">Continuar {book.title}</span>

        <span className="block truncate text-xs text-contrast/55">{describeProgress(book)}</span>

        <span className="mt-2 block h-0.5 bg-contrast/15">
          <span
            className="block h-full bg-danger bar-grow"
            style={{ width: `${Math.min(book.progress?.percentage ?? 0, 100)}%` }}
          />
        </span>
      </span>

      <ArrowRight
        size={20}
        aria-hidden="true"
        className="text-danger transition-transform group-hover:translate-x-1"
      />
    </Link>
  );
}

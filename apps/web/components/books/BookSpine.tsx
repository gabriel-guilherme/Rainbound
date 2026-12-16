import Link from "next/link";
import type { CSSProperties } from "react";

import { statusLabel } from "@rainbound/core/books/labels";
import type { ReadingStatus } from "@rainbound/db/enums";
import { getLastName, type SpineLook } from "@rainbound/core/books/spine";
import { formatVolumeNumber } from "@rainbound/core/series/rules";
import { formatChapter, newChaptersLabel } from "@rainbound/core/chapters/rules";

import BookQuickLink from "./BookQuickLink";
import SpineRibbonSwap from "./SpineRibbonSwap";
import { formatCreators } from "@rainbound/core/books/creators";

type BookSpineProps = {
  book: {
    title: string;
    creator: string | null;
    status: ReadingStatus;
    percentage: number;
    volumeNumber?: number | null;
    chapter?: number | null;
    newChapters?: number;
  };
  look: SpineLook;
  /* Vira link. */
  href?: string;
  quickView?: { bookId: number; isOwner: boolean };
  /* Vira botão (ex.: selecionar na estante). */
  onSelect?: () => void;
  selected?: boolean;
  /* Acabou de ser desmarcado: fica parado mesmo com o mouse em cima. */
  released?: boolean;
  onPointerLeave?: () => void;
  /* Altura fixa, para prévias. */
  height?: number;
};

/*
 * Lombada de um livro. Sem `href` nem `onSelect`, é só decorativa.
 * Estilos em app/styles/bookcase.css (.spine*).
 */
export default function BookSpine({
  book,
  look,
  href,
  quickView,
  onSelect,
  selected = false,
  released = false,
  onPointerLeave,
  height,
}: BookSpineProps) {
  const showProgress =
    book.status === "READING" || book.status === "ABANDONED";
  const progress = Math.min(Math.max(book.percentage, 0), 100);

  const style = {
    "--spine-w": `${look.width}px`,
    "--spine-h": `${height ?? look.height}px`,
    "--spine-bg": look.background,
    "--spine-fg": look.foreground,
    "--spine-accent": look.accent,
    "--spine-fs": `${look.fontSize}px`,
    "--spine-p": `${progress}%`,
  } as CSSProperties;

  const label = `${book.title}${book.creator ? `, ${formatCreators(book.creator)}` : ""}, ${statusLabel[book.status]}${
    book.newChapters ? `, ${newChaptersLabel(book.newChapters)}` : ""
  }`;

  const content = (
    <>
      <span aria-hidden="true" className="spine-bands" />
      <SpineRibbonSwap status={book.status} />
      <span aria-hidden="true" className="spine-title">
        {book.title}
      </span>
      {/* Modo capítulo: o lido no pé, no lugar do sobrenome, e os novos logo acima. */}
      {book.newChapters ? (
        <span aria-hidden="true" className="spine-new">+{book.newChapters}</span>
      ) : null}
      {book.chapter != null ? (
        <span aria-hidden="true" className="spine-volume">
          {formatChapter(book.chapter)}
        </span>
      ) : book.volumeNumber != null ? (
        <span aria-hidden="true" className="spine-volume">
          {formatVolumeNumber(book.volumeNumber)}
        </span>
      ) : (
        <span aria-hidden="true" className="spine-author">
          {getLastName(book.creator)}
        </span>
      )}
      {showProgress && <span aria-hidden="true" className="spine-progress" />}
    </>
  );

  const shared = {
    className: "spine",
    style,
    "data-tilt": book.status === "ABANDONED",
    "data-selected": selected,
    "data-released": released,
    title: label,
  };

  if (onSelect) {
    return (
      <button
        type="button"
        onClick={onSelect}
        aria-label={label}
        aria-pressed={selected}
        onPointerLeave={onPointerLeave}
        onBlur={onPointerLeave}
        {...shared}
      >
        {content}
      </button>
    );
  }

  if (quickView) {
    return (
      <BookQuickLink {...quickView} aria-label={label} {...shared}>
        {content}
      </BookQuickLink>
    );
  }

  if (href) {
    return (
      <Link href={href} aria-label={label} {...shared}>
        {content}
      </Link>
    );
  }

  return (
    <span
      role="img"
      aria-label={label}
      {...shared}
      className="spine spine-static"
    >
      {content}
    </span>
  );
}

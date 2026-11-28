"use client";

import Link from "next/link";
import { useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";

import BookQuickView from "./BookQuickView";

type BookQuickLinkProps = {
  bookId: number;
  isOwner: boolean;
  className?: string;
  style?: CSSProperties;
  title?: string;
  "aria-label"?: string;
  children: ReactNode;
  [dataAttribute: `data-${string}`]: unknown;
};

/*
 * Livro de widget que abre a janela rápida. Para o dono é um link para a
 * página do livro (Ctrl/Cmd, Shift ou o botão do meio abrem em outra
 * aba); para quem visita o perfil, um botão, já que a página do livro é
 * só do dono.
 */
export default function BookQuickLink({ bookId, isOwner, children, ...rest }: BookQuickLinkProps) {
  const [isOpen, setIsOpen] = useState(false);

  function handleLinkClick(event: MouseEvent<HTMLAnchorElement>) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    event.preventDefault();
    setIsOpen(true);
  }

  return (
    <>
      {isOwner ? (
        <Link href={`/library/${bookId}`} onClick={handleLinkClick} aria-haspopup="dialog" {...rest}>
          {children}
        </Link>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-haspopup="dialog"
          {...rest}
          className={`cursor-pointer text-left ${rest.className ?? ""}`}
        >
          {children}
        </button>
      )}

      {isOpen && <BookQuickView bookId={bookId} isOwner={isOwner} onClose={() => setIsOpen(false)} />}
    </>
  );
}

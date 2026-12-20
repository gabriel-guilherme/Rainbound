import { ArrowRight, Check } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { DEFAULT_COVER } from "@rainbound/core/books/labels";
import { formatVolumeNumber } from "@rainbound/core/series/rules";
import type { NextVolume } from "@rainbound/core/series/server/series";

type NextVolumeCardProps = {
  next: NextVolume;
  /* Linha de cima ("Volume 3 lido", "Próximo da série"). */
  eyebrow: string;
  /* Botões extras ao lado do principal (ex.: "Agora não" no leitor). */
  extraActions?: ReactNode;
  className?: string;
};

function bookHref(book: { id: number; hasFile: boolean }) {
  return book.hasFile ? `/read/${book.id}` : `/library/${book.id}?aba=leitura`;
}

/*
 * Sugestão do próximo volume de uma série (`getNextVolume`): o livro da
 * estante, o espaço vazio para adicionar ou o aviso de série completa/em dia.
 */
export default function NextVolumeCard({ next, eyebrow, extraActions, className = "" }: NextVolumeCardProps) {
  const { series, choice } = next;
  const seriesHref = `/library/series/${series.id}`;

  let picture: ReactNode;
  let title: string;
  let detail: string;
  let action: { href: string; label: string; primary: boolean };

  if (choice.kind === "book") {
    const number = formatVolumeNumber(choice.volumeNumber);

    picture = (
      <Image src={choice.book.coverUrl ?? DEFAULT_COVER} alt="" fill sizes="80px" className="object-cover" />
    );
    title = `Próximo: volume ${number}`;
    detail = choice.book.title;
    action = {
      href: bookHref(choice.book),
      label: `${choice.book.hasFile ? "Ler" : "Abrir"} o volume ${number}`,
      primary: true,
    };
  } else if (choice.kind === "missing") {
    const number = formatVolumeNumber(choice.volumeNumber);

    picture = (
      <span className="flex h-full w-full items-center justify-center border-2 border-dashed border-contrast/25 font-display text-2xl font-extrabold text-contrast/60">
        {number}
      </span>
    );
    title = `Próximo: volume ${number}`;
    detail = `Ainda não está na sua estante · ${series.name}`;
    action = { href: seriesHref, label: `Adicionar o volume ${number}`, primary: false };
  } else {
    picture = (
      <span className="flex h-full w-full items-center justify-center bg-status-read/15 text-status-read">
        <Check size={28} aria-hidden="true" />
      </span>
    );
    title = choice.kind === "complete" ? "Fim da série" : "Em dia com a série";
    detail =
      choice.kind === "complete"
        ? `Não há mais volumes de ${series.name} para ler.`
        : `Quando sair o próximo volume de ${series.name}, adicione na página da série.`;
    action = { href: seriesHref, label: "Ver a série", primary: false };
  }

  return (
    <section
      aria-label="Próximo volume da série"
      className={`grid grid-cols-[64px_minmax(0,1fr)] gap-4 border-t-[6px] border-status-read bg-primary p-4 sm:grid-cols-[80px_minmax(0,1fr)] sm:gap-5 ${className}`}
    >
      <span className="relative aspect-[7/10] w-full self-start">{picture}</span>

      <div className="flex min-w-0 flex-col gap-1">
        <span className="text-xs uppercase tracking-[0.2em] text-status-read">{eyebrow}</span>
        <span className="title-shelf text-2xl leading-tight text-contrast">{title}</span>
        <span className="truncate text-sm text-contrast/65">{detail}</span>

        <div className="mt-2 flex flex-wrap gap-2">
          <Link
            href={action.href}
            className={
              action.primary
                ? "btn-shelf bg-danger text-primary hover:bg-contrast"
                : "btn-shelf text-danger ring-1 ring-inset ring-danger/60 hover:bg-danger/10"
            }
          >
            {action.label}
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
          {extraActions}
        </div>
      </div>
    </section>
  );
}

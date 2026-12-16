import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import type { CSSProperties } from "react";

import BackLink from "@/components/common/BackLink";
import BookSpine from "@/components/books/BookSpine";
import { requireApprovedUser } from "@/lib/auth/session";
import { typeLabel } from "@rainbound/core/books/labels";
import { getSpineLookForBook } from "@rainbound/core/books/spine";
import type { listUserSeries } from "@rainbound/core/series/server";

import { apiRequest } from "@/lib/api/server";
import { formatCreators } from "@rainbound/core/books/creators";

export const metadata: Metadata = { title: "Séries" };

const SPINE_LIMIT = 30;

const CARD_STEP_MS = 70;

/*
 * Só as séries (/library/series): cada uma com o progresso e as lombadas
 * dos volumes; clicar abre a página da série. Ao aparecer, os cartões
 * descem em sequência, as lombadas de cada um descem até a tábua uma
 * depois da outra e a barra de progresso enche (.shelf-item-in, .bar-grow).
 */
export default async function SeriesListPage() {
  await requireApprovedUser();
  const series = await apiRequest<Awaited<ReturnType<typeof listUserSeries>>>("/v1/series");

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 pb-20 pt-32">
      <BackLink href="/library">Estante</BackLink>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="title-shelf text-5xl text-contrast sm:text-6xl">Séries</h1>
          <p className="mt-2 text-sm tabular-nums text-contrast/60">
            {series.length} {series.length === 1 ? "série" : "séries"}
          </p>
        </div>

        <Link
          href="/library/new?modo=serie"
          data-tour="series-new"
          className="btn-shelf bg-danger text-primary hover:bg-contrast"
        >
          <Plus size={18} aria-hidden="true" />
          Nova série
        </Link>
      </div>

      {series.length === 0 ? (
        <p className="bg-primary px-5 py-8 text-center text-contrast/70">
          Você ainda não tem séries. Cadastre uma em “Nova série” e os volumes entram na estante de uma vez.
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {series.map((item, index) => {
            const base = item.totalVolumes ?? item.volumes.length;
            const cardDelay = Math.min(index, 12) * CARD_STEP_MS;
            const readPercent = base ? Math.round((item.read / base) * 100) : 0;
            const readingPercent = base ? Math.round((item.reading / base) * 100) : 0;

            return (
              <li
                key={item.id}
                data-tour="series-card"
                className="shelf-item-in"
                style={{ "--d": `${cardDelay}ms` } as CSSProperties}
              >
                <Link
                  href={`/library/series/${item.id}`}
                  className="group flex flex-wrap items-end gap-x-8 gap-y-4 bg-primary px-5 py-5 transition-colors hover:bg-primary/80"
                >
                  <div className="flex w-full flex-col gap-2 sm:w-72">
                    <p className="text-[11px] uppercase tracking-widest text-contrast/60">{typeLabel[item.type]}</p>
                    <h2 className="title-shelf break-words text-3xl text-contrast group-hover:text-interaction">
                      {item.name}
                    </h2>
                    <p className="text-sm text-contrast/70">{formatCreators(item.creator) || "Autor desconhecido"}</p>
                    <p className="mt-1 text-sm">
                      <strong className="tabular-nums">{item.read}</strong> de {base} lidos
                      {!item.totalVolumes && <span className="text-contrast/60"> · em andamento</span>}
                    </p>
                    <div aria-hidden="true" className="flex h-1.5 bg-darkest">
                      <span className="flex w-full bar-grow" style={{ animationDelay: `${cardDelay + 150}ms` }}>
                        <span className="bg-status-read" style={{ width: `${readPercent}%` }} />
                        <span className="bg-status-reading" style={{ width: `${readingPercent}%` }} />
                      </span>
                    </div>
                  </div>

                  <div
                    aria-hidden="true"
                    className="scrollbar-none flex min-w-0 flex-1 items-end gap-[3px] overflow-hidden card-plank pt-4 [zoom:0.6]"
                  >
                    {item.volumes.slice(0, SPINE_LIMIT).map((book, spineIndex) => (
                      <span
                        key={book.id}
                        className="flex shrink-0 shelf-item-in"
                        style={{ "--d": `${cardDelay + 100}ms`, "--i": Math.min(spineIndex, 24) } as CSSProperties}
                      >
                        <BookSpine book={book} look={getSpineLookForBook(book)} />
                      </span>
                    ))}
                    {item.volumes.length > SPINE_LIMIT && (
                      <span className="shrink-0 self-center px-3 text-2xl text-contrast/70">
                        +{item.volumes.length - SPINE_LIMIT}
                      </span>
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

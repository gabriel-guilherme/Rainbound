import { prisma } from "@/lib/services/prisma";
import { statusColor, statusLabel, statusOptions } from "@/lib/books/labels";
import type { ReadingStatus } from "@/generated/prisma/enums";
import type { WidgetProps } from "./types";

import WidgetCard from "./WidgetCard";
import { visibleBooks } from "@/lib/books/privacy";

/*
 * Cor do trecho de cada status na barra: a mesma da legenda e das fitas
 * das lombadas (statusColor). Todas são claras, então o texto vai escuro.
 */
const barColor: Record<ReadingStatus, string> = {
  WANT_TO_READ: `${statusColor.WANT_TO_READ} text-on-status`,
  READING: `${statusColor.READING} text-on-status`,
  READ: `${statusColor.READ} text-on-status`,
  ABANDONED: `${statusColor.ABANDONED} text-on-status`,
};

/*
 * Livros por status.
 * - wide: uma barra dividida na largura toda + os números embaixo;
 * - tall: uma linha por status, com barra proporcional ao maior.
 */
export default async function BookStatus({ variant, owner, isOwner }: WidgetProps) {
  /*
   * Uma única consulta agrupada por status, em vez de um count por status.
   */
  const userId = owner.id;

  const groups = await prisma.book.groupBy({
    by: ["status"],
    where: { userId, ...visibleBooks(isOwner) },
    _count: { _all: true },
  });

  const countByStatus = (status: ReadingStatus) =>
    groups.find((group) => group.status === status)?._count._all ?? 0;

  const total = groups.reduce((sum, group) => sum + group._count._all, 0);

  const stats = statusOptions.map((status) => ({
    status,
    count: countByStatus(status),
  }));

  if (variant === "tall") {
    const max = Math.max(1, ...stats.map((stat) => stat.count));

    return (
      <WidgetCard title="Na estante" action={isOwner ? { href: "/library", label: "Ver todos" } : undefined}>
        <p className="-mt-2 text-sm tabular-nums text-contrast/55">
          {total} {total === 1 ? "livro" : "livros"}
        </p>

        <dl className="flex flex-col gap-3">
          {stats.map((stat) => (
            <div key={stat.status} className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="flex items-center gap-1.5 text-sm text-contrast/70">
                  <span
                    aria-hidden="true"
                    className={`size-1.5 rounded-full ${statusColor[stat.status]}`}
                  />
                  {statusLabel[stat.status]}
                </dt>
                <dd className="title-shelf text-2xl tabular-nums">{stat.count}</dd>
              </div>

              <div aria-hidden="true" className="h-2 bg-darkest/50">
                <div
                  className={`h-full bar-grow ${barColor[stat.status]}`}
                  style={{ width: `${(stat.count / max) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </dl>
      </WidgetCard>
    );
  }

  return (
    <WidgetCard ariaLabel="Livros por status">
      {total > 0 ? (
        <div className="flex h-10 w-full" aria-hidden="true">
          {stats
            .filter((stat) => stat.count > 0)
            .map((stat) => (
              <div
                key={stat.status}
                style={{ flexGrow: stat.count }}
                className={`flex min-w-0 basis-0 flex-row-reverse flex-wrap content-start justify-end gap-x-[0.35em] overflow-hidden whitespace-nowrap px-3 font-display text-lg leading-10 font-bold uppercase tracking-wide ${barColor[stat.status]}`}
              >
                <span className="shrink-0 max-sm:hidden">{stat.count}</span>
                <span className="shrink-0 max-sm:hidden">{statusLabel[stat.status]}</span>
              </div>
            ))}
        </div>
      ) : (
        <div className="h-10 w-full border border-dashed border-contrast/20" />
      )}

      <dl className="flex flex-wrap gap-x-8 gap-y-3 tabular-nums">
        <div className="flex items-baseline gap-2">
          <dt className="order-2 text-xs text-contrast/55">na estante</dt>
          <dd className="title-shelf text-3xl">{total}</dd>
        </div>

        {stats.map((stat) => (
          <div key={stat.status} className="flex items-baseline gap-2">
            <dt className="order-2 flex items-center gap-1.5 text-xs text-contrast/55">
              <span
                aria-hidden="true"
                className={`size-1.5 rounded-full ${statusColor[stat.status]}`}
              />
              {statusLabel[stat.status]}
            </dt>
            <dd className="title-shelf text-3xl">{stat.count}</dd>
          </div>
        ))}
      </dl>
    </WidgetCard>
  );
}

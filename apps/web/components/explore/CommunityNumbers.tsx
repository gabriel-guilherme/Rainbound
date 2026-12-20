import { formatDuration } from "@rainbound/core/streak/rules";
import { COMMUNITY_MONTH_DAYS, COMMUNITY_WEEK_DAYS } from "@rainbound/core/works/rules";
import type { CommunityNumbers as Numbers } from "@rainbound/core/works/server/community";

/*
 * Números da comunidade no topo do Explorar, sem nomes: tempo lido na
 * semana (o mesmo da sequência), quantas pessoas leram, leituras
 * terminadas e páginas delas no mês (só livros públicos). Uma linha de
 * texto ao lado do título, sem caixas: número na fonte dos títulos e a
 * descrição ao lado (embaixo e centralizados, no celular), em
 * minúsculas, como os números do perfil.
 */
export default function CommunityNumbers({ numbers }: { numbers: Numbers }) {
  const items = [
    {
      value: formatDuration(numbers.weekSeconds),
      label: "de leitura na semana",
      title: `Tempo de leitura de todo mundo nos últimos ${COMMUNITY_WEEK_DAYS} dias`,
    },
    {
      value: numbers.weekReaders.toLocaleString("pt-BR"),
      label: numbers.weekReaders === 1 ? "pessoa lendo" : "pessoas lendo",
      title: `Pessoas que leram nos últimos ${COMMUNITY_WEEK_DAYS} dias`,
    },
    {
      value: numbers.monthFinished.toLocaleString("pt-BR"),
      label: numbers.monthFinished === 1 ? "terminada no mês" : "terminadas no mês",
      title: `Leituras terminadas nos últimos ${COMMUNITY_MONTH_DAYS} dias`,
    },
    {
      value: numbers.monthPages.toLocaleString("pt-BR"),
      label: "páginas no mês",
      title: `Páginas das leituras terminadas nos últimos ${COMMUNITY_MONTH_DAYS} dias`,
    },
  ];

  return (
    <section aria-label="O Rainbound em números">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 sm:flex sm:flex-wrap sm:items-baseline sm:gap-y-2">
        {items.map((item) => (
          <div
            key={item.label}
            title={item.title}
            className="flex flex-col-reverse items-center text-center sm:flex-row-reverse sm:items-baseline sm:justify-end sm:gap-1.5 sm:border-l sm:border-contrast/15 sm:pl-4 sm:text-left sm:first:border-l-0 sm:first:pl-0"
          >
            <dt className="text-xs leading-tight text-contrast/65">{item.label}</dt>
            <dd className="title-shelf whitespace-nowrap text-2xl text-contrast">{item.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

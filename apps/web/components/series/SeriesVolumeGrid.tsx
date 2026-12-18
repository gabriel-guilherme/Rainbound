"use client";

import { AnimatePresence, motion } from "motion/react";
import { useSearchParams } from "next/navigation";
import { useSyncExternalStore, type CSSProperties, type ReactNode } from "react";

import PageStepper from "@/components/library/PageStepper";
import { parsePageParam } from "@rainbound/core/books/library";

/*
 * Volumes por página conforme as colunas da grade, sempre em fileiras
 * cheias: 10 colunas × 3 na tela grande, 5 × 4 na média, 2 × 5 no celular.
 * As larguras são as dos breakpoints `sm` e `lg` do Tailwind.
 */
const PAGE_SIZES = [
  { query: "(min-width: 64rem)", size: 30 },
  { query: "(min-width: 40rem)", size: 20 },
] as const;
const SMALL_PAGE_SIZE = 10;
const SERVER_PAGE_SIZE = 30;

function subscribe(onChange: () => void) {
  const lists = PAGE_SIZES.map(({ query }) => window.matchMedia(query));

  lists.forEach((list) => list.addEventListener("change", onChange));
  return () => lists.forEach((list) => list.removeEventListener("change", onChange));
}

function currentPageSize() {
  return PAGE_SIZES.find(({ query }) => window.matchMedia(query).matches)?.size ?? SMALL_PAGE_SIZE;
}

type SeriesVolumeGridProps = {
  /* Cada espaço (volume ou vazio), já em ordem: a key e o conteúdo do `<li>`. */
  items: { key: string; content: ReactNode }[];
  /* Página onde a grade fica (a paginação soma `?page=`): a série na estante ou no Explorar. */
  basePath: string;
  heading: ReactNode;
};

/*
 * Grade de volumes da página da série (na estante e no Explorar), paginada no navegador para caber
 * na tela. A página fica em `?page=` (links compartilháveis; se a tela
 * de quem abre comporta menos, a página é ajustada para a última que existe).
 * Os volumes descem em sequência ao aparecer (.shelf-item-in); ao trocar de
 * página, a antiga desce e some e a nova desce do alto.
 */
export default function SeriesVolumeGrid({ items, basePath, heading }: SeriesVolumeGridProps) {
  const pageSize = useSyncExternalStore(subscribe, currentPageSize, () => SERVER_PAGE_SIZE);
  const searchParams = useSearchParams();

  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const page = Math.min(parsePageParam(searchParams.get("page") ?? undefined), totalPages);
  const visible = items.slice((page - 1) * pageSize, page * pageSize);
  const hrefFor = (target: number) => `${basePath}${target > 1 ? `?page=${target}` : ""}`;

  return (
    <>
      {heading}

      <AnimatePresence mode="wait" initial={false}>
        <motion.ul
          key={page}
          exit={{ opacity: 0, y: 24, transition: { duration: 0.16, ease: "easeIn" } }}
          className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-5 lg:grid-cols-10"
        >
          {visible.map((item, index) => (
            <li key={item.key} className="shelf-item-in" style={{ "--i": Math.min(index, 24) } as CSSProperties}>
              {item.content}
            </li>
          ))}
        </motion.ul>
      </AnimatePresence>

      <PageStepper
        page={page}
        totalPages={totalPages}
        hrefFor={hrefFor}
        label="Páginas dos volumes"
        numbers
      />
    </>
  );
}

import { useState } from "react";

import { tapFeedback } from "../haptics";

/*
 * Seleção em massa da estante: segurar um livro liga e marca; com ela
 * ligada, tocar marca e desmarca. Sem nada marcado, continua ligada até
 * "Concluir".
 */
export function useBookSelection() {
  const [active, setActive] = useState(false);
  const [ids, setIds] = useState<ReadonlySet<number>>(new Set());

  function toggle(id: number) {
    tapFeedback();
    setIds((current) => {
      const next = new Set(current);

      if (next.has(id)) next.delete(id);
      else next.add(id);

      return next;
    });
  }

  function start(id: number) {
    setActive(true);
    toggle(id);
  }

  function stop() {
    setActive(false);
    setIds(new Set());
  }

  return { active, ids, toggle, start, stop, setAll: (all: number[]) => setIds(new Set(all)), clear: () => setIds(new Set()) };
}

export type BookSelection = ReturnType<typeof useBookSelection>;

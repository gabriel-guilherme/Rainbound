import { Users } from "lucide-react";

import { formatAverage } from "@rainbound/core/works/rules";
import type { ExploreItem } from "@rainbound/core/works/server/works";

/* Leitores e nota média (com quantas pessoas deram nota) de uma obra. */
export default function ExploreStats({ item }: { item: Pick<ExploreItem, "readers" | "average" | "raters"> }) {
  return (
    <p className="mt-1 flex items-center gap-3 text-xs text-contrast/75">
      <span className="flex items-center gap-1" title={`${item.readers} ${item.readers === 1 ? "leitor" : "leitores"}`}>
        <Users size={13} aria-hidden="true" />
        {item.readers}
        <span className="sr-only">{item.readers === 1 ? "leitor" : "leitores"}</span>
      </span>

      {item.average !== null && item.raters > 0 ? (
        <span
          className="flex items-center gap-1"
          title={`Nota média ${formatAverage(item.average)} de ${item.raters} ${item.raters === 1 ? "pessoa" : "pessoas"}`}
        >
          {/* A estrela de texto das notas no resto do site (atividade, janela rápida). */}
          <span aria-hidden="true" className="text-danger">★</span>
          {formatAverage(item.average)}
          <span className="text-contrast/45">({item.raters})</span>
        </span>
      ) : (
        <span className="text-contrast/45">Sem notas</span>
      )}
    </p>
  );
}

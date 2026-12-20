import type { ExploreWorkPage } from "@rainbound/core/works/server/workPage";

import WorkPanel from "./WorkPanel";

/*
 * Páginas da obra e da série: quantas pessoas deram cada nota (5 a 1), sem
 * nomes. Na série, cada pessoa entra na estrela mais próxima da média dos
 * volumes que avaliou (4,75 conta em 5), e o rodapé explica (`series`).
 */
export default function WorkRatingsPanel({
  work,
  series = false,
}: {
  work: Pick<ExploreWorkPage, "ratings" | "raters">;
  series?: boolean;
}) {
  const most = Math.max(1, ...work.ratings.map((item) => item.count));

  return (
    <WorkPanel id="notas" title="Notas">
      {work.raters === 0 ? (
        <p className="text-sm text-contrast/65">Ainda ninguém deu nota.</p>
      ) : (
        <>
          <ul className="flex flex-col gap-2.5">
            {work.ratings.map((item) => (
              <li key={item.stars} className="flex items-center gap-3 text-sm text-contrast">
                <span className="w-8 shrink-0">{item.stars} ★</span>
                <span className="h-3 flex-1 bg-darkest">
                  <span className="block h-full bg-danger bar-grow" style={{ width: `${(item.count / most) * 100}%` }} />
                </span>
                <span className="w-6 shrink-0 text-right text-contrast/75">{item.count}</span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-contrast/65">
            {work.raters} {work.raters === 1 ? "pessoa deu nota" : "pessoas deram nota"}. Ninguém aparece pelo nome.
            {series && " Na série, a nota de cada pessoa é a média dos volumes que ela avaliou, na estrela mais próxima."}
          </p>
        </>
      )}
    </WorkPanel>
  );
}

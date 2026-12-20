import { statusLabel } from "@rainbound/core/books/labels";
import { statusColor } from "@/components/books/statusColor";
import type { ExploreWorkPage } from "@rainbound/core/works/server/workPage";

import WorkPanel from "./WorkPanel";

/* Página da obra: em que status a obra está na estante das pessoas (barra e contagem). */
export default function WorkStatusPanel({ work }: { work: ExploreWorkPage }) {
  const total = work.statuses.reduce((sum, item) => sum + item.count, 0);

  return (
    <WorkPanel id="status" title="Na estante das pessoas">
      {total === 0 ? (
        <p className="text-sm text-contrast/65">Só você tem esta obra por enquanto.</p>
      ) : (
        <>
          <div aria-hidden="true" className="flex h-4">
            {work.statuses.map((item) =>
              item.count > 0 ? (
                <span
                  key={item.status}
                  className={statusColor[item.status]}
                  style={{ width: `${(item.count / total) * 100}%` }}
                />
              ) : null,
            )}
          </div>
          <ul className="grid grid-cols-2 gap-2.5 text-sm text-contrast">
            {work.statuses.map((item) => (
              <li key={item.status} className="flex items-center gap-2">
                <span aria-hidden="true" className={`size-2.5 rounded-full ${statusColor[item.status]}`} />
                {statusLabel[item.status]} · {item.count}
              </li>
            ))}
          </ul>
        </>
      )}
    </WorkPanel>
  );
}

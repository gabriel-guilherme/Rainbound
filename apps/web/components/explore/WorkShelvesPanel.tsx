import type { ExploreWorkPage } from "@rainbound/core/works/server/workPage";

import ShelfTags from "./ShelfTags";
import WorkPanel from "./WorkPanel";

/* Página da obra: nomes de prateleira em que ela aparece (de pelo menos 2 pessoas). */
export default function WorkShelvesPanel({ work }: { work: ExploreWorkPage }) {
  return (
    <WorkPanel
      id="prateleiras"
      title="Nas prateleiras das pessoas"
      hint="Nomes usados por pelo menos 2 pessoas. O número é quantas puseram a obra numa prateleira assim."
      className="lg:col-span-2"
    >
      {work.shelves.length === 0 ? (
        <p className="text-sm text-contrast/65">Ainda não está em prateleiras com nomes em comum.</p>
      ) : (
        <ShelfTags tags={work.shelves} />
      )}
    </WorkPanel>
  );
}

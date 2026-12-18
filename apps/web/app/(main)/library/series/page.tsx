import { redirect } from "next/navigation";

import { buildLibraryHref, SERIES_SHELF_PARAM } from "@rainbound/core/books/library";

/*
 * As séries ficam numa prateleira da estante (/library?tipo=series, com a
 * busca e o status). Este endereço antigo leva para lá.
 */
export default function SeriesListPage() {
  redirect(buildLibraryHref({ tipo: SERIES_SHELF_PARAM }));
}

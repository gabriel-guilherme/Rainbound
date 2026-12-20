import { redirect } from "next/navigation";

import BooksView from "@/components/library/views/BooksView";
import SeriesShelfView from "@/components/library/views/SeriesShelfView";
import ShelvesOverview from "@/components/library/views/ShelvesOverview";
import { buildLibraryChrome } from "@/components/library/views/shared";
import { apiRequest } from "@/lib/api/server";
import { requireApprovedUser } from "@/lib/auth/session";
import { StorageUsageSchema } from "@rainbound/core/books/contracts";
import { LibraryContextSchema } from "@rainbound/core/pages/contracts";
import { resolveLibraryPage, type LibrarySearchParams } from "@rainbound/core/library/libraryPage";

/*
 * A estante (/library): o cabeçalho, as abas e a barra de filtros ficam, e
 * embaixo entra uma das visões (core/library/libraryPage.ts decide qual pela
 * URL e pelas escolhas salvas na conta).
 */
export default async function LibraryPage({ searchParams }: { searchParams: Promise<LibrarySearchParams> }) {
  await requireApprovedUser();

  const [params, context, storage] = await Promise.all([
    searchParams,
    apiRequest("/v1/library/context", { schema: LibraryContextSchema }),
    apiRequest("/v1/storage", { schema: StorageUsageSchema }),
  ]);

  const state = resolveLibraryPage({
    params,
    saved: context.library,
    shelves: context.shelves,
    seriesCount: context.seriesCount,
  });

  if (state.shelfNotFound) {
    redirect("/library");
  }

  const props = { state, context, chrome: buildLibraryChrome(state, context, storage) };

  switch (state.mode) {
    case "overview":
      return <ShelvesOverview {...props} />;
    case "series":
      return <SeriesShelfView {...props} />;
    case "books":
      return <BooksView {...props} />;
  }
}

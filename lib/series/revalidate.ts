import { revalidatePath } from "next/cache";

/* Páginas que mostram as séries: Início, estante e, com `seriesId`, a página da série. */
export function revalidateLibrary(seriesId?: number) {
  revalidatePath("/");
  revalidatePath("/library");
  if (seriesId) revalidatePath(`/library/series/${seriesId}`);
}

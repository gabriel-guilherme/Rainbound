import Link from "next/link";

/*
 * Estante sem livros para mostrar: com filtro, oferece limpar; na estante
 * vazia, colocar o primeiro livro; numa prateleira aberta, só o aviso.
 */
export default function LibraryEmptyState({
  clearFiltersHref,
  isMain,
}: {
  /* Só quando há filtro (busca ou status). */
  clearFiltersHref?: string;
  isMain: boolean;
}) {
  return (
    <div className="flex flex-col items-center gap-5 py-24 text-center">
      <p className="title-shelf text-3xl text-contrast/70">
        {clearFiltersHref || !isMain
          ? "Nenhum livro nessa prateleira."
          : "Sua estante ainda está vazia."}
      </p>

      {clearFiltersHref ? (
        <Link
          href={clearFiltersHref}
          className="text-sm text-interaction underline-offset-4 hover:underline"
        >
          Limpar filtros
        </Link>
      ) : isMain ? (
        <Link
          href="/library/new"
          className="btn-shelf bg-danger text-primary hover:bg-contrast"
        >
          Colocar o primeiro livro
        </Link>
      ) : null}
    </div>
  );
}

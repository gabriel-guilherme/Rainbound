"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

import SearchInput from "@/components/library/SearchInput";
import { buildExploreHref, type ExploreParams } from "@rainbound/core/works/params";

const SEARCH_DELAY_MS = 300;

/*
 * Busca do Explorar: troca o `?q=` sem recarregar a página (o campo
 * continua com o foco e, no celular, o teclado não fecha), depois de a
 * pessoa parar de digitar; Enter busca na hora. Os outros filtros da URL
 * ficam, e a paginação volta ao começo.
 */
export default function ExploreSearch({ params }: { params: ExploreParams }) {
  const router = useRouter();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  function search(value: string) {
    if (timerRef.current) clearTimeout(timerRef.current);

    const query = value.trim();

    if (query === params.query) return;

    router.replace(buildExploreHref({ ...params, query, page: 1 }), { scroll: false });
  }

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        search(String(new FormData(event.currentTarget).get("q") ?? ""));
      }}
      className="flex w-full gap-2 sm:w-64 sm:shrink-0 lg:w-72"
    >
      <SearchInput
        q={params.query}
        onValueChange={(value) => {
          if (timerRef.current) clearTimeout(timerRef.current);
          timerRef.current = setTimeout(() => search(value), SEARCH_DELAY_MS);
        }}
      />
    </form>
  );
}

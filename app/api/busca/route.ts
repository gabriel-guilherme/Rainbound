import { getCurrentUser, isApproved } from "@/lib/auth/session";
import { allowedCoverUrl } from "@/lib/books/covers";
import { MAX_QUERY_LENGTH, MIN_QUERY_LENGTH, parseCatalogType } from "@/lib/search/rules";
import { searchCatalog } from "@/lib/search/server";

/*
 * Busca de obras e séries nos catálogos públicos (`?q=&tipo=&modo=`),
 * usada pelo cadastro. Passa pelo servidor para escolher a fonte, guardar
 * os resultados em cache e não expor a senha do Metron.
 */
export async function GET(request: Request) {
  const user = await getCurrentUser();

  if (!isApproved(user)) {
    return Response.json({ error: "Não autorizado." }, { status: 401 });
  }

  const params = new URL(request.url).searchParams;
  const query = (params.get("q") ?? "").trim().slice(0, MAX_QUERY_LENGTH);

  if (query.length < MIN_QUERY_LENGTH) return Response.json({ results: [] });

  try {
    const results = await searchCatalog(
      query,
      parseCatalogType(params.get("tipo")),
      params.get("modo") === "serie" ? "series" : "work",
    );

    /* Capa de domínio fora da lista quebraria o next/image na tela: sai sem capa. */
    const safe = results.map((result) => ({ ...result, coverUrl: allowedCoverUrl(result.coverUrl) }));

    return Response.json({ results: safe }, { headers: { "Cache-Control": "private, max-age=300" } });
  } catch (error) {
    console.error("Busca no catálogo falhou:", error);

    return Response.json({ error: "A busca falhou. Tente de novo." }, { status: 502 });
  }
}

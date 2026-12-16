import { forwardGetToApi } from "@/lib/api/route";

/*
 * Busca de obras e séries nos catálogos públicos (`?q=&tipo=&modo=`),
 * usada pelo cadastro. Passa pelo servidor para escolher a fonte, guardar
 * os resultados em cache e não expor a senha do Metron.
 */
export async function GET(request: Request) {
  return forwardGetToApi(request, "/v1/catalog/search", "private, max-age=300");
}

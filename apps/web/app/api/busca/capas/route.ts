import { forwardGetToApi } from "@/lib/api/route";

/*
 * Capa de cada volume de uma série (`?serie=&tipo=&volumes=1,2,3`, e
 * `&nomes={"3":"A Queda"}` com o nome próprio de algum volume), para o
 * cadastro em lote e o "Buscar capas" da página da série. O navegador pede
 * de COVERS_PER_REQUEST em COVERS_PER_REQUEST, para mostrar o andamento.
 */
export async function GET(request: Request) {
  return forwardGetToApi(request, "/v1/catalog/covers", "private, max-age=300");
}

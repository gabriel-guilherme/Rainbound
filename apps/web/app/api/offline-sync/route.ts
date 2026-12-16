import { forwardJsonToApi } from "@/lib/api/route";

/*
 * Recebe as mudanças feitas no leitor sem internet (lib/offline/queue.ts)
 * e devolve o progresso e os marcadores dos livros baixados no aparelho.
 * Rota, e não Server Action: a página offline pode estar num build antigo.
 */
export async function POST(request: Request) {
  return forwardJsonToApi(request, "/v1/offline/sync", { refresh: true });
}

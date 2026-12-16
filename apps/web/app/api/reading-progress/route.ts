import { forwardJsonToApi } from "@/lib/api/route";

/*
 * Recebe o progresso enviado por `navigator.sendBeacon` quando a aba é
 * escondida ou fechada (uma Server Action pode ser cancelada no meio do
 * descarregamento da página). No resto do tempo o leitor usa a Server
 * Action `saveBookProgress`.
 */
export async function POST(request: Request) {
  /* O corpo traz o bookId junto do progresso; a API recebe o id na rota. */
  const body = await request.clone().json().catch(() => null);
  const bookId = Number((body as { bookId?: unknown } | null)?.bookId);

  if (!Number.isSafeInteger(bookId) || bookId <= 0) {
    return Response.json({ error: "Progresso inválido." }, { status: 400 });
  }

  return forwardJsonToApi(request, `/v1/books/${bookId}/reading-progress`, { emptyResponse: true });
}

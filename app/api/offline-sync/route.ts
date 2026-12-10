import { revalidatePath } from "next/cache";

import { getCurrentUser, isApproved } from "@/lib/auth/session";
import { applyOfflineSync, parseOfflineSync } from "@/lib/offline/sync";
import type { OfflineSyncResponse } from "@/lib/offline/rules";

/*
 * Recebe as mudanças feitas no leitor sem internet (lib/offline/queue.ts)
 * e devolve o progresso e os marcadores dos livros baixados no aparelho.
 * Rota, e não Server Action: a página offline pode estar num build antigo.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!isApproved(user)) {
    return Response.json({ error: "Não autorizado." }, { status: 401 });
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "JSON inválido." }, { status: 400 });
  }

  const parsed = parseOfflineSync(body);

  if (!parsed) {
    return Response.json({ error: "Pedido inválido." }, { status: 400 });
  }

  const { statusChanged, states } = await applyOfflineSync(user.id, parsed);

  if (statusChanged.length > 0) {
    revalidatePath("/");
    revalidatePath("/library");
    statusChanged.forEach((bookId) => revalidatePath(`/library/${bookId}`));
  }

  return Response.json({ books: states } satisfies OfflineSyncResponse);
}

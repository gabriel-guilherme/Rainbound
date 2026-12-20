import type { Me } from "@rainbound/core/auth/contracts";

import { ApiRequestError, apiRequest } from "@/lib/api/server";

/*
 * Baixa os dados da conta em JSON (Configurações → Seus dados). Vale para
 * qualquer conta logada, aprovada ou não: o direito de acesso é de todos.
 */
export async function GET() {
  let me: Me;
  let data: unknown;

  try {
    [me, data] = await Promise.all([apiRequest<Me>("/v1/me"), apiRequest("/v1/me/export")]);
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 401) {
      return Response.json({ error: "Não autorizado." }, { status: 401 });
    }

    throw error;
  }

  const date = new Date().toISOString().slice(0, 10);

  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="rainbound-${me.username.replace(/[^\w-]/g, "")}-${date}.json"`,
      "Cache-Control": "no-store",
    },
  });
}

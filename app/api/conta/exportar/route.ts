import { buildAccountExport } from "@/lib/account/server";
import { getCurrentUser } from "@/lib/auth/session";

/*
 * Baixa os dados da conta em JSON (Configurações → Seus dados). Vale para
 * qualquer conta logada, aprovada ou não: o direito de acesso é de todos.
 */
export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return Response.json({ error: "Não autorizado." }, { status: 401 });
  }

  const data = await buildAccountExport(user.id);
  const date = new Date().toISOString().slice(0, 10);

  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="rainbound-${user.username.replace(/[^\w-]/g, "")}-${date}.json"`,
      "Cache-Control": "no-store",
    },
  });
}

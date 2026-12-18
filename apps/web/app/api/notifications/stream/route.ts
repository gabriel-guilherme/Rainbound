import { ApiRequestError, apiRequest } from "@/lib/api/server";

const PUBLIC_API_URL = (process.env.PUBLIC_API_URL ?? "").replace(/\/$/, "");

/*
 * Endereço do canal de notificações em tempo real (NotificationBell): pede
 * à API, em nome da pessoa (com o cookie dela), um ticket curto e devolve a
 * URL que o navegador abre direto na API. Sem PUBLIC_API_URL, 204: o sino
 * fica só com a consulta de tempos em tempos.
 */
export async function GET() {
  if (!PUBLIC_API_URL) return new Response(null, { status: 204 });

  try {
    const { ticket } = await apiRequest<{ ticket: string }>("/v1/notifications/stream-ticket", { method: "POST" });
    const url = `${PUBLIC_API_URL}/v1/notifications/stream?ticket=${encodeURIComponent(ticket)}`;

    return Response.json({ url }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof ApiRequestError && (error.status === 401 || error.status === 403)) {
      return Response.json({ error: "Não autorizado." }, { status: 401 });
    }

    throw error;
  }
}

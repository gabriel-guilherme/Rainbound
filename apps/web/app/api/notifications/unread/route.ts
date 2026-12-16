import { ApiRequestError, apiRequest } from "@/lib/api/server";

/*
 * Quantas notificações não lidas. O navegador consulta
 * a cada ~60 s e ao trocar de página (NotificationBell): sem tempo real.
 */
export async function GET() {
  try {
    const result = await apiRequest<{ unread: number }>("/v1/notifications/unread");

    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof ApiRequestError && (error.status === 401 || error.status === 403)) {
      return Response.json({ error: "Não autorizado." }, { status: 401 });
    }

    throw error;
  }
}

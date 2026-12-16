import { forwardJsonToApi } from "@/lib/api/route";

/*
 * Recebe o tempo de leitura contado no navegador (ReadingTracker) e
 * devolve a sequência atualizada. Chamado com fetch a cada minuto e com
 * `navigator.sendBeacon` quando a aba é escondida ou fechada (por isso
 * é uma rota, e não uma Server Action).
 *
 * Corpo: { timeZone, entries: [{ date: "AAAA-MM-DD", seconds }] }.
 */
export async function POST(request: Request) {
  return forwardJsonToApi(request, "/v1/streak/reading-time");
}

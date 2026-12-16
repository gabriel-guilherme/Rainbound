import { ApiRequestError, apiRequest, refreshPages } from "./server";

/*
 * Rotas do Next que só repassam à API (as que o navegador chama por
 * sendBeacon ou fetch, na mesma origem, com o cookie): lê o JSON, chama a
 * API e devolve a resposta ou o erro dela no mesmo formato.
 */
export async function forwardJsonToApi(
  request: Request,
  path: string,
  options: { method?: "POST" | "PUT"; refresh?: boolean; emptyResponse?: boolean } = {},
) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "JSON inválido." }, { status: 400 });
  }

  try {
    const result = await apiRequest(path, { method: options.method ?? "POST", json: body });

    if (options.refresh) refreshPages();

    return options.emptyResponse ? new Response(null, { status: 204 }) : Response.json(result);
  } catch (error) {
    if (error instanceof ApiRequestError) {
      return Response.json({ error: error.message }, { status: error.status });
    }

    throw error;
  }
}

/* GET repassado à API com a mesma query string (ex.: busca no catálogo). */
export async function forwardGetToApi(request: Request, path: string, cacheControl = "no-store") {
  const query = Object.fromEntries(new URL(request.url).searchParams);

  try {
    return Response.json(await apiRequest(path, { query }), { headers: { "Cache-Control": cacheControl } });
  } catch (error) {
    if (error instanceof ApiRequestError) {
      return Response.json({ error: error.message }, { status: error.status >= 500 ? 502 : error.status });
    }

    throw error;
  }
}

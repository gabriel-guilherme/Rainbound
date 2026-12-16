import { setClientIpHeaders } from "./clientIp";

const API_URL = (process.env.API_URL ?? "http://localhost:4000").replace(/\/$/, "");

/* Cabeçalhos que são da conexão com o site, não do pedido. */
const HOP_BY_HOP = ["host", "connection", "content-length", "transfer-encoding", "keep-alive", "upgrade"];

/*
 * Repassa o pedido do navegador à API no mesmo caminho e devolve a resposta
 * como veio (status, corpo e cabeçalhos, inclusive os Set-Cookie). Usado
 * pelo login (/api/auth/*), que precisa do cookie no domínio do site.
 */
export async function forwardToApi(request: Request) {
  const incoming = new URL(request.url);
  const target = `${API_URL}${incoming.pathname}${incoming.search}`;
  const headers = new Headers(request.headers);

  for (const name of HOP_BY_HOP) headers.delete(name);
  setClientIpHeaders(headers, request.headers);

  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const response = await fetch(target, {
    method: request.method,
    headers,
    body: hasBody ? await request.arrayBuffer() : undefined,
    redirect: "manual",
    cache: "no-store",
  });

  const outgoing = new Headers(response.headers);

  /* O corpo já vem decodificado pelo fetch: o tamanho e a compressão originais não valem mais. */
  outgoing.delete("content-encoding");
  outgoing.delete("content-length");

  return new Response(response.body, { status: response.status, statusText: response.statusText, headers: outgoing });
}

/*
 * Renova a sessão (o Better Auth estende o prazo ao ler a sessão, mandando
 * um cookie novo). As leituras do site pela API acontecem no servidor e
 * esse Set-Cookie não chega ao navegador; aqui ele chega: devolve os
 * Set-Cookie da API para quem chama copiar na resposta.
 */
export async function refreshSessionCookies(request: Request) {
  const response = await forwardToApi(
    new Request(new URL("/api/auth/get-session", request.url), { headers: request.headers }),
  );

  return response.headers.getSetCookie();
}

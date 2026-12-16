import { getRequestIp } from "@rainbound/core/legal/request";

/*
 * O IP da pessoa vai para a API num cabeçalho próprio, junto com o segredo
 * que só o site e a API conhecem (INTERNAL_API_SECRET). A API só aceita o
 * IP com o segredo certo (apps/api/src/http/clientIp.ts). Aqui o IP vem do
 * x-forwarded-for que a Vercel grava (no dev, nenhum: a API usa o da conexão).
 */
export function setClientIpHeaders(outgoing: Headers, incoming: Headers) {
  const ip = getRequestIp(incoming);
  const secret = process.env.INTERNAL_API_SECRET;

  outgoing.delete("x-client-ip");
  outgoing.delete("x-internal-secret");
  outgoing.delete("x-forwarded-for");

  if (ip && secret) {
    outgoing.set("x-client-ip", ip);
    outgoing.set("x-internal-secret", secret);
  }
}

import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/*
 * Ticket do canal de notificações em tempo real (GET /v1/notifications/
 * stream). O navegador abre o canal direto na API com EventSource, que não
 * manda cabeçalhos nem o cookie do site (é de outro domínio): o site pede o
 * ticket à API em nome da pessoa e o navegador o leva na URL. Assinado
 * (HMAC), vale TICKET_TTL_MS e só serve para ouvir o canal, que não carrega
 * dado nenhum (só "mudou, consulte de novo").
 */

export const TICKET_TTL_MS = 2 * 60 * 1000;

/* Sem BETTER_AUTH_SECRET (só no dev), um segredo do processo: os tickets caem quando a API reinicia. */
const secret = createHmac("sha256", process.env.BETTER_AUTH_SECRET || randomBytes(32))
  .update("rainbound:notification-stream")
  .digest();

function sign(payload: string) {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function createStreamTicket(userId: string, now = Date.now()) {
  const expiresAt = now + TICKET_TTL_MS;
  const payload = `${Buffer.from(userId).toString("base64url")}.${expiresAt}`;

  return { ticket: `${payload}.${sign(payload)}`, expiresAt: new Date(expiresAt) };
}

/* O id da pessoa do ticket, ou null se for inválido ou tiver vencido. */
export function readStreamTicket(ticket: string, now = Date.now()): string | null {
  const [user, expires, signature] = ticket.split(".");

  if (!user || !expires || !signature) return null;

  const expected = Buffer.from(sign(`${user}.${expires}`));
  const given = Buffer.from(signature);

  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  if (!/^\d+$/.test(expires) || Number(expires) < now) return null;

  return Buffer.from(user, "base64url").toString();
}

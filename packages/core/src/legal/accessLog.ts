import { prisma } from "@rainbound/db";

import { ACCESS_LOG_RETENTION_DAYS } from "./info";

export { ACCESS_COOKIE, accessMark, getRequestIp } from "./request";

/*
 * Registros de acesso (Marco Civil da Internet, art. 15): IP e data/hora
 * de uso, por 6 meses. Duas origens:
 * - cada login (hook de sessão nova do Better Auth, auth/server.ts);
 * - o uso de quem já está logado: o primeiro acesso do dia e cada troca de
 *   IP (rota /api/acesso, chamada pelo AccessPing). O cookie ACCESS_COOKIE
 *   guarda o dia e o IP já registrados, para a rota não ir ao banco à toa.
 */

type AccessEntry = {
  userId: string;
  ipAddress?: string | null;
  userAgent?: string | null;
};

const DAY_MS = 24 * 60 * 60 * 1000;

export async function recordAccess({ userId, ipAddress, userAgent }: AccessEntry) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });

  if (!user) return;

  await prisma.accessLog.create({
    data: {
      userId,
      email: user.email,
      ipAddress: ipAddress || null,
      userAgent: userAgent?.slice(0, 500) || null,
    },
  });

  /* A limpeza vem junto: com o índice em createdAt, custa pouco. */
  const cutoff = new Date(Date.now() - ACCESS_LOG_RETENTION_DAYS * DAY_MS);

  await prisma.accessLog.deleteMany({ where: { createdAt: { lt: cutoff } } });
}

/*
 * Uso do dia: grava só se ainda não há registro de hoje (UTC) com este IP
 * (o login de hoje, por exemplo, já conta).
 */
export async function recordDailyAccess(entry: AccessEntry) {
  const today = new Date(new Date().toISOString().slice(0, 10));

  const existing = await prisma.accessLog.findFirst({
    where: { userId: entry.userId, ipAddress: entry.ipAddress || null, createdAt: { gte: today } },
    select: { id: true },
  });

  if (!existing) await recordAccess(entry);
}

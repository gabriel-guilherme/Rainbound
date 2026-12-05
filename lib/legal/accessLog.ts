import { createHash } from "node:crypto";

import { prisma } from "@/lib/services/prisma";

import { ACCESS_LOG_RETENTION_DAYS } from "./info";

/*
 * Registros de acesso (Marco Civil da Internet, art. 15): IP e data/hora
 * de uso, por 6 meses. Duas origens:
 * - cada login (hook de sessão nova do Better Auth, lib/auth/server.ts);
 * - o uso de quem já está logado: o primeiro acesso do dia e cada troca de
 *   IP (rota /api/acesso, chamada pelo AccessPing). O cookie ACCESS_COOKIE
 *   guarda o dia e o IP já registrados, para a rota não ir ao banco à toa.
 */

export const ACCESS_COOKIE = "rainbound-access";

type AccessEntry = {
  userId: string;
  ipAddress?: string | null;
  userAgent?: string | null;
};

const DAY_MS = 24 * 60 * 60 * 1000;

/* IP de quem fez a requisição (na Vercel, o primeiro do x-forwarded-for). */
export function getRequestIp(headers: Headers) {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();

  return forwarded || headers.get("x-real-ip") || null;
}

/* Marca do cookie: o dia (UTC) e um resumo do IP (o IP em si não vai no cookie). */
export function accessMark(ipAddress: string | null) {
  const day = new Date().toISOString().slice(0, 10);
  const ip = createHash("sha256").update(ipAddress ?? "sem-ip").digest("hex").slice(0, 16);

  return `${day}.${ip}`;
}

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

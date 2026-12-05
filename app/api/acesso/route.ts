import { cookies } from "next/headers";

import { getCurrentUser, isApproved } from "@/lib/auth/session";
import { ACCESS_COOKIE, accessMark, getRequestIp, recordDailyAccess } from "@/lib/legal/accessLog";

/*
 * Registro de acesso de quem já está logado (lib/legal/accessLog.ts):
 * chamado pelo AccessPing. Com o cookie do dia e do IP iguais, responde na
 * hora, sem sessão nem banco.
 */
export async function POST(request: Request) {
  const ipAddress = getRequestIp(request.headers);
  const mark = accessMark(ipAddress);
  const cookieStore = await cookies();

  if (cookieStore.get(ACCESS_COOKIE)?.value === mark) {
    return new Response(null, { status: 204 });
  }

  const user = await getCurrentUser();

  if (!isApproved(user)) return new Response(null, { status: 204 });

  await recordDailyAccess({ userId: user.id, ipAddress, userAgent: request.headers.get("user-agent") });

  cookieStore.set(ACCESS_COOKIE, mark, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 2 * 24 * 60 * 60,
  });

  return new Response(null, { status: 204 });
}

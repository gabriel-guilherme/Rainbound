import { cookies } from "next/headers";

import { ACCESS_COOKIE, accessMark, getRequestIp } from "@rainbound/core/legal/request";

import { refreshSessionCookies } from "@/lib/api/proxy";
import { ApiRequestError, apiRequest } from "@/lib/api/server";

/*
 * Registro de acesso de quem já está logado (core/legal/accessLog.ts):
 * chamado pelo AccessPing. Com o cookie do dia e do IP iguais, responde na
 * hora, sem sessão nem banco.
 */
export async function POST(request: Request) {
  const ipAddress = getRequestIp(request.headers);
  const mark = accessMark(ipAddress);
  const cookieStore = await cookies();

  /* Já registrado hoje com este IP: nada a fazer. */
  if (cookieStore.get(ACCESS_COOKIE)?.value === mark) {
    return new Response(null, { status: 204 });
  }

  try {
    await apiRequest("/v1/me/access", { method: "POST" });
  } catch (error) {
    /* Sem sessão ou conta não aprovada: não registra. */
    if (error instanceof ApiRequestError && (error.status === 401 || error.status === 403)) {
      return new Response(null, { status: 204 });
    }

    throw error;
  }

  cookieStore.set(ACCESS_COOKIE, mark, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 2 * 24 * 60 * 60,
  });

  /* Uma vez por dia: renova o cookie de sessão (a API manda o novo; ver refreshSessionCookies). */
  const response = new Response(null, { status: 204 });

  for (const cookie of await refreshSessionCookies(request)) response.headers.append("set-cookie", cookie);

  return response;
}

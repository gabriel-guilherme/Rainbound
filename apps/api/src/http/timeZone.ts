import type { Context } from "hono";
import { getCookie } from "hono/cookie";

import { DEFAULT_TIME_ZONE, isValidTimeZone, TIME_ZONE_COOKIE } from "@rainbound/core/streak/rules";

/*
 * Fuso de quem pede (dias da sequência, "hoje"): o cabeçalho X-Time-Zone
 * (app mobile) ou o cookie que o site grava (o Next repassa os cookies).
 * Padrão: Brasília.
 */
export function requestTimeZone(c: Context) {
  const cookie = getCookie(c, TIME_ZONE_COOKIE);
  const value = c.req.header("x-time-zone") ?? (cookie ? decodeURIComponent(cookie) : null);

  return isValidTimeZone(value) ? value : DEFAULT_TIME_ZONE;
}

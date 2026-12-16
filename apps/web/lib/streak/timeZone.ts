import { cookies } from "next/headers";

import { DEFAULT_TIME_ZONE, isValidTimeZone, TIME_ZONE_COOKIE } from "@rainbound/core/streak/rules";

/* Fuso do aparelho (cookie gravado pelo ReadingTracker); padrão: Brasília. */
export async function getTimeZone() {
  const value = (await cookies()).get(TIME_ZONE_COOKIE)?.value;
  const decoded = value ? decodeURIComponent(value) : null;

  return isValidTimeZone(decoded) ? decoded : DEFAULT_TIME_ZONE;
}

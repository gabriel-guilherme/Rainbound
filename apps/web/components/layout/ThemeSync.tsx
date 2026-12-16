"use client";

import { useEffect } from "react";

import { applyTheme, readThemeCookie } from "@/lib/preferences/applyTheme";
import type { Appearance } from "@rainbound/core/preferences/rules";

/*
 * O tema salvo na conta vale em todo aparelho, mas o app/layout.tsx lê o
 * cookie. Num aparelho novo (ou com o cookie antigo), acerta os dois.
 */
export default function ThemeSync({ appearance }: { appearance: Appearance }) {
  useEffect(() => {
    if (readThemeCookie() !== appearance) applyTheme(appearance);
  }, [appearance]);

  return null;
}

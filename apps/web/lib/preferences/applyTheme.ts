import { THEME_COOKIE, type Appearance } from "@rainbound/core/preferences/rules";

/* Só no navegador: troca o tema da página na hora e guarda no cookie que o app/layout.tsx lê. */
export function applyTheme(appearance: Appearance) {
  document.documentElement.dataset.theme = appearance;
  document.cookie = `${THEME_COOKIE}=${appearance}; path=/; max-age=${60 * 60 * 24 * 400}; samesite=lax`;
}

export function readThemeCookie() {
  return document.cookie
    .split("; ")
    .find((item) => item.startsWith(`${THEME_COOKIE}=`))
    ?.split("=")[1];
}

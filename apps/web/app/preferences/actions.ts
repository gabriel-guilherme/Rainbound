"use server";

import { cookies } from "next/headers";

import { isAppearance, THEME_COOKIE } from "@rainbound/core/preferences/rules";

import { apiAction } from "@/lib/api/server";

/*
 * Preferências que seguem a conta (User.preferences): repassam à API
 * (/v1/me/preferences/...); a regra fica no core (preferences/commands.ts).
 * A tela já mostra o valor novo: só os tutoriais recarregam as páginas.
 */

async function save(path: string, value: unknown, refresh = false) {
  await apiAction(`/v1/me/preferences/${path}`, { method: "PUT", json: { value }, refresh });
}

export async function saveReaderPreferences(value: unknown) {
  await save("reader", value);
}

export async function saveLibraryPreferences(value: unknown) {
  await save("library", value);
}

export async function dismissWidgetNews(id: unknown) {
  await save("widget-news", id);
}

export async function markTutorialSeen(id: unknown) {
  await save("tutorial-seen", id);
}

export async function answerTutorialIntro(watch: unknown) {
  await save("tutorial-intro", watch);
}

export async function saveEnabledTutorials(enabled: unknown) {
  await save("tutorials", enabled, true);
}

/* Tema do site: na conta (API) e no cookie que o app/layout.tsx lê. */
export async function saveAppearance(value: unknown) {
  if (!isAppearance(value)) return;

  await save("appearance", value);

  (await cookies()).set(THEME_COOKIE, value, {
    path: "/",
    maxAge: 60 * 60 * 24 * 400,
    sameSite: "lax",
  });
}

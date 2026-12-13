"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

import { getApprovedUserId } from "@/lib/auth/session";
import {
  THEME_COOKIE,
  isAppearance,
  parseLibraryPatch,
  parseReaderPreferences,
} from "@/lib/preferences/rules";
import { updateUserPreferences } from "@/lib/preferences/server";
import { isTutorialId, parseTutorialIds, TUTORIAL_IDS } from "@/lib/tutorials/rules";
import { WIDGET_NEWS } from "@/lib/widgetNews";

/*
 * Grava as preferências do leitor na conta (tema, tamanho do texto do
 * EPUB, itens do rodapé). Sem revalidatePath: o leitor já mostra o valor
 * novo, e recarregar a página reabriria o livro.
 */
export async function saveReaderPreferences(value: unknown) {
  const userId = await getApprovedUserId();
  const reader = parseReaderPreferences(value);

  if (!reader) return;

  await updateUserPreferences(userId, (current) => ({ ...current, reader }));
}

/*
 * Grava a visualização ou a ordem da estante. A URL da troca já leva o
 * valor (?view=, ?sort=); isto só vale para a próxima vez sem eles.
 */
export async function saveLibraryPreferences(value: unknown) {
  const userId = await getApprovedUserId();
  const patch = parseLibraryPatch(value);

  if (Object.keys(patch).length === 0) return;

  await updateUserPreferences(userId, (current) => ({
    ...current,
    library: { ...current.library, ...patch },
  }));
}

/* Dispensa o aviso de widgets novos da atualização atual (só vale o id dela). */
export async function dismissWidgetNews(id: unknown) {
  const userId = await getApprovedUserId();

  if (id !== WIDGET_NEWS.id) return;

  await updateUserPreferences(userId, (current) => ({ ...current, seenWidgetNews: WIDGET_NEWS.id }));
}

/*
 * Tutorial concluído ou pulado: não abre mais. Sem revalidar: o
 * TutorialHost já guarda na tela.
 */
export async function markTutorialSeen(id: unknown) {
  const userId = await getApprovedUserId();

  if (!isTutorialId(id)) return;

  await updateUserPreferences(userId, (current) =>
    current.seenTutorials.includes(id) ? current : { ...current, seenTutorials: [...current.seenTutorials, id] },
  );
}

/*
 * Resposta ao aviso dos tutoriais (o primeiro, ao entrar): `watch` falso
 * ("Ignorar") marca todos como vistos; dá para religar nas Configurações.
 */
export async function answerTutorialIntro(watch: unknown) {
  const userId = await getApprovedUserId();

  await updateUserPreferences(userId, (current) => ({
    ...current,
    tutorialIntroSeen: true,
    seenTutorials: watch === false ? TUTORIAL_IDS : current.seenTutorials,
  }));
}

/*
 * Configurações → Tutoriais: quais abrem de novo na próxima visita à
 * página deles (`enabled`, ids válidos). Os outros contam como vistos.
 */
export async function saveEnabledTutorials(enabled: unknown) {
  const userId = await getApprovedUserId();
  const ids = parseTutorialIds(enabled);

  await updateUserPreferences(userId, (current) => ({
    ...current,
    seenTutorials: TUTORIAL_IDS.filter((id) => !ids.includes(id)),
  }));

  revalidatePath("/", "layout");
}

/*
 * Grava o tema do site na conta e no cookie que o app/layout.tsx lê. O
 * navegador já trocou o atributo do <html>; nada a revalidar.
 */
export async function saveAppearance(value: unknown) {
  const userId = await getApprovedUserId();

  if (!isAppearance(value)) return;

  await updateUserPreferences(userId, (current) => ({ ...current, appearance: value }));
  (await cookies()).set(THEME_COOKIE, value, {
    path: "/",
    maxAge: 60 * 60 * 24 * 400,
    sameSite: "lax",
  });
}

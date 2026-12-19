
import {
  isAppearance,
  parseLibraryPatch,
  parseReaderPreferences,
} from "../rules";
import { updateUserPreferences } from "./preferences";
import { isTutorialId, parseTutorialIds, TUTORIAL_IDS } from "../../tutorials/rules";
import { WIDGET_NEWS } from "../../widgets/widgetNews";

/*
 * Grava as preferências do leitor na conta (tema, tamanho do texto do
 * EPUB, itens do rodapé). Sem revalidatePath: o leitor já mostra o valor
 * novo, e recarregar a página reabriria o livro.
 */
export async function saveReaderPreferences(userId: string, value: unknown) {
  const reader = parseReaderPreferences(value);

  if (!reader) return;

  await updateUserPreferences(userId, (current) => ({ ...current, reader }));
}

/*
 * Grava a visualização ou a ordem da estante. A URL da troca já leva o
 * valor (?view=, ?sort=); isto só vale para a próxima vez sem eles.
 */
export async function saveLibraryPreferences(userId: string, value: unknown) {
  const patch = parseLibraryPatch(value);

  if (Object.keys(patch).length === 0) return;

  await updateUserPreferences(userId, (current) => ({
    ...current,
    library: { ...current.library, ...patch },
  }));
}

/* Dispensa o aviso de widgets novos da atualização atual (só vale o id dela). */
export async function dismissWidgetNews(userId: string, id: unknown) {
  if (id !== WIDGET_NEWS.id) return;

  await updateUserPreferences(userId, (current) => ({ ...current, seenWidgetNews: WIDGET_NEWS.id }));
}

/*
 * Tutorial concluído ou pulado: não abre mais. Sem revalidar: o
 * TutorialHost já guarda na tela.
 */
export async function markTutorialSeen(userId: string, id: unknown) {
  if (!isTutorialId(id)) return;

  await updateUserPreferences(userId, (current) =>
    current.seenTutorials.includes(id) ? current : { ...current, seenTutorials: [...current.seenTutorials, id] },
  );
}

/*
 * Resposta ao aviso dos tutoriais (o primeiro, ao entrar): `watch` falso
 * ("Ignorar") marca todos como vistos; dá para religar nas Configurações.
 */
export async function answerTutorialIntro(userId: string, watch: unknown) {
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
export async function saveEnabledTutorials(userId: string, enabled: unknown) {
  const ids = parseTutorialIds(enabled);

  await updateUserPreferences(userId, (current) => ({
    ...current,
    seenTutorials: TUTORIAL_IDS.filter((id) => !ids.includes(id)),
  }));
}

/*
 * Grava o tema do site na conta (o cookie que o app/layout.tsx lê fica com
 * o Next).
 */
export async function saveAppearance(userId: string, value: unknown) {
  if (!isAppearance(value)) return;

  await updateUserPreferences(userId, (current) => ({ ...current, appearance: value }));
}

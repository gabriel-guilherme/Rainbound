import { parseTutorialIds, type TutorialId } from "../tutorials/rules";
import { parseAppearance, type Appearance } from "./appearance";
import { DEFAULT_LIBRARY_PREFERENCES, parseLibraryPatch, type LibraryPreferences } from "./library";
import { asObject } from "./parse";
import { parseReaderPreferences, type ReaderPreferences } from "./reader";

export * from "./appearance";
export * from "./epub";
export * from "./library";
export * from "./pageLayout";
export * from "./reader";

/*
 * Preferências que seguem a conta (User.preferences, JSON), uma parte por
 * arquivo: aparência do site (appearance.ts), leitor (reader.ts, com o
 * EPUB em epub.ts e o layout das páginas em pageLayout.ts), estante
 * (library.ts) e, aqui, o conjunto com os avisos já vistos. Importe daqui:
 * este arquivo reexporta os outros. Funções puras, usadas no servidor
 * (lib/preferences/server.ts) e no navegador. Tudo que vem do banco ou do
 * navegador passa por elas: valor inválido vira o padrão (parse.ts).
 *
 * Ficam no aparelho, de propósito: o zoom do PDF e do CBZ (depende da
 * tela) e a arrumação dos widgets (lib/dashboardLayout.ts).
 */

export type UserPreferences = {
  appearance: Appearance;
  /* null: nunca salvou (o leitor usa o que estiver no navegador). */
  reader: ReaderPreferences | null;
  library: LibraryPreferences;
  /* Aviso de widgets novos já dispensado (o `id` de WIDGET_NEWS, lib/widgetNews.ts). */
  seenWidgetNews: string | null;
  /* Tutoriais já vistos (concluídos ou pulados): não abrem de novo. */
  seenTutorials: TutorialId[];
  /* Aviso dos tutoriais (o primeiro, ao entrar) já respondido. */
  tutorialIntroSeen: boolean;
};

/* O que está no banco, como as telas usam. */
export function parseUserPreferences(value: unknown): UserPreferences {
  const object = asObject(value) ?? {};

  return {
    appearance: parseAppearance(object.appearance),
    reader: parseReaderPreferences(object.reader),
    library: { ...DEFAULT_LIBRARY_PREFERENCES, ...parseLibraryPatch(object.library) },
    seenWidgetNews: typeof object.seenWidgetNews === "string" ? object.seenWidgetNews.slice(0, 40) : null,
    seenTutorials: parseTutorialIds(object.seenTutorials),
    tutorialIntroSeen: object.tutorialIntroSeen === true,
  };
}

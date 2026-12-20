import type { EpubDisplay, StripDisplay } from "@rainbound/core/preferences/readerOptions";
import type { PageLayout, ReaderThemeValue } from "@rainbound/core/preferences/rules";
import type { ReaderProgress } from "@rainbound/core/reading/readerData";
import type { Chapter, PageInfo, ReadingDirection } from "@rainbound/core/reading/readerRules";

/*
 * Mensagens entre o leitor do app e a página da WebView que desenha o EPUB
 * e o PDF (reader-web/). O app manda pelo injectJavaScript
 * (`window.__rainbound.receive(...)`); a página responde pelo postMessage.
 * Só tipos: os dois lados importam daqui.
 */

export type WebEngineKind = "epub" | "pdf";

export type WebDisplay = {
  theme: ReaderThemeValue;
  colors: { background: string; text: string; link: string };
  /* EPUB: multiplicador do tamanho do texto. PDF: escala da página. */
  zoom: number;
  epub: EpubDisplay;
  pages: PageLayout;
  direction: ReadingDirection;
  /* Rolagem: largura da tira e espaço entre as páginas (PDF) e a velocidade da rolagem automática. */
  strip: StripDisplay;
  autoScroll: boolean;
};

export type HostMessage =
  | {
      type: "init";
      engine: WebEngineKind;
      /* Arquivo do livro no aparelho (file://). */
      fileUrl: string;
      locator: string | null;
      /* EPUB: as posições já geradas para este arquivo (ou null para gerar). */
      locationsKey: string;
      locations: string | null;
      display: WebDisplay;
    }
  | { type: "display"; display: WebDisplay }
  | { type: "next" }
  | { type: "previous" }
  | { type: "goToLocator"; locator: string }
  | { type: "goToChapter"; href: string }
  | { type: "goToPage"; page: number }
  /* Quando a página não consegue ler o arquivo direto: o app manda em pedaços (base64). */
  | { type: "fileChunk"; data: string; done: boolean };

export type WebMessage =
  | { type: "ready" }
  | { type: "page"; info: PageInfo }
  | { type: "progress"; progress: ReaderProgress }
  | { type: "contents"; chapters: Chapter[] }
  | { type: "tap" }
  | { type: "activity" }
  | { type: "error"; message: string }
  | { type: "needFile" }
  | { type: "locations"; key: string; value: string }
  | { type: "autoScrollStop" }
  | { type: "log"; message: string };

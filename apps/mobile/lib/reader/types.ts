import type { EpubDisplay, StripDisplay } from "@rainbound/core/preferences/readerOptions";
import type { PageLayout, ReaderThemeValue } from "@rainbound/core/preferences/rules";
import type { ReaderProgress } from "@rainbound/core/reading/readerData";
import type { Chapter, PageInfo, ReadingDirection } from "@rainbound/core/reading/readerRules";

import type { BookFileInfo } from "./bookFile";

/*
 * Contrato entre o leitor (components/reader/Reader.tsx) e cada motor (CBZ,
 * webtoon, EPUB e PDF), o mesmo desenho do site: o leitor cuida do
 * cabeçalho, do rodapé, dos painéis e do progresso; o motor desenha o livro
 * e diz onde está.
 */

export type { Chapter, PageInfo, ReadingDirection };

export type ReaderController = {
  previous: () => void;
  next: () => void;
  /* Motores paginados (PDF, CBZ). */
  goToPage?: (page: number) => void;
  /* Motores com sumário (EPUB). */
  goToChapter?: (href: string) => void;
  /* Vai até um locator salvo (progresso ou marcador). */
  goToLocator: (locator: string) => void;
};

/* Configurações visuais que o leitor repassa a todo motor. */
export type ReaderDisplay = {
  /* PDF/CBZ: escala da página. EPUB: multiplicador do tamanho do texto. */
  zoom: number;
  theme: ReaderThemeValue;
  epub: EpubDisplay;
  /* Layout das páginas do formato aberto (PDF ou CBZ). */
  pages: PageLayout;
  strip: StripDisplay;
  /* Sentido da leitura (o "automático" já resolvido pelo tipo). */
  direction: ReadingDirection;
  /* Rolagem automática ligada (só nas rolagens). */
  autoScroll: boolean;
};

export type ReaderEngineProps = {
  book: BookFileInfo;
  /* Arquivo do livro no aparelho (file://). */
  fileUri: string;
  /* Onde abrir (progresso salvo); depois, o motor segue sozinho. */
  locator: string | null;
  onReady: (controller: ReaderController) => void;
  onPageChange: (info: PageInfo) => void;
  onProgressChange: (progress: ReaderProgress) => void;
  onContentsChange?: (chapters: Chapter[]) => void;
  /* Toque no meio da página: mostra ou esconde o cabeçalho e o rodapé. */
  onTap: () => void;
  /* Qualquer mexida no livro (conta o tempo de leitura). */
  onActivity: () => void;
  /* O arquivo não abriu: o leitor mostra o erro com "Tentar de novo". */
  onError: (message: string) => void;
  /* A rolagem automática parou sozinha (a pessoa rolou ou chegou ao fim). */
  onAutoScrollStop?: () => void;
} & ReaderDisplay;

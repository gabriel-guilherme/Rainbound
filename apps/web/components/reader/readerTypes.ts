import type { EpubDisplay, StripDisplay } from "@rainbound/core/preferences/readerOptions";
import type { PageLayout } from "@rainbound/core/preferences/rules";
import type { Bookmark, ReaderProgress } from "@rainbound/core/reading/readerData";
import type { Chapter, PageInfo, ReadingDirection } from "@rainbound/core/reading/readerRules";

/* Posição, sumário e sentido seguem as regras do core, iguais às do app. */
export type { Chapter, EpubDisplay, PageInfo, ReadingDirection, StripDisplay };

/* Progresso e marcadores também passam pelo servidor: definidos no core. */
export type { Bookmark, ReaderProgress };

/*
 * Controle que cada motor (PDF, EPUB, CBZ) entrega ao Reader.
 * O Reader cuida do cabeçalho, das setas, do teclado e do progresso;
 * o motor cuida de renderizar e de saber onde está.
 */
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

export type TurnDirection = "previous" | "next";

export type ReaderEngineProps = {
  bookId: number;
  bookUrl: string;
  locator?: string | null;
  onReady: (controller: ReaderController) => void;
  onPageChange: (info: PageInfo) => void;
  onProgressChange: (progress: ReaderProgress) => void;
  onContentsChange?: (chapters: Chapter[]) => void;
  /*
   * Motores que recebem teclado/toque por conta própria (EPUB, dentro
   * do iframe) pedem a virada ao Reader, que anima e chama o controller.
   */
  onTurnPage?: (direction: TurnDirection) => void;
  /* Toque na página dentro do iframe (EPUB), que não chega ao Reader: mostra os botões do modo imersivo. */
  onTap?: () => void;
  /* Modo imersivo do celular sem toque recente: botões por cima da leitura somem. */
  controlsHidden?: boolean;
} & ReaderDisplayProps;

/* Tema da área de leitura (Configurações do leitor). */
export type ReaderTheme = "night" | "sepia" | "light";

/* Configurações visuais que o Reader repassa a todo motor. */
export type ReaderDisplayProps = {
  /* PDF/CBZ: escala da página. EPUB: multiplicador do tamanho do texto. */
  zoom: number;
  theme: ReaderTheme;
  epub: EpubDisplay;
  /* Layout das páginas do formato aberto (PDF ou CBZ; nos outros, o padrão). */
  pages: PageLayout;
  strip: StripDisplay;
  /* Sentido da leitura (o Reader já resolve o "automático" do CBZ). */
  direction: ReadingDirection;
};

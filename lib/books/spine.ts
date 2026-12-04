import type {
  ContentType,
  FileFormat,
  ReadingStatus,
  ReleaseStatus,
} from "@/generated/prisma/enums";
import { chapterFromLocator, newChaptersCount, tracksChapters } from "@/lib/chapters/rules";
import { getReadPages, type ReadPages } from "@/lib/reading/pages";
import { firstCreator } from "./creators";

/*
 * Aparência das lombadas na estante.
 *
 * Não há campo no banco para a cor: ela sai de um hash estável (o mesmo
 * livro tem sempre a mesma cor). A largura vem do número de páginas
 * informado (`pageCount`) ou, sem ele, do total de posições salvo pelo
 * leitor. Sem nenhum dos dois, a largura também sai do hash.
 */

/* Dados mínimos de um livro para desenhar a lombada e o painel da estante. */
export type SpineBook = {
  id: number;
  title: string;
  creator: string | null;
  type: ContentType;
  format: FileFormat | null;
  status: ReadingStatus;
  coverUrl: string | null;
  hasFile: boolean;
  pageCount: number | null;
  percentage: number;
  currentPosition: number;
  totalPositions: number | null;
  readPages: ReadPages | null;
  /* Volume de uma série: o número vai no pé da lombada, no lugar do sobrenome. */
  seriesId: number | null;
  seriesName: string | null;
  volumeNumber: number | null;
  /* Modo capítulo: o capítulo lido (vai no pé) e quantos saíram depois (o "+N"). */
  chapter: number | null;
  newChapters: number;
};

export type SpineLook = {
  background: string;
  foreground: string;
  accent: string;
  width: number;
  height: number;
  fontSize: number;
  pages: number | null;
};

/*
 * Cores das lombadas (sem `darkest`, que some no fundo). Não usam as cores
 * dos status (interaction, danger, contrast): a fita de status de cada
 * lombada (SpineRibbon) precisa se destacar do livro. `accent` é a cor da
 * linha de progresso.
 */
const SPINE_COLORS = [
  { background: "var(--color-secondary)", foreground: "var(--color-contrast)" },
  { background: "var(--color-primary)", foreground: "var(--color-contrast)" },
  { background: "var(--color-spine-sand)", foreground: "var(--color-primary)" },
  {
    background: "var(--color-interaction-contrast)",
    foreground: "var(--color-contrast)",
  },
  { background: "var(--color-spine-wine)", foreground: "var(--color-contrast)" },
  { background: "var(--color-spine-umber)", foreground: "var(--color-contrast)" },
] as const;

/*
 * Posições do EPUB (locations do epub-ts) são trechos menores que uma
 * página impressa; o fator aproxima para páginas.
 */
const EPUB_POSITIONS_PER_PAGE = 1.5;

/*
 * Altura por tipo, como nas estantes de verdade: mangá (tankōbon) é mais
 * baixo que um livro e varia pouco; webtoon impresso fica entre mangá e
 * livro; quadrinho é o mais alto. Cinco degraus
 * a partir de `base`. O máximo (232px) fica abaixo da altura da prateleira
 * (--slot em .bookcase) e o mínimo deixa espaço para o título acima do
 * sobrenome (.spine-title).
 */
const SPINE_HEIGHTS: Record<ContentType, { base: number; step: number }> = {
  MANGA: { base: 164, step: 6 }, // 164–188
  WEBTOON: { base: 176, step: 6 }, // 176–200
  BOOK: { base: 172, step: 9 }, // 172–208
  COMIC: { base: 200, step: 8 }, // 200–232
};

function hashString(value: string) {
  let hash = 0;

  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) | 0;
  }

  return Math.abs(hash);
}

/*
 * Embaralha os bits do hash. Ids seguidos ("book-1", "book-2"...) geram
 * hashes vizinhos, que davam a mesma altura e quase a mesma largura para
 * vários livros em sequência; misturado, cada livro varia por conta própria.
 */
function mixHash(value: number) {
  let mixed = value ^ (value >>> 16);
  mixed = Math.imul(mixed, 0x45d9f3b);
  mixed ^= mixed >>> 16;
  mixed = Math.imul(mixed, 0x45d9f3b);
  mixed ^= mixed >>> 16;

  return mixed >>> 0;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

/*
 * Número de páginas: o informado pela pessoa ou, sem ele, uma
 * aproximação pelo total de posições do leitor. Null se não há nenhum.
 */
export function estimatePages(
  format: FileFormat | null,
  totalPositions: number | null,
  pageCount: number | null = null,
): number | null {
  if (pageCount) {
    return pageCount;
  }

  if (!format || !totalPositions) {
    return null;
  }

  return format === "EPUB"
    ? Math.round(totalPositions / EPUB_POSITIONS_PER_PAGE)
    : totalPositions;
}

/*
 * `seed` identifica o livro (ex.: `book-12`); num rascunho sem id, use o
 * título para a prévia mudar enquanto a pessoa digita.
 */
export function getSpineLook(
  seed: string,
  type: ContentType,
  pages: number | null,
): SpineLook {
  const hash = hashString(seed);
  const mixed = mixHash(hash);
  /* A cor usa o hash puro para os livros não mudarem de cor. */
  const color = SPINE_COLORS[hash % SPINE_COLORS.length];
  const fallbackPages = 180 + ((mixed >>> 8) % 280);
  const width = clamp(Math.round(20 + (pages ?? fallbackPages) / 13), 28, 66);

  const { base, step } = SPINE_HEIGHTS[type];
  const height = base + (mixed % 5) * step;

  return {
    ...color,
    accent: "var(--color-danger)",
    width,
    height,
    fontSize: width < 34 ? 14 : width < 44 ? 16 : 18,
    pages,
  };
}

/* Volumes de uma série saem iguais (cor, altura), como numa coleção de verdade. */
export function getSpineLookForBook(book: SpineBook) {
  return getSpineLook(
    book.seriesId ? `series-${book.seriesId}` : `book-${book.id}`,
    book.type,
    estimatePages(book.format, book.totalPositions, book.pageCount),
  );
}

/* Sobrenome do primeiro autor para o pé da lombada ("Machado de Assis" → "Assis"). */
export function getLastName(creator: string | null) {
  const first = firstCreator(creator);

  if (!first) {
    return "";
  }

  const parts = first.split(/\s+/);

  return parts[parts.length - 1] ?? "";
}

/* Converte um livro com progresso do Prisma para o formato da estante. */
export function toSpineBook(book: {
  id: number;
  title: string;
  creator: string | null;
  type: ContentType;
  format: FileFormat | null;
  status: ReadingStatus;
  coverUrl: string | null;
  filePath: string | null;
  pageCount: number | null;
  seriesId?: number | null;
  volumeNumber?: number | null;
  series?: { name: string } | null;
  byChapters?: boolean;
  releaseStatus?: ReleaseStatus | null;
  releaseWeekday?: number | null;
  latestChapter?: number | null;
  latestChapterAt?: Date | null;
  progress: {
    percentage: number;
    currentPosition: number;
    totalPositions: number | null;
    locator: string | null;
  } | null;
}): SpineBook {
  const readPages = getReadPages(book.progress);
  const byChapters = tracksChapters({
    byChapters: book.byChapters ?? false,
    type: book.type,
    seriesId: book.seriesId ?? null,
  });

  return {
    id: book.id,
    title: book.title,
    creator: book.creator,
    type: book.type,
    format: book.format,
    status: book.status,
    coverUrl: book.coverUrl,
    hasFile: Boolean(book.filePath),
    pageCount: book.pageCount,
    percentage: book.status === "READ" ? 100 : (book.progress?.percentage ?? 0),
    currentPosition: book.progress?.currentPosition ?? 0,
    totalPositions: book.progress?.totalPositions ?? null,
    readPages:
      readPages && book.status === "READ"
        ? { current: readPages.total, total: readPages.total }
        : readPages,
    seriesId: book.seriesId ?? null,
    seriesName: book.series?.name ?? null,
    volumeNumber: book.volumeNumber ?? null,
    chapter: byChapters ? (chapterFromLocator(book.progress?.locator) ?? 0) : null,
    newChapters: byChapters
      ? newChaptersCount(
          {
            byChapters,
            releaseStatus: book.releaseStatus ?? null,
            releaseWeekday: book.releaseWeekday ?? null,
            latestChapter: book.latestChapter ?? null,
            latestChapterAt: book.latestChapterAt ?? null,
          },
          book.progress,
        )
      : 0,
  };
}

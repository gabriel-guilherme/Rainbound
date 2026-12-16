/*
 * Formas de dado do leitor que também passam pelo servidor (progresso e
 * marcadores na sincronização offline). Os tipos do leitor reexportam estes
 * (apps/web/components/reader/readerTypes.ts).
 */

export type ReaderProgress = {
  currentPosition: number;
  totalPositions: number;
  percentage: number;
  locator: string;
};

/* Marcador com nome (o padrão, "Onde parei", é o ReadingProgress). */
export type Bookmark = {
  id: number;
  name: string;
  locator: string;
  currentPosition: number;
  totalPositions: number | null;
  percentage: number;
};

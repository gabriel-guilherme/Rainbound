import { prisma } from "@rainbound/db";

import { seriesMatchKey, workMatchKey } from "../../common/keys";

/*
 * Título, nome, autor e capa das obras e séries compartilhadas do Explorar: os
 * mais usados pelas pessoas que têm aquilo (link.ts recalcula a cada
 * ligação; refreshWorks, depois de apagar ou trocar a privacidade). Com
 * uma pessoa só, a edição dela vale; com várias, o erro de uma não muda o
 * nome para todo mundo. A chave de busca (`matchKey`) acompanha.
 */

/*
 * O par (nome, autor) mais usado, com quantos usam; no empate, o que
 * apareceu primeiro (`rows` vem do mais antigo ao mais novo).
 */
function mostUsed(rows: { name: string; creator: string | null }[]) {
  const counts = new Map<string, { name: string; creator: string | null; count: number }>();

  for (const row of rows) {
    const key = JSON.stringify([row.name, row.creator]);
    const entry = counts.get(key) ?? { name: row.name, creator: row.creator, count: 0 };

    entry.count += 1;
    counts.set(key, entry);
  }

  let best: { name: string; creator: string | null; count: number } | null = null;

  for (const entry of counts.values()) if (!best || entry.count > best.count) best = entry;

  return best;
}

/*
 * Nome e autor de uma série compartilhada: os mais usados entre as séries
 * das pessoas ligadas a ela que têm algum livro não privado (empate: a
 * mais antiga). Mesma regra das obras (refreshWorkDetails).
 */
export async function refreshWorkSeriesDetails(workSeriesId: number) {
  const [workSeries, rows] = await Promise.all([
    prisma.workSeries.findUnique({ where: { id: workSeriesId }, select: { name: true, creator: true, type: true } }),
    prisma.series.findMany({
      where: { workSeriesId, books: { some: { isPrivate: false } } },
      select: { name: true, creator: true },
      orderBy: { id: "asc" },
    }),
  ]);
  const best = mostUsed(rows);

  if (!workSeries || !best || (best.name === workSeries.name && best.creator === workSeries.creator)) return;

  await prisma.workSeries.update({
    where: { id: workSeriesId },
    data: { name: best.name, creator: best.creator, matchKey: seriesMatchKey(best.name, workSeries.type) },
  });
}

/*
 * Título, autor e capa de uma obra: os mais usados entre os livros não
 * privados ligados a ela (empate: o do livro mais antigo; a capa, entre os
 * que têm uma). Com uma pessoa só, a edição dela vale (corrigir o próprio
 * título ou trocar a capa muda o Explorar); com várias, o erro de uma não
 * muda para todo mundo. A chave de busca (`matchKey`) acompanha. Sem livro
 * público (ou sem capa nenhuma), fica como está.
 */
export async function refreshWorkDetails(workId: number) {
  const [work, books] = await Promise.all([
    prisma.work.findUnique({ where: { id: workId }, select: { title: true, creator: true, type: true, coverUrl: true } }),
    prisma.book.findMany({
      where: { workId, isPrivate: false },
      select: { title: true, creator: true, coverUrl: true },
      orderBy: { id: "asc" },
    }),
  ]);

  if (!work) return;

  const best = mostUsed(books.map((book) => ({ name: book.title, creator: book.creator })));
  const cover = mostUsed(books.flatMap((book) => (book.coverUrl ? [{ name: book.coverUrl, creator: null }] : [])));
  const data: { title?: string; creator?: string | null; matchKey?: string; coverUrl?: string } = {};

  if (best && (best.name !== work.title || best.creator !== work.creator)) {
    data.title = best.name;
    data.creator = best.creator;
    data.matchKey = workMatchKey(best.name, best.creator, work.type);
  }

  if (cover && cover.name !== work.coverUrl) data.coverUrl = cover.name;

  if (Object.keys(data).length === 0) return;

  await prisma.work.update({ where: { id: workId }, data });
}

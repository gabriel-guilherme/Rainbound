import { Prisma } from "@/generated/prisma/client";
import { AccountStatus, type ContentType } from "@/generated/prisma/enums";
import { prisma } from "@/lib/services/prisma";

import { SHELF_TAG_LIMIT, SHELF_TAG_MIN_PEOPLE } from "./rules";
import { VISIBLE_BOOK } from "./server";

/*
 * Prateleiras das pessoas no Explorar (navegação "Por prateleira" e a
 * página da obra). Prateleiras de pessoas diferentes se juntam pelo nome
 * normalizado guardado em Shelf.nameKey ("Favoritos", "favoritos!" →
 * "favoritos"); o rótulo é a grafia mais usada. Só nomes de pelo menos
 * SHELF_TAG_MIN_PEOPLE pessoas, para não expor a prateleira de uma só.
 */
export type ShelfTag = { key: string; label: string; people: number };

/* Prateleira que entra: de conta aprovada, com algum livro que o Explorar mostra. */
function shelfWhere(book: Prisma.BookWhereInput): Prisma.ShelfWhereInput {
  return {
    user: { status: AccountStatus.APPROVED },
    nameKey: { not: "" },
    books: { some: { book: { ...VISIBLE_BOOK, work: { is: { seriesId: null } }, ...book } } },
  };
}

/*
 * Agrupa poucas prateleiras já filtradas (as de uma obra ou de um nome)
 * pelo nameKey. Para todas as prateleiras do site, ver getShelfTags.
 */
function groupShelves(shelves: { nameKey: string; name: string; userId: string }[]): ShelfTag[] {
  const groups = new Map<string, { people: Set<string>; spellings: Map<string, number> }>();

  for (const shelf of shelves) {
    const spelling = shelf.name.trim();
    const group = groups.get(shelf.nameKey) ?? { people: new Set<string>(), spellings: new Map<string, number>() };

    group.people.add(shelf.userId);
    group.spellings.set(spelling, (group.spellings.get(spelling) ?? 0) + 1);
    groups.set(shelf.nameKey, group);
  }

  return [...groups]
    .filter(([, group]) => group.people.size >= SHELF_TAG_MIN_PEOPLE)
    .map(([key, group]) => ({
      key,
      label: [...group.spellings].sort((a, b) => b[1] - a[1])[0][0],
      people: group.people.size,
    }))
    .sort((a, b) => b.people - a.people || a.label.localeCompare(b.label, "pt-BR"));
}

/*
 * Os nomes de prateleira mais usados (navegação "Por prateleira"), já
 * agrupados no banco. Em SQL: conta pessoas distintas por nome (o groupBy
 * do client conta prateleiras), corta com HAVING e escolhe a grafia mais
 * usada (mode). No client, traria todas as prateleiras do site.
 */
export async function getShelfTags(type: ContentType | null) {
  return prisma.$queryRaw<ShelfTag[]>`
    SELECT s."nameKey" AS key,
      mode() WITHIN GROUP (ORDER BY btrim(s.name)) AS label,
      COUNT(DISTINCT s."userId")::int AS people
    FROM "Shelf" s
    JOIN "User" u ON u.id = s."userId"
    WHERE u.status = 'APPROVED' AND s."nameKey" <> ''
      AND EXISTS (
        SELECT 1
        FROM "ShelfBook" sb
        JOIN "Book" b ON b.id = sb."bookId"
        JOIN "Work" w ON w.id = b."workId"
        WHERE sb."shelfId" = s.id AND b."isPrivate" = false AND w."seriesId" IS NULL
          ${type ? Prisma.sql`AND w.type = ${type}::"ContentType"` : Prisma.empty}
      )
    GROUP BY s."nameKey"
    HAVING COUNT(DISTINCT s."userId") >= ${SHELF_TAG_MIN_PEOPLE}
    ORDER BY people DESC, label
    LIMIT ${SHELF_TAG_LIMIT}
  `;
}

/* Nomes de prateleira em que uma obra aparece (página da obra). */
export async function getWorkShelfTags(workId: number) {
  const shelves = await prisma.shelf.findMany({
    where: shelfWhere({ workId }),
    select: { nameKey: true, name: true, userId: true },
  });

  return groupShelves(shelves);
}

/*
 * Uma prateleira aberta (`?prateleira=`): o rótulo e as prateleiras de
 * todo mundo com esse nome. Null se o nome não tem gente suficiente
 * (assim a URL não abre a prateleira de uma pessoa só).
 */
export async function findShelfTag(key: string) {
  const shelves = await prisma.shelf.findMany({
    where: { ...shelfWhere({}), nameKey: key },
    select: { id: true, nameKey: true, name: true, userId: true },
  });
  const [tag] = groupShelves(shelves);

  return tag ? { ...tag, shelfIds: shelves.map((shelf) => shelf.id) } : null;
}
